import { SourceTextModule, SyntheticModule, createContext } from 'node:vm'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'

async function harness({ failFirst = false, configDone, storageData = {}, holdReads = false } = {}) {
  const timers = new Map()
  let nextTimer = 0
  let attempts = 0
  const sessions = []
  const statuses = []
  const configs = []
  const diets = []
  const cards = []
  const activities = []
  const reads = {}
  const context = createContext({
    Date,
    setTimeout: (callback) => { timers.set(++nextTimer, callback); return nextTimer },
    clearTimeout: (id) => timers.delete(id),
  })
  const api = new SourceTextModule(readFileSync(new URL('../watchface-apple-studio/src/watchface/studio-link.js', import.meta.url), 'utf8'), { context })
  const config = new SourceTextModule(readFileSync(new URL('../watchface-apple-studio/src/watchface/config.js', import.meta.url), 'utf8'), { context })
  const mock = (value) => new SyntheticModule(['default'], function () { this.setExport('default', value) }, { context })
  const storage = mock({
    get(options) {
      const value = storageData[options.key];
      if (holdReads) reads[options.key] = () => options.success(value);
      else options.success(value);
    },
    set({ key, value, success }) { storageData[key] = value; success() },
    delete({ key, success }) { delete storageData[key]; success() },
  })
  const interconnect = mock({ instance() {
    if (++attempts === 1 && failFirst) throw Error('mock instance error')
    const conn = { sent: [], send(packet) { this.sent.push(packet) }, close() {} }
    sessions.push(conn)
    return conn
  } })
  await api.link((name) => name.endsWith('config.js') ? config : name.includes('storage') ? storage : interconnect)
  await api.evaluate()
  const link = api.namespace
  link.connectStudioLink({ onStatus: (value) => statuses.push(value), onConfig: (cfg, done) => { configs.push(cfg); if (configDone) configDone(done); else done(true) }, onDiet: (diet) => diets.push(diet),
    onCardData: (data) => cards.push(data), onLive: (activity) => { activities.push(activity); return !!activity } })
  return { link, sessions, statuses, configs, diets, cards, activities, reads, timers, tick() {
    const callbacks = [...timers.values()]
    timers.clear()
    callbacks.forEach((f) => f())
  } }
}

test('tap retries instance after initial failure and sends once when it opens', async () => {
  const { link, sessions } = await harness({ failFirst: true })
  assert.equal(sessions.length, 0)
  assert.equal(link.requestAllSync(), true)
  assert.equal(sessions.length, 1)
  assert.equal(sessions[0].sent.length, 0)
  link.requestAllSync()
  sessions[0].onOpen()
  assert.deepEqual(sessions[0].sent.map((x) => x.data.type), ['getAllSync'])
})

test('tap reconnects after close and ignores open/error/message/send callbacks from old session', async () => {
  const { link, sessions, statuses, configs } = await harness()
  const first = sessions[0]
  first.onOpen()
  const stale = { open: first.onOpen, error: first.onError, message: first.onMessage, sent: first.sent[0] }
  first.onClose()
  assert.equal(link.requestAllSync(), true)
  assert.equal(sessions.length, 2)
  const second = sessions[1]
  second.onOpen()
  const n = statuses.length
  stale.open(); stale.error({ code: 1007 }); stale.sent.success(); stale.sent.fail(null, 1007)
  stale.message({ data: JSON.stringify({ type: 'watchfaceConfig', data: { presetId: 'stale' } }) })
  assert.equal(statuses.length, n)
  assert.equal(configs.length, 0)
  assert.equal(first.sent.length, 1)
  assert.equal(second.sent.length, 1)
})

test('a pending connection that never opens expires and a tap creates a new connection', async () => {
  const { link, sessions, tick } = await harness()
  tick()
  assert.equal(link.requestAllSync(), true)
  assert.equal(sessions.length, 2)
  sessions[1].onOpen()
  assert.equal(sessions[1].sent[0].data.type, 'getAllSync')
})

test('only the current request changes diagnostics; config ACK echoes the transport request ID', async () => {
  const { link, sessions, statuses, configs } = await harness()
  const conn = sessions[0]
  conn.onOpen()
  const first = conn.sent[0]
  link.requestAllSync()
  const n = statuses.length
  first.fail(null, 1007)
  assert.equal(statuses.length, n)
  conn.onMessage({ data: JSON.stringify({ type: 'watchfaceConfig', requestId: 'apply-123', data: { presetId: 'studio' } }) })
  assert.equal(configs.length, 1)
  assert.equal(conn.sent.at(-1).data.type, 'watchfaceConfigAck')
  assert.equal(conn.sent.at(-1).data.data.requestId, 'apply-123')
  assert.match(link.getStudioLinkDiagnostic(), /配置/)
})

test('pull timeout retains late receive until a tap explicitly reopens', async () => {
  const { link, sessions, configs, tick } = await harness()
  const first = sessions[0]
  first.onOpen()
  tick()
  first.onMessage({ data: JSON.stringify({ type: 'watchfaceConfig', data: {} }) })
  assert.equal(configs.length, 1)
  link.requestAllSync()
  assert.equal(sessions.length, 1)
  tick()
  link.requestAllSync()
  assert.equal(sessions.length, 2)
})

const framedConfig = (id = 'wrapped') => ({
  type: 'watchfaceConfig', requestId: id,
  data: { presetId: 'original', msg: { presetId: 'do_not_unwrap' } },
  msg: { type: 'watchfaceConfig', data: { presetId: 'also_do_not_unwrap' } },
})

for (const [label, path, wrap] of [
  ['msg wrapper', 'event.msg', (event) => ({ msg: event })],
  ['nested object wrappers', 'event.data.data.msg', (event) => ({ data: { data: { msg: event } } })],
  ['BOM JSON', 'event.json', (event) => '\uFEFF  ' + JSON.stringify(event)],
  ['mixed data/msg/string/BOM', 'event.data.json.msg.data', (event) => ({ data: '\uFEFF' + JSON.stringify({ msg: { data: event } }) })],
]) {
  test(`dispatch ${label} without losing business fields or requestId`, async () => {
    const { link, sessions, configs, tick } = await harness()
    const conn = sessions[0]
    conn.onOpen()
    conn.onMessage(wrap(framedConfig()))
    assert.equal(configs.length, 1)
    assert.equal(configs[0].presetId, 'original')
    assert.equal(conn.sent.at(-1).data.type, 'watchfaceConfigAck')
    assert.equal(conn.sent.at(-1).data.data.requestId, 'wrapped')
    assert.equal(link.getStudioLinkDiagnostic().split(' · ')[0], path)
    tick()
    assert.doesNotMatch(link.getStudioLinkDiagnostic(), /超时/)
  })
}

test('envelope decoder is bounded and does not fall through a typed unknown business packet', async () => {
  const { link, sessions, configs, tick } = await harness()
  const conn = sessions[0]
  conn.onOpen()
  let nested = framedConfig('max')
  for (let i = 0; i < 7; i++) nested = { data: nested }
  conn.onMessage(nested)
  assert.equal(configs.length, 1)
  assert.equal(conn.sent.at(-1).data.data.requestId, 'max')
  link.requestAllSync()
  conn.onMessage({ data: nested })
  conn.onMessage({ type: 'other', data: framedConfig('must-not-unwrap') })
  assert.equal(configs.length, 1)
  assert.equal(conn.sent.filter((r) => r.data.type === 'watchfaceConfigAck').length, 1)
  tick()
  assert.match(link.getStudioLinkDiagnostic(), /响应超时.*格式未知/)
})

test('timeout distinguishes no onMessage from unknown or invalid packets without leaking payloads', async () => {
  const quiet = await harness()
  quiet.sessions[0].onOpen()
  quiet.tick()
  assert.match(quiet.link.getStudioLinkDiagnostic(), /响应超时.*未收到消息/)
  for (const [packet, diagnostic] of [
    [undefined, /格式未知/],
    [{ isFileType: true }, /格式未知/],
    [' '.repeat(131072) + '{}', /数据无效/],
    [{ type: 'watchfaceConfig', data: [] }, /数据无效/],
    [{ msg: { unexpected: 'do_not_log_payload' } }, /格式未知/],
    ['{not_json:"do_not_log_payload"', /数据无效/],
    [{ type: 'watchfaceConfig', data: 'do_not_log_payload' }, /数据无效/],
    [{ type: 'dietSnapshot', data: { unexpected: 'do_not_log_payload' } }, /数据无效/],
  ]) {
    const { link, sessions, configs, tick } = await harness()
    const conn = sessions[0]
    conn.onOpen()
    conn.onMessage(packet)
    assert.equal(configs.length, 0)
    assert.equal(conn.sent.length, 1)
    assert.match(link.getStudioLinkDiagnostic(), diagnostic)
    tick()
    assert.match(link.getStudioLinkDiagnostic(), /响应超时/)
    assert.match(link.getStudioLinkDiagnostic(), diagnostic)
    assert.doesNotMatch(link.getStudioLinkDiagnostic(), /do_not_log_payload/)
  }
})

test('OpenGym device frame event.data.data (both objects) applies and exposes the decode path', async () => {
  const { link, sessions, configs, tick } = await harness()
  const conn = sessions[0]
  conn.onOpen()
  conn.onMessage({ data: { data: framedConfig('device-double-object') } })
  assert.equal(configs.length, 1)
  assert.equal(conn.sent.at(-1).data.data.requestId, 'device-double-object')
  assert.equal(link.getStudioLinkDiagnostic().split(' · ')[0], 'event.data.data')
  tick()
  assert.doesNotMatch(link.getStudioLinkDiagnostic(), /超时/)
})


test('legacy diet remains compatible and a new pull cannot reuse an old decode diagnostic', async () => {
  const { link, sessions, diets, tick } = await harness()
  const conn = sessions[0]
  conn.onOpen()
  conn.onMessage({ data: { msg: { consumed: 500, goal: 1800, hasData: true } } })
  assert.equal(diets.length, 1)
  assert.equal(diets[0].consumed, 500)
  assert.match(link.getStudioLinkDiagnostic(), /^event\.data\.msg.*饮食/)
  link.requestAllSync()
  tick()
  assert.match(link.getStudioLinkDiagnostic(), /响应超时.*未收到消息/)
  assert.doesNotMatch(link.getStudioLinkDiagnostic(), /event/)
})


test('drops startup cache reads after newer data arrives', async () => {
  const storageData = {
    ams_live_v1: JSON.stringify({ id: 'old', expiresAt: Date.now() + 120000 }),
    ams_cards_v1: JSON.stringify({ waterMl: 1000 }),
    ams_diet_v1: JSON.stringify({ hasData: true, day: '2026-12-06', consumed: 800 }),
  }
  const { sessions, reads, cards, activities, diets } = await harness({ holdReads: true, storageData })
  const conn = sessions[0]
  conn.onMessage({ type: 'clearLiveActivity' })
  conn.onMessage({ type: 'clearDietSnapshot' })
  conn.onMessage({ type: 'cardData', data: { waterMl: 1250 } })
  for (const read of Object.values(reads)) read()
  assert.equal(activities.some(Boolean), false)
  assert.equal(cards.at(-1).waterMl, 1250)
  assert.equal(diets.at(-1), null)
})

test('waits for durable config result and rejects failed writes', async () => {
  let finish
  const { sessions } = await harness({ configDone: (done) => { finish = done } })
  const conn = sessions[0]
  conn.onMessage({ type: 'watchfaceConfig', requestId: 'write-test', data: {} })
  assert.equal(conn.sent.some(x => x.data.type === 'watchfaceConfigAck'), false)
  finish(false)
  assert.equal(conn.sent.at(-1).data.data.ok, false)
  assert.equal(conn.sent.at(-1).data.data.requestId, 'write-test')
})

test('keeps a dismissed live activity hidden through replay and restart', async () => {
  const storageData = {}
  const event = { type: 'liveActivity', data: { id: 'meeting_1', expiresAt: Date.now() + 120000 } }
  const a = await harness({ storageData })
  a.sessions[0].onMessage(event)
  a.link.dismissStudioLive(event.data.id, event.data.expiresAt)
  a.sessions[0].onMessage(event)
  assert.equal(a.sessions[0].sent.at(-1).data.data.displayed, false)
  const b = await harness({ storageData })
  b.sessions[0].onMessage(event)
  assert.equal(b.activities.some(Boolean), false)
  b.sessions[0].onMessage({ type: 'liveActivity', data: { ...event.data, id: 'meeting_2' } })
  assert.equal(b.activities.at(-1).id, 'meeting_2')
})

test('keeps offline water mutations through restart and drains only on matching application receipt', async () => {
  const storageData = {}
  const a = await harness({ storageData })
  a.link.sendWaterDelta(250, 1000)
  a.link.sendWaterDelta(-250, 1250)
  assert.equal(JSON.parse(storageData.ams_water_outbox_v1).pending.length, 2)
  const { sessions, cards, tick } = await harness({ storageData })
  const conn = sessions[0]
  conn.onMessage({ type: 'cardData', data: { waterMl: 1000 } })
  assert.equal(conn.sent.filter(x => x.data.type === 'waterDelta').length, 0)
  conn.onMessage({ type: 'cardData', data: { waterMl: 1000, waterDeltaAck: true } })
  const first = conn.sent.at(-1).data.data
  tick()
  assert.equal(conn.sent.at(-1).data.data.seq, first.seq)
  conn.onMessage({ type: 'waterDeltaAck', data: { ...first, clientId: 'other', waterMl: 1250 } })
  assert.equal(JSON.parse(storageData.ams_water_outbox_v1).pending.length, 2)
  conn.onMessage({ type: 'waterDeltaAck', data: { ...first, waterMl: 1250 } })
  const second = conn.sent.at(-1).data.data
  assert.equal(second.seq, first.seq + 1)
  conn.onMessage({ type: 'waterDeltaAck', data: { ...second, waterMl: 1000 } })
  assert.equal(JSON.parse(storageData.ams_water_outbox_v1).pending.length, 0)
  assert.equal(cards.at(-1).waterMl, 1000)
})
