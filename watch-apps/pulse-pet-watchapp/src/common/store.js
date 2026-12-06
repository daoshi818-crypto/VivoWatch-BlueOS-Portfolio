// Shared Pure-Watch State Store & Event Bridge (Real BlueOS Stress 1-99 Binding)
export const LOCAL_STATE_KEY = 'pulsepet_watch_state_v2'
export const GLOBAL_STATE_KEY = 'pulsepet.SHARED_STATE_V1'
export const SHARED_EVENT_NAME = 'pulsepet.event.STATE_UPDATE'

export const SENSITIVITY_PRESETS = {
  relaxed: { id: 'relaxed', label: '偏宽松', excellentMax: 35, normalMax: 65, stressMax: 84 },
  standard: { id: 'standard', label: '标准', excellentMax: 29, normalMax: 59, stressMax: 79 },
  sensitive: { id: 'sensitive', label: '较敏感', excellentMax: 24, normalMax: 49, stressMax: 69 },
}

export const THEME_PACKS = {
  cocoa: {
    id: 'cocoa',
    name: '冬日热可可',
    accent: '#34D399',
    sprites: {
      excellent: '/assets/sprites/cocoa_excellent.png',
      normal: '/assets/sprites/cocoa_normal.png',
      stress: '/assets/sprites/cocoa_stress.png',
      overload: '/assets/sprites/cocoa_overload.png',
    },
  },
  hangyodon: {
    id: 'hangyodon',
    name: '汉顿人鱼',
    accent: '#38BDF8',
    sprites: {
      excellent: '/assets/sprites/hangyodon_excellent.png',
      normal: '/assets/sprites/hangyodon_normal.png',
      stress: '/assets/sprites/hangyodon_stress.png',
      overload: '/assets/sprites/hangyodon_overload.png',
    },
  },
  puppy: {
    id: 'puppy',
    name: '垂耳小狗',
    accent: '#F59E0B',
    sprites: {
      excellent: '/assets/sprites/puppy_excellent.png',
      normal: '/assets/sprites/puppy_normal.png',
      stress: '/assets/sprites/puppy_stress.png',
      overload: '/assets/sprites/puppy_overload.png',
    },
  },
  dave: {
    id: 'dave',
    name: '潜水员戴夫',
    accent: '#3B82F6',
    sprites: {
      excellent: '/assets/sprites/dave_excellent.png',
      normal: '/assets/sprites/dave_normal.png',
      stress: '/assets/sprites/dave_stress.png',
      overload: '/assets/sprites/dave_overload.png',
    },
  },
  grow_kikyo: {
    id: 'grow_kikyo',
    name: 'Q版桔梗',
    accent: '#F472B6',
    sprites: {
      excellent: '/assets/sprites/kikyo_energetic.png',
      normal: '/assets/sprites/kikyo_normal.png',
      stress: '/assets/sprites/kikyo_stress.png',
      overload: '/assets/sprites/kikyo_stress.png',
    },
  },
  inwave_minions: {
    id: 'inwave_minions',
    name: '小黄人&布朗熊',
    accent: '#FFD60A',
    sprites: {
      excellent: '/assets/sprites/inwave_excellent.png',
      normal: '/assets/sprites/inwave_normal.png',
      stress: '/assets/sprites/inwave_stress.png',
      overload: '/assets/sprites/inwave_overload.png',
    },
  },
}

export const THEME_ORDER = ['cocoa', 'hangyodon', 'puppy', 'dave', 'grow_kikyo', 'inwave_minions']

export const PASTEL_STOPS = [
  [250, 137, 189], // #FA89BD
  [232, 166, 225], // #E8A6E1
  [192, 187, 243], // #C0BBF3
  [147, 204, 241], // #93CCF1
  [116, 225, 226], // #74E1E2
]

function hex2(n) {
  const s = Math.max(0, Math.min(255, Math.round(n))).toString(16).toUpperCase()
  return s.length < 2 ? '0' + s : s
}

export function samplePastelHex(t) {
  const cl = !t || t < 0 ? 0 : (t > 1 ? 1 : t)
  const pos = cl * (PASTEL_STOPS.length - 1)
  const idx = Math.min(PASTEL_STOPS.length - 2, Math.floor(pos))
  const f = pos - idx
  const c0 = PASTEL_STOPS[idx], c1 = PASTEL_STOPS[idx + 1]
  return '#' +
    hex2(c0[0] + (c1[0] - c0[0]) * f) +
    hex2(c0[1] + (c1[1] - c0[1]) * f) +
    hex2(c0[2] + (c1[2] - c0[2]) * f)
}

export const STRESS_TIERS = {
  excellent: {
    id: 'excellent',
    inwaveLabel: '松弛拉满',
    growLabel: '松弛拉满',
    stressDefault: 22,
    accent: '#74E1E2',
    growTextColor: '#74E1E2',
    bgTop: '#0E4548',
    bgMid: '#062024',
    bgBot: '#000000',
    growBgTop: '#6B5312',
    growBgMid: '#261C05',
  },
  normal: {
    id: 'normal',
    inwaveLabel: '稳稳拿捏',
    growLabel: '稳稳拿捏',
    stressDefault: 42,
    accent: '#93CCF1',
    growTextColor: '#93CCF1',
    bgTop: '#163B59',
    bgMid: '#081B2C',
    bgBot: '#000000',
    growBgTop: '#184463',
    growBgMid: '#091A28',
  },
  stress: {
    id: 'stress',
    inwaveLabel: '有点上头',
    growLabel: '有点上头',
    stressDefault: 68,
    accent: '#E5A8E4',
    growTextColor: '#E8A6E1',
    bgTop: '#4A2454',
    bgMid: '#1F0E26',
    bgBot: '#000000',
    growBgTop: '#562958',
    growBgMid: '#210E24',
  },
  overload: {
    id: 'overload',
    inwaveLabel: '红温警报',
    growLabel: '彻底红温',
    stressDefault: 86,
    accent: '#FA89BD',
    growTextColor: '#FA89BD',
    bgTop: '#611936',
    bgMid: '#260916',
    bgBot: '#000000',
    growBgTop: '#641F36',
    growBgMid: '#240A14',
  },
}

export function describeStressEmotion(score, sensitivity) {
  const th = SENSITIVITY_PRESETS[sensitivity] || SENSITIVITY_PRESETS.standard
  const v = Number(score)
  if (!isFinite(v) || v < 1 || v > 99) {
    return { tierId: 'normal', label: '萌宠压力', tip: '暂无样本', color: '#B5BED1', norm: 0.5 }
  }
  const norm = Math.max(0, Math.min(1, (99 - v) / 98))
  const color = samplePastelHex(norm)
  if (v <= th.excellentMax) {
    const mid = Math.max(1, Math.floor(th.excellentMax * 0.52))
    return v <= mid
      ? { tierId: 'excellent', label: '惬意放空', tip: '放空充电中，享受此刻', color, norm }
      : { tierId: 'excellent', label: '松弛拉满', tip: '轻快在线，节奏刚好', color, norm }
  }
  if (v <= th.normalMax) {
    const mid = Math.floor((th.excellentMax + th.normalMax) / 2)
    return v <= mid
      ? { tierId: 'normal', label: '稳稳拿捏', tip: '心态平稳，游刃有余', color, norm }
      : { tierId: 'normal', label: '小忙但稳', tip: '有序运转，一切尽在掌握', color, norm }
  }
  if (v <= th.stressMax) {
    const mid = Math.floor((th.normalMax + th.stressMax) / 2)
    return v <= mid
      ? { tierId: 'stress', label: '眉头微皱', tip: '略感紧绷，放慢半拍', color, norm }
      : { tierId: 'stress', label: '有点上头', tip: '起身喝口水，喘口气吧', color, norm }
  }
  const mid = Math.floor((th.stressMax + 99) / 2)
  return v <= mid
    ? { tierId: 'overload', label: '快要红温', tip: '压力偏高，先深呼吸 3 次', color, norm }
    : { tierId: 'overload', label: '彻底红温', tip: '暂停一分钟，给自己降降温', color, norm }
}

export function pad2(n) { return n < 10 ? '0' + n : '' + n }

// BlueOS HealthManager IDs used when older firmware omits the DATA_TYPES table.
export function healthType(health, metric) {
  const types = health && health.DATA_TYPES
  const value = types && types[metric === 'heart' ? 'HEART_RATE' : 'STRESS']
  return value == null ? (metric === 'heart' ? 0 : 9) : value
}

export function extractHealthSample(raw, metric, type, inheritedTs = 0) {
  if (Array.isArray(raw)) {
    let latest = null
    for (let i = 0; i < raw.length; i++) {
      const sample = extractHealthSample(raw[i], metric, type, inheritedTs)
      if (sample && (!latest || sample.ts >= latest.ts)) latest = sample
    }
    return latest
  }
  if (raw && typeof raw === 'object') {
    if (raw.dataType != null && String(raw.dataType) !== String(type)) return null
    const ts = Number(raw.timestamp || raw.timeStamp || raw.time || raw.endTime || raw.startTime) || inheritedTs
    const keys = metric === 'heart'
      ? ['heartRate', 'hr', 'bpm', 'lastValue', 'value', 'val']
      : ['stress', 'pressure', 'score', 'value', 'val']
    const nested = keys.concat(['data', 'samples', 'list', 'records'])
    for (let i = 0; i < nested.length; i++) {
      const sample = extractHealthSample(raw[nested[i]], metric, type, ts)
      if (sample) return sample
    }
    return null
  }
  const value = typeof raw === 'number' || typeof raw === 'string' ? Number(raw) : NaN
  const valid = metric === 'heart' ? value >= 30 && value <= 240 : value >= 1 && value <= 99
  return valid ? { value: Math.round(value), ts: inheritedTs } : null
}

export function formatSampleClock(ts) {
  if (!ts) return ''
  const d = new Date(ts < 1e12 ? ts * 1000 : ts)
  return pad2(d.getHours()) + ':' + pad2(d.getMinutes())
}

export function defaultState() {
  return {
    activeTheme: 'cocoa',
    appStyle: 'inwave_app', // 'inwave_app' | 'grow_ring'
    faceMode: 'inwave_face', // 'inwave_face' | 'inwave_app' | 'grow_ring'
    sensitivity: 'standard',
    stressScore: null,
    bpm: null,
    measuredAt: '',
    sampleSource: null,
    sampleEpoch: 0,
    configEpoch: 0,
    history: [],
  }
}

export function sanitizeState(raw) {
  const d = defaultState()
  if (!raw || typeof raw !== 'object') return d
  const appStyle = raw.appStyle === 'grow_ring' ? 'grow_ring' : 'inwave_app'
  const faceMode = ['inwave_face', 'inwave_app', 'grow_ring'].indexOf(raw.faceMode) >= 0
    ? raw.faceMode
    : d.faceMode
  const sensitivity = SENSITIVITY_PRESETS[raw.sensitivity] ? raw.sensitivity : d.sensitivity
  const score = Number(raw.stressScore)
  const hasSample = raw.sampleSource === 'sensor' && score >= 1 && score <= 99
  const bpm = Number(raw.bpm)
  const hist = raw.sampleSource === 'sensor' && Array.isArray(raw.history)
    ? raw.history.filter((v) => Number.isFinite(v) && v >= 1 && v <= 99).slice(-7) : []
  return {
    activeTheme: THEME_PACKS[raw.activeTheme] ? raw.activeTheme : d.activeTheme,
    appStyle,
    faceMode,
    sensitivity,
    stressScore: hasSample ? Math.round(score) : null,
    bpm: raw.sampleSource === 'sensor' && bpm >= 30 && bpm <= 240 ? Math.round(bpm) : null,
    sampleSource: hasSample ? 'sensor' : null,
    sampleEpoch: hasSample && Number.isFinite(raw.sampleEpoch) ? raw.sampleEpoch : 0,
    configEpoch: Number.isFinite(raw.configEpoch) ? raw.configEpoch : 0,
    measuredAt: hasSample ? formatSampleClock(raw.sampleEpoch) : '',
    history: hist,
  }
}

export function classifyStressScore(score, sensitivity) {
  const th = SENSITIVITY_PRESETS[sensitivity] || SENSITIVITY_PRESETS.standard
  const v = Number(score) || 42
  if (v <= th.excellentMax) return 'excellent'
  if (v <= th.normalMax) return 'normal'
  if (v <= th.stressMax) return 'stress'
  return 'overload'
}

export function getThemePack(id) {
  return THEME_PACKS[id] || THEME_PACKS.cocoa
}

export function loadWatchState(storage, cb) {
  const fb = defaultState()
  if (!storage || typeof storage.get !== 'function') { if (cb) cb(fb); return }
  try {
    storage.get({
      key: LOCAL_STATE_KEY,
      default: '',
      success: (raw) => {
        if (!raw) { if (cb) cb(fb); return }
        try {
          const obj = typeof raw === 'string' ? JSON.parse(raw) : raw
          if (cb) cb(sanitizeState(obj))
        } catch (e) { if (cb) cb(fb) }
      },
      fail: () => { if (cb) cb(fb) },
    })
  } catch (e) { if (cb) cb(fb) }
}

export function saveAndBroadcastState(storage, event, state, cb) {
  const clean = sanitizeState(state)
  const serialized = JSON.stringify(clean)
  if (storage && typeof storage.set === 'function') {
    try {
      storage.set({ key: LOCAL_STATE_KEY, value: serialized, success: () => { if (cb) cb(clean) }, fail: () => { if (cb) cb(clean) } })
    } catch (e) { if (cb) cb(clean) }
    try {
      storage.set({ key: GLOBAL_STATE_KEY, value: serialized, global: true, success: () => {}, fail: () => {} })
    } catch (e) {}
  } else if (cb) {
    cb(clean)
  }
  if (event && typeof event.publish === 'function') {
    try {
      event.publish({
        eventName: SHARED_EVENT_NAME,
        options: { params: clean, permissions: ['all'] },
      })
    } catch (e) {}
  }
  return clean
}
