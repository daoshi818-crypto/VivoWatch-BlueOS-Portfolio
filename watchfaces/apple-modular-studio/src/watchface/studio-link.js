// Bidirectional BlueXlink bridge between Apple Modular Studio watchface (com.vivo.wf.watch712609200)
// and companion Android app (com.daoshi.watchfacestudio).
import interconnect from '@blueos.bluexlink.connectionManager'
import storage from '@blueos.storage.storage'
import { sanitizeConfig } from './config.js'

export const PHONE_PACKAGE = 'com.daoshi.watchfacestudio'
// Paste the lowercase 64-char SHA-256 certificate fingerprint of com.daoshi.watchfacestudio here
// once the Android release keystore is created.
export const PHONE_FINGERPRINT = '0b1d72e5a1303d9585bca05ba64ad0c866c58fa2b19082e0d5be62e59086607c'

const CACHE_DIET = 'ams_diet_v1'
const CACHE_CARDS = 'ams_cards_v1'
const CACHE_LIVE = 'ams_live_v1'
const CACHE_DISMISSED = 'ams_live_dismissed_v1'
const CACHE_WATER = 'ams_water_outbox_v1'
const WATER_RETRY_MS = 10000
const REQ_TIMEOUT_MS = 6000
const MAX_ENVELOPE_LAYERS = 8
const MAX_JSON_LENGTH = 131072
const RX_NAMES = {
  watchfaceConfig: '配置', cardData: '卡片', dietSnapshot: '饮食',
  clearDietSnapshot: '饮食清空', liveActivity: '活动', clearLiveActivity: '活动清空',
  waterDeltaAck: '饮水',
}

let session = null
let request = null
let cbMap = null
let status = 'idle'
let lastRx = null
let water = null
let waterWrites = []
let waterWriting = false
let waterReady = false
let waterRetry = null
let cardWater = null
let dismissed = {}
let livePayload = null
let dismissalReady = false
let configWriting = false
const configQueue = []
const cacheUpdates = { diet: 0, cards: 0, live: 0 }

function pad2(n) { return n < 10 ? '0' + n : '' + n }

function clearRequest() {
  if (!request) return
  clearTimeout(request.timer)
  request = null
}

function report(next) {
  status = next
  if (cbMap && cbMap.onStatus) cbMap.onStatus(next)
}

export function getStudioLinkDiagnostic() {
  const summary = formatSyncStatus(status)
  if (lastRx) return lastRx.path + ' · ' + (status === 'timeout' ? '响应超时' : summary) + ' · ' + lastRx.label
  return summary + (status === 'timeout' || status === 'openTimeout' ? ' · 未收到消息' : '')
}

export function formatDayIdWithOffset(now, offsetMinutes) {
  const safeOffset = typeof offsetMinutes === 'number' && offsetMinutes >= 0 && offsetMinutes < 1440 ? offsetMinutes : 0
  const shifted = new Date((now || new Date()).getTime() - safeOffset * 60000)
  return shifted.getFullYear() + '-' + pad2(shifted.getMonth() + 1) + '-' + pad2(shifted.getDate())
}

export function isSnapshotToday(snap, now) {
  if (!snap || !snap.hasData || !snap.day) return false
  return snap.day === formatDayIdWithOffset(now || new Date(), snap.offsetMinutes || 0)
}

export function normalizeDiet(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (typeof raw.consumed !== 'number' && typeof raw.goal !== 'number' && !raw.hasData) return null
  const m = raw.macros || null
  const macros = m && m.protein && m.carbs && m.fat ? {
    protein: { g: Math.max(0, Math.round(Number(m.protein.g) || 0)), goalG: Math.max(0, Math.round(Number(m.protein.goalG) || 0)) },
    carbs: { g: Math.max(0, Math.round(Number(m.carbs.g) || 0)), goalG: Math.max(0, Math.round(Number(m.carbs.goalG) || 0)) },
    fat: { g: Math.max(0, Math.round(Number(m.fat.g) || 0)), goalG: Math.max(0, Math.round(Number(m.fat.goalG) || 0)) },
  } : null
  return {
    hasData: Boolean(raw.hasData),
    day: String(raw.day || ''),
    offsetMinutes: Number(raw.offsetMinutes) || 0,
    consumed: Math.max(0, Math.round(Number(raw.consumed) || 0)),
    goal: Math.max(0, Math.round(Number(raw.goal) || 0)),
    macros,
    updatedAt: Number(raw.updatedAt) || Date.now(),
  }
}

function readJsonCache(key, cb) {
  try {
    storage.get({
      key,
      default: '',
      success: (val) => {
        if (!val) { if (cb) cb(null); return }
        try { cb(typeof val === 'string' ? JSON.parse(val) : val) } catch (e) { cb(null) }
      },
      fail: () => { if (cb) cb(null) },
    })
  } catch (e) { if (cb) cb(null) }
}

function writeJsonCache(key, obj, done = () => {}) {
  try {
    const success = () => done(true)
    const fail = () => done(false)
    if (!obj) storage.delete({ key, success, fail })
    else storage.set({ key, value: JSON.stringify(obj), success, fail })
  } catch (e) { done(false) }
}

function publishWater() {
  if (!cbMap || !cbMap.onCardData || cardWater === null) return
  const total = (water ? water.pending : []).reduce((ml, item) => Math.max(0, ml + item.deltaMl), cardWater)
  cbMap.onCardData({ waterMl: total })
}

function cancelWaterRetry() {
  if (waterRetry !== null) clearTimeout(waterRetry)
  waterRetry = null
}

function flushWater() {
  if (!waterReady || waterWriting || waterRetry !== null || !water || !water.pending.length) return
  const current = session
  if (!current || !current.opened || !current.waterAck) return
  const item = water.pending[0]
  waterRetry = setTimeout(() => {
    waterRetry = null
    if (session === current) flushWater()
  }, WATER_RETRY_MS)
  try {
    current.conn.send({ data: { type: 'waterDelta', ts: Date.now(), data: {
      clientId: water.clientId, seq: item.seq, deltaMl: item.deltaMl,
    } }, success: () => {}, fail: () => { if (session === current) report('waterError') } })
  } catch (e) { report('waterError') }
}

function drainWaterWrites() {
  if (!waterReady || waterWriting || !waterWrites.length) return
  const update = waterWrites.shift()
  const next = update.change(water)
  if (!next) { drainWaterWrites(); return }
  waterWriting = true
  writeJsonCache(CACHE_WATER, next, (ok) => {
    waterWriting = false
    if (ok) {
      water = next
      if (update.total !== undefined) cardWater = update.total
      publishWater()
    } else { report('waterError') }
    drainWaterWrites()
    flushWater()
  })
}

function publishLive() {
  if (!dismissalReady || !cbMap || !cbMap.onLive) return false
  const live = livePayload
  const show = live && live.expiresAt > Date.now() && !(dismissed[live.id] > Date.now())
  return !!cbMap.onLive(show ? live : null)
}

export function dismissStudioLive(id, expiresAt) {
  if (!id || expiresAt <= Date.now()) return
  const retained = {}
  for (const key of Object.keys(dismissed)) {
    if (dismissed[key] > Date.now()) retained[key] = dismissed[key]
  }
  retained[id] = expiresAt
  dismissed = retained
  writeJsonCache(CACHE_DISMISSED, dismissed)
  publishLive()
}

function drainConfigs() {
  if (configWriting || !configQueue.length) return
  const { scope, current, msg, clean } = configQueue.shift()
  if (scope !== cbMap || current !== session) { drainConfigs(); return }
  configWriting = true
  let finished = false
  const done = (ok) => {
    if (finished) return
    finished = true
    configWriting = false
    if (scope === cbMap && current === session) {
      const receipt = { configVersion: clean.configVersion, ok: ok === true }
      if (typeof msg.requestId === 'string') receipt.requestId = msg.requestId
      sendAck('watchfaceConfigAck', receipt)
      report(receipt.ok ? 'config' : 'configError')
    }
    drainConfigs()
  }
  try {
    if (!scope || !scope.onConfig) done(false)
    else scope.onConfig(clean, done)
  } catch (e) { done(false) }
}

function hasOwn(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key) }
function isRecord(obj) { return Object.prototype.toString.call(obj) === '[object Object]' }
function isLegacyDiet(obj) { return typeof obj.consumed === 'number' || typeof obj.goal === 'number' }

function unwrapEnvelope(raw) {
  let msg = raw
  let path = 'event'
  // Inspect at most eight values, including the business object. Never recurse
  // into a business packet's own data/msg or search arbitrary keys.
  for (let depth = 0; depth < MAX_ENVELOPE_LAYERS; depth++) {
    if (typeof msg === 'string') {
      path += '.json'
      if (msg.length > MAX_JSON_LENGTH) return { path, label: '数据无效' }
      // trim() also removes a leading UTF-8 BOM decoded as U+FEFF.
      try { msg = JSON.parse(msg.trim()) } catch (e) { return { path, label: '数据无效' } }
      continue
    }
    if (!isRecord(msg) || msg.isFileType) break
    if (hasOwn(msg, 'type') || isLegacyDiet(msg)) return { msg, path }
    const key = hasOwn(msg, 'data') && msg.data != null ? 'data'
      : hasOwn(msg, 'msg') && msg.msg != null ? 'msg' : ''
    if (!key) break
    msg = msg[key]
    path += '.' + key
  }
  return { path, label: '格式未知' }
}

function recordRejected(path, label) {
  lastRx = { path, label }
  report(status) // Refresh the existing status line without clearing the pull timeout.
}

function normalizeLive(body) {
  return {
    id: String(body.id || 'live_' + Date.now()),
    active: body.active !== false,
    tag: String(body.tag || '即时活动').slice(0, 20),
    category: String(body.category || 'custom'),
    accent: /^#[0-9A-Fa-f]{6}$/.test(body.accent || '') ? body.accent : '#FF6B1A',
    badge: String(body.badge || '即时活动').slice(0, 26),
    status: String(body.status || '').slice(0, 12),
    statusColor: /^#[0-9A-Fa-f]{6}$/.test(body.statusColor || '') ? body.statusColor : '#30D158',
    title: String(body.title || '').slice(0, 26),
    subtitle: String(body.subtitle || '').slice(0, 32),
    progress: typeof body.progress === 'number' ? Math.max(0, Math.min(1, body.progress)) : -1,
    expiresAt: Number(body.expiresAt) || (Date.now() + 3600000),
  }
}

function handleMessage(raw) {
  const { msg, path, label } = unwrapEnvelope(raw)
  if (!msg) return recordRejected(path, label)
  const legacy = !hasOwn(msg, 'type')
  const t = legacy ? 'dietSnapshot' : msg.type
  if (typeof t !== 'string' || !hasOwn(RX_NAMES, t)) return recordRejected(path, '格式未知')

  const body = legacy ? msg : msg.data
  const isClear = t === 'clearDietSnapshot' || t === 'clearLiveActivity'
  if (!(isClear && body == null) && !isRecord(body)) return recordRejected(path, '数据无效')
  // Normalize before marking a response; a known type alone does not count.
  let clean = body
  try {
    if (t === 'watchfaceConfig') clean = sanitizeConfig(body)
    if (t === 'dietSnapshot') clean = normalizeDiet(body)
    if (t === 'liveActivity') clean = normalizeLive(body)
  } catch (e) {
    return recordRejected(path, '数据无效')
  }
  if (!isClear && !clean) return recordRejected(path, '数据无效')

  if (t !== 'waterDeltaAck') {
    lastRx = { path, label: RX_NAMES[t] }
    if (session) session.pullTimedOut = false
    clearRequest()
  }

  if (t === 'watchfaceConfig') {
    configQueue.push({ scope: cbMap, current: session, msg, clean })
    drainConfigs()
    return
  }

  if (t === 'clearDietSnapshot') {
    cacheUpdates.diet++
    writeJsonCache(CACHE_DIET, null)
    if (cbMap && cbMap.onDiet) cbMap.onDiet(null)
  } else if (t === 'dietSnapshot') {
    cacheUpdates.diet++
    clean.updatedAt = Date.now()
    writeJsonCache(CACHE_DIET, clean)
    if (cbMap && cbMap.onDiet) cbMap.onDiet(clean)
  } else if (t === 'cardData') {
    cacheUpdates.cards++
    if (session && clean.waterDeltaAck === true) session.waterAck = true
    writeJsonCache(CACHE_CARDS, clean)
    acceptCardData(clean)
    flushWater()
  } else if (t === 'waterDeltaAck') {
    if (!water || !water.pending.length || clean.clientId !== water.clientId ||
        clean.seq !== water.pending[0].seq || !Number.isSafeInteger(clean.waterMl) || clean.waterMl < 0) return
    cancelWaterRetry()
    waterWrites.push({ total: clean.waterMl, change: (state) => {
      if (!state.pending.length || state.pending[0].seq !== clean.seq) return null
      return Object.assign({}, state, { acknowledgedTotal: clean.waterMl, pending: state.pending.slice(1) })
    } })
    drainWaterWrites()
    return
  } else if (t === 'liveActivity' || t === 'clearLiveActivity') {
    cacheUpdates.live++
    livePayload = clean || null
    writeJsonCache(CACHE_LIVE, livePayload)
    const displayed = publishLive()
    if (clean) sendAck('liveActivityAck', { id: clean.id, displayed })
  }
  report('synced')
}

function sendAck(type, payload) {
  if (!session || !session.opened) return
  try {
    session.conn.send({ data: { type, ts: Date.now(), data: payload }, success: () => {}, fail: () => {} })
  } catch (e) {}
}

function retire(current) {
  if (!current || session !== current) return
  session = null // Invalidate queued or synchronous close callbacks before closing the handle.
  clearTimeout(current.openTimer)
  clearRequest()
  cancelWaterRetry()
  try { current.conn.close({ success: () => {}, fail: () => {} }) } catch (e) {}
}

function openSession() {
  if (session) return true
  if (!cbMap) return false
  const current = { conn: null, opened: false, pullTimedOut: false, openTimer: null }
  session = current
  lastRx = null
  report('connecting')
  const active = () => session === current
  const ended = (reason) => {
    if (!active()) return
    retire(current)
    report(reason)
  }
  try {
    const opts = { package: PHONE_PACKAGE }
    if (PHONE_FINGERPRINT) opts.fingerprint = PHONE_FINGERPRINT
    const conn = current.conn = interconnect.instance(opts)
    const onOpen = () => {
      if (!active() || current.opened) return
      current.opened = true
      clearTimeout(current.openTimer)
      report('connected')
      requestAllSync()
    }
    const onMessage = (data) => {
      if (!active()) return
      if (data && data.isFileType) return recordRejected('event', '格式未知')
      onOpen()
      if (active()) handleMessage(data)
    }
    const onClose = () => ended('closed')
    const onError = (err) => ended('err:' + (err && err.code !== undefined ? err.code : 'open'))
    current.openTimer = setTimeout(() => ended('openTimeout'), REQ_TIMEOUT_MS)
    conn.onOpen = onOpen; conn.onopen = onOpen
    conn.onClose = onClose; conn.onclose = onClose
    conn.onError = onError; conn.onerror = onError
    conn.onMessage = onMessage; conn.onmessage = onMessage
    return active()
  } catch (e) {
    ended('offline')
    return false
  }
}

function acceptCardData(cards, fromCache = false) {
  const data = Object.assign({}, cards)
  if (Number.isSafeInteger(cards.waterMl) && cards.waterMl >= 0 &&
      (!water || !water.pending.length || cardWater === null) &&
      !(fromCache && water && Number.isSafeInteger(water.acknowledgedTotal))) cardWater = cards.waterMl
  delete data.waterMl
  if (cbMap && cbMap.onCardData) cbMap.onCardData(data)
  publishWater()
}

export function connectStudioLink(callbacks) {
  if (!cbMap) {
    const scope = cbMap = callbacks || {}
    const restore = (name, key, apply) => {
      const generation = cacheUpdates[name]
      readJsonCache(key, (data) => {
        if (cbMap === scope && generation === cacheUpdates[name] && data) apply(data)
      })
    }
    restore('diet', CACHE_DIET, d => { if (scope.onDiet) scope.onDiet(normalizeDiet(d)) })
    restore('cards', CACHE_CARDS, (cards) => acceptCardData(cards, true))
    restore('live', CACHE_LIVE, l => { livePayload = l; publishLive() })
    if (!dismissalReady) readJsonCache(CACHE_DISMISSED, (saved) => {
      if (cbMap !== scope) return
      dismissed = isRecord(saved) ? saved : {}
      dismissalReady = true
      if (livePayload) publishLive()
    })
    if (!waterReady) readJsonCache(CACHE_WATER, (saved) => {
      if (cbMap !== scope) return
      water = isRecord(saved) && Array.isArray(saved.pending) ? saved : {
        clientId: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2), nextSeq: 1, pending: [],
      }
      waterReady = true
      if (cacheUpdates.cards === 0 && Number.isSafeInteger(water.acknowledgedTotal)) cardWater = water.acknowledgedTotal
      drainWaterWrites()
      publishWater()
      flushWater()
    })
  }
  return openSession()
}

export function requestAllSync() {
  if (!session) return openSession()
  const current = session
  if (!current.opened) return true // Opening already queued an initial pull.
  if (current.pullTimedOut) {
    retire(current)
    return openSession()
  }
  clearRequest()
  lastRx = null
  const pending = { timer: null }
  request = pending
  const active = () => session === current && request === pending
  const fail = (code) => {
    if (!active()) return
    retire(current)
    report('err:' + code)
  }
  pending.timer = setTimeout(() => {
    if (!active()) return
    clearRequest()
    // Leave the handle available for late or unsolicited data until the next tap.
    current.pullTimedOut = true
    report('timeout')
  }, REQ_TIMEOUT_MS)
  report('requested')
  try {
    current.conn.send({
      data: { type: 'getAllSync', ts: Date.now() },
      success: () => {},
      fail: (_message, code) => fail(code !== undefined ? code : 'send'),
    })
    return true
  } catch (e) {
    fail('exc')
    return false
  }
}

export function sendWaterDelta(deltaMl, startingTotal) {
  if (deltaMl !== 250 && deltaMl !== -250) return false
  if (cardWater === null) cardWater = startingTotal
  waterWrites.push({ change: (state) => Object.assign({}, state, {
    nextSeq: state.nextSeq + 1,
    pending: state.pending.concat([{ seq: state.nextSeq, deltaMl }]),
  }) })
  drainWaterWrites()
  return true
}

export function disconnectStudioLink() {
  retire(session)
  cbMap = null
  livePayload = null
  status = 'idle'
  lastRx = null
}

export function formatSyncStatus(value) {
  if (value === 'connecting') return '正在打开会话…'
  if (value === 'requested') return '等待手机响应…'
  if (value === 'connected') return '会话已打开'
  if (value === 'synced') return '收到手机数据'
  if (value === 'config') return '配置已应用'
  if (value === 'configError') return '配置应用失败'
  if (value === 'waterError') return '饮水上行失败'
  if (value === 'timeout') return '响应超时 · 点此重试'
  if (value === 'openTimeout') return '连接超时 · 点此重试'
  if (value === 'offline' || value === 'closed') return '会话未连接 · 点此重试'
  if (value === 'err:1007') return '签名不匹配 (1007)'
  if (value && value.indexOf('err:') === 0) return '连接异常 (' + (value.slice(4) || '?') + ')'
  return '轻点同步数据'
}
