// BlueXlink bridge between vivo WATCH GT watchface and Android D:\diet-diary.
// Phone app package: com.opennutritracker.ont.opennutritracker
import interconnect from '@blueos.bluexlink.connectionManager'
import storage from '@blueos.storage.storage'

export const PHONE_PACKAGE = 'com.opennutritracker.ont.opennutritracker'
// SHA-256 certificate fingerprint of the GitHub release diet-diary.apk.
export const PHONE_FINGERPRINT = 'e2d85596d98e5b4bcf5ca55ab204b432cf6c90d0195468dbd24d8deb52417bf5'

const CACHE_KEY = 'sm_diet_snapshot_v1'
const REQ_TIMEOUT_MS = 6000

let conn = null
let connected = false
let onUpdateCb = null
let onStatusCb = null
let cachedSnap = null
let reqTimer = null
let receivedSnapshot = false

function pad2(n) {
  return n < 10 ? '0' + n : '' + n
}

function clearReqTimer() {
  if (reqTimer !== null) {
    clearTimeout(reqTimer)
    reqTimer = null
  }
}

export function formatDayIdWithOffset(now, offsetMinutes) {
  const safeOffset =
    typeof offsetMinutes === 'number' && offsetMinutes >= 0 && offsetMinutes < 1440
      ? offsetMinutes
      : 0
  const shifted = new Date(now.getTime() - safeOffset * 60000)
  return (
    shifted.getFullYear() +
    '-' +
    pad2(shifted.getMonth() + 1) +
    '-' +
    pad2(shifted.getDate())
  )
}

export function isSnapshotToday(snap, now) {
  if (!snap || !snap.hasData || !snap.day) return false
  return snap.day === formatDayIdWithOffset(now || new Date(), snap.offsetMinutes || 0)
}

export function normalizeSnapshot(raw) {
  let obj = raw
  for (let depth = 0; depth < 8; depth++) {
    if (typeof obj === 'string') {
      try { obj = JSON.parse(obj.trim()) } catch (e) { return null }
      continue
    }
    if (!obj || typeof obj !== 'object' || obj.isFileType) return null
    if (obj.type === 'clearDietSnapshot') {
      return { cleared: true, hasData: false, day: '', offsetMinutes: 0, consumed: 0, goal: 0, macros: null, updatedAt: Date.now() }
    }
    if (typeof obj.hasData === 'boolean' || typeof obj.consumed === 'number' || typeof obj.goal === 'number') break
    if (obj.type && obj.type !== 'dietSnapshot') return null
    obj = obj.data != null ? obj.data : obj.msg
  }
  if (!obj || typeof obj !== 'object' ||
      (typeof obj.hasData !== 'boolean' && typeof obj.consumed !== 'number' && typeof obj.goal !== 'number')) {
    return null
  }

  const m = obj.macros || null
  const macros =
    m && m.protein && m.carbs && m.fat
      ? {
          protein: { g: Math.max(0, Math.round(Number(m.protein.g) || 0)), goalG: Math.max(0, Math.round(Number(m.protein.goalG) || 0)) },
          carbs: { g: Math.max(0, Math.round(Number(m.carbs.g) || 0)), goalG: Math.max(0, Math.round(Number(m.carbs.goalG) || 0)) },
          fat: { g: Math.max(0, Math.round(Number(m.fat.g) || 0)), goalG: Math.max(0, Math.round(Number(m.fat.goalG) || 0)) },
        }
      : null

  return {
    hasData: Boolean(obj.hasData),
    day: String(obj.day || ''),
    offsetMinutes: Number(obj.offsetMinutes) || 0,
    consumed: Math.max(0, Math.round(Number(obj.consumed) || 0)),
    goal: Math.max(0, Math.round(Number(obj.goal) || 0)),
    macros,
    updatedAt: Number(obj.updatedAt) || Date.now(),
  }
}

export function loadCachedSnapshot(cb) {
  try {
    storage.get({
      key: CACHE_KEY,
      default: '',
      success: (val) => {
        if (!val) {
          if (cb) cb(null)
          return
        }
        const snap = normalizeSnapshot(val)
        if (cb) cb(snap)
      },
      fail: () => {
        if (cb) cb(null)
      },
    })
  } catch (e) {
    if (cb) cb(null)
  }
}

function saveCachedSnapshot(snap) {
  cachedSnap = snap
  try {
    if (!snap || snap.cleared) {
      storage.delete({ key: CACHE_KEY, success: () => {}, fail: () => {} })
    } else {
      storage.set({ key: CACHE_KEY, value: JSON.stringify(snap), success: () => {}, fail: () => {} })
    }
  } catch (e) {}
}

function handleIncomingPayload(msg) {
  const snap = normalizeSnapshot(msg)
  if (!snap) return false
  receivedSnapshot = true
  clearReqTimer()
  if (snap.cleared) {
    saveCachedSnapshot(null)
    if (onUpdateCb) onUpdateCb(null)
    return true
  }
  snap.updatedAt = Date.now()
  saveCachedSnapshot(snap)
  if (onUpdateCb) onUpdateCb(snap)
  return true
}

export function getCachedSnapshot() {
  return cachedSnap
}

export function connectDietLink(onUpdate, onStatus) {
  onUpdateCb = onUpdate || null
  onStatusCb = onStatus || null

  const subscriber = onUpdateCb
  loadCachedSnapshot((snap) => {
    if (!receivedSnapshot && onUpdateCb === subscriber && snap && !snap.cleared) {
      cachedSnap = snap
      if (subscriber) subscriber(snap)
    }
  })
  requestDietRefresh()
}

function openConnection() {
  try {
    const connection = interconnect.instance({ package: PHONE_PACKAGE, fingerprint: PHONE_FINGERPRINT })
    conn = connection

    const handleOpen = () => {
      if (conn !== connection) return
      connected = true
      requestDietRefresh()
    }
    const handleClose = () => {
      if (conn !== connection) return
      connected = false
      clearReqTimer()
      if (onStatusCb) onStatusCb('closed')
    }
    const handleError = (err) => {
      if (conn !== connection) return
      connected = false
      clearReqTimer()
      const code = err && err.code !== undefined ? err.code : ''
      if (onStatusCb) onStatusCb('err:' + code)
    }
    const handleMessage = (data) => {
      if (conn !== connection) return
      connected = true
      if (data && data.isFileType) return
      const applied = handleIncomingPayload(data)
      if (applied && onStatusCb) onStatusCb('synced')
    }

    connection.onClose = handleClose
    connection.onError = handleError
    connection.onMessage = handleMessage
    connection.onOpen = handleOpen
    return true
  } catch (e) {
    conn = null
    connected = false
    if (onStatusCb) onStatusCb('err:' + (e && e.code != null ? e.code : 'init'))
    return false
  }
}

export function requestDietRefresh() {
  if (!onUpdateCb && !onStatusCb) return false
  if (!conn && !openConnection()) return false
  if (reqTimer !== null) return true
  const timer = setTimeout(() => {
    reqTimer = null
    if (onStatusCb) onStatusCb(connected ? 'timeout' : 'offline')
  }, REQ_TIMEOUT_MS)
  reqTimer = timer
  if (onStatusCb) onStatusCb('requested')

  try {
    conn.send({
      data: { type: 'getDietSnapshot', ts: Date.now() },
      success: () => {
        if (reqTimer === timer) connected = true
      },
      fail: (_msg, code) => {
        if (reqTimer !== timer) return
        clearReqTimer()
        if (onStatusCb) onStatusCb('err:' + (code !== undefined ? code : 'send'))
      },
    })
    return true
  } catch (e) {
    clearReqTimer()
    if (onStatusCb) onStatusCb('err:exc')
    return false
  }
}

export function disconnectDietLink() {
  clearReqTimer()
  onUpdateCb = null
  onStatusCb = null
  connected = false
  receivedSnapshot = false
  const connection = conn
  conn = null
  if (!connection) return
  try {
    connection.onOpen = null
    connection.onClose = null
    connection.onError = null
    connection.onMessage = null
    connection.close({ success: () => {}, fail: () => {} })
  } catch (e) {}
}

export function formatSyncStatus(status) {
  if (status === 'requested') return '同步中…'
  if (status === 'timeout') return '同步超时 · 点按重试'
  if (status === 'offline' || status === 'closed') return '未连手机 · 请打开饮食日记'
  if (status === 'err:1001') return '请安装饮食日记 (1001)'
  if (status === 'err:1002') return '请打开饮食日记 (1002)'
  if (status === 'err:1006') return '蓝牙未连接 (1006)'
  if (status === 'err:1007') return '签名不匹配 (1007)'
  if (status && status.indexOf('err:') === 0) {
    const code = status.slice(4) || '?'
    return '连接异常 (' + code + ')'
  }
  return '轻点同步饮食日记'
}
