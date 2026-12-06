// PulsePet Unified Watchface Config (Apple Watch Infograph v2.1 + 8-Tier Emotions + Low-Power Motion)
export const CONFIG_STORAGE_KEY = 'pulse_pet_config_v3'
const LEGACY_CONFIG_KEY = 'pulse_pet_config_v2'
export const CONFIG_EVENT = 'pulsepet.watchface.CONFIG_CHANGED'
export const SHARED_STATE_EVENT = 'pulsepet.event.STATE_UPDATE'
export const GLOBAL_STATE_KEY = 'pulsepet.SHARED_STATE_V1'
export const WATCH_APP_URI = 'hap://app/com.pulsepet.watchapp/pages/home'

export const VALID_MODES = ['inwave_face', 'inwave_app', 'grow_ring']
export const MODE_LABELS = { inwave_face: '图文大日期', inwave_app: '沉浸压力', grow_ring: 'Grow 彩虹环' }
export const VALID_RINGS = ['stress_app', 'steps', 'battery', 'heart', 'activity', 'weather', 'calendar']
export const RING_LABELS = { stress_app: '压力', steps: '步数', battery: '电量', heart: '心率', activity: '活动', weather: '天气', calendar: '日历' }
export const VALID_ANIM_MODES = ['wake', 'gentle', 'static']
export const ANIM_MODE_LABELS = { wake: '抬腕轻动', gentle: '柔和呼吸', static: '节能静帧' }

export const SENSITIVITY_PRESETS = {
  relaxed: { id: 'relaxed', label: '偏宽松', excellentMax: 35, normalMax: 65, stressMax: 84 },
  standard: { id: 'standard', label: '标准', excellentMax: 29, normalMax: 59, stressMax: 79 },
  sensitive: { id: 'sensitive', label: '较敏感', excellentMax: 24, normalMax: 49, stressMax: 69 },
}

// Continuous pastel pink -> lavender -> sky -> mint spectrum (Left: high stress 99 -> Right: relaxed 1)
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

export const THEME_PACKS = {
  cocoa: {
    id: 'cocoa',
    name: '冬日热可可',
    accent: '#74E1E2',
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
    accent: '#93CCF1',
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
    accent: '#E8A6E1',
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
    accent: '#74E1E2',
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
    accent: '#FA89BD',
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
    accent: '#C0BBF3',
    sprites: {
      excellent: '/assets/sprites/inwave_excellent.png',
      normal: '/assets/sprites/inwave_normal.png',
      stress: '/assets/sprites/inwave_stress.png',
      overload: '/assets/sprites/inwave_overload.png',
    },
  },
}

export const THEME_ORDER = ['cocoa', 'hangyodon', 'puppy', 'dave', 'grow_kikyo', 'inwave_minions']

export const STRESS_TIERS = {
  overload: {
    id: 'overload',
    inwaveLabel: '红温警报',
    growLabel: '彻底红温',
    moodHint: '暂停一分钟，给自己降降温',
    segmentIndex: 0,
    stressDefault: 86,
    accent: '#FA89BD',
    accentLite: '#FFB8D9',
    inwaveTitleColor: '#FA89BD',
    growLabelColor: '#FA89BD',
    bgTop: '#611936',
    bgMid: '#260916',
    bgBot: '#000000',
    growBgTop: '#641F36',
    growBgMid: '#240A14',
  },
  stress: {
    id: 'stress',
    inwaveLabel: '有点上头',
    growLabel: '有点上头',
    moodHint: '起身喝口水，喘口气吧',
    segmentIndex: 1,
    stressDefault: 68,
    accent: '#E5A8E4',
    accentLite: '#F3CCF2',
    inwaveTitleColor: '#E5A8E4',
    growLabelColor: '#E8A6E1',
    bgTop: '#4A2454',
    bgMid: '#1F0E26',
    bgBot: '#000000',
    growBgTop: '#562958',
    growBgMid: '#210E24',
  },
  normal: {
    id: 'normal',
    inwaveLabel: '稳稳拿捏',
    growLabel: '稳稳拿捏',
    moodHint: '心态平稳，游刃有余',
    segmentIndex: 2,
    stressDefault: 42,
    accent: '#93CCF1',
    accentLite: '#C2E3FA',
    inwaveTitleColor: '#93CCF1',
    growLabelColor: '#93CCF1',
    bgTop: '#163B59',
    bgMid: '#081B2C',
    bgBot: '#000000',
    growBgTop: '#184463',
    growBgMid: '#091A28',
  },
  excellent: {
    id: 'excellent',
    inwaveLabel: '松弛拉满',
    growLabel: '松弛拉满',
    moodHint: '放空充电中，享受此刻',
    segmentIndex: 3,
    stressDefault: 22,
    accent: '#74E1E2',
    accentLite: '#A8F0F0',
    inwaveTitleColor: '#74E1E2',
    growLabelColor: '#74E1E2',
    bgTop: '#0E4548',
    bgMid: '#062024',
    bgBot: '#000000',
    growBgTop: '#6B5312',
    growBgMid: '#261C05',
  },
}

// 8-tier fine-grained emotional spectrum (Scheme A: light, playful daily tone)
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

export function defaultConfig() {
  return {
    configVersion: 3,
    configEpoch: 0,
    activeTheme: 'cocoa',
    viewMode: 'inwave_face',
    rings: ['stress_app', 'steps', 'battery'],
    sensitivity: 'standard',
    animMode: 'wake',
    showSparkles: true,
  }
}

export function classifyStressScore(score, sensitivity) {
  const th = SENSITIVITY_PRESETS[sensitivity] || SENSITIVITY_PRESETS.standard
  const v = Number(score)
  if (!isFinite(v) || v <= 0) return 'normal'
  if (v <= th.excellentMax) return 'excellent'
  if (v <= th.normalMax) return 'normal'
  if (v <= th.stressMax) return 'stress'
  return 'overload'
}

export function getThemePack(id) {
  return THEME_PACKS[id] || THEME_PACKS.cocoa
}

export function sanitizeConfig(raw) {
  const d = defaultConfig()
  if (!raw || typeof raw !== 'object') return d
  const pick = (v, arr, fb) => (arr.indexOf(v) >= 0 ? v : fb)
  const rings = Array.isArray(raw.rings) && raw.rings.length === 3
    ? raw.rings.map((r, i) => pick(r, VALID_RINGS, d.rings[i]))
    : d.rings
  return {
    configVersion: 3,
    configEpoch: Number.isFinite(raw.configEpoch) ? raw.configEpoch : 0,
    activeTheme: THEME_PACKS[raw.activeTheme] ? raw.activeTheme : d.activeTheme,
    viewMode: pick(raw.viewMode, VALID_MODES, raw.faceStyle === 'grow_ring' ? 'grow_ring' : d.viewMode),
    rings,
    sensitivity: SENSITIVITY_PRESETS[raw.sensitivity] ? raw.sensitivity : d.sensitivity,
    animMode: pick(raw.animMode, VALID_ANIM_MODES, d.animMode),
    showSparkles: raw.showSparkles !== false,
  }
}

export function loadPulseConfig(storage, cb) {
  const read = (key, done) => {
    if (!storage || typeof storage.get !== 'function') { done(null); return }
    try {
      storage.get({ key, default: '', success: (raw) => {
        let config = null
        try { config = typeof raw === 'string' ? JSON.parse(raw) : raw } catch (e) {}
        done(config && typeof config === 'object' ? config : null)
      }, fail: () => done(null) })
    } catch (e) { done(null) }
  }
  read(CONFIG_STORAGE_KEY, (current) => {
    if (current) cb(sanitizeConfig(current))
    else read(LEGACY_CONFIG_KEY, (old) => cb(sanitizeConfig(old)))
  })
}

export function savePulseConfig(storage, cfg, cb) {
  const clean = sanitizeConfig(cfg)
  if (!storage || typeof storage.set !== 'function') { if (cb) cb(false); return clean }
  try {
    storage.set({
      key: CONFIG_STORAGE_KEY,
      value: JSON.stringify(clean),
      success: () => { if (cb) cb(true, clean) },
      fail: () => { if (cb) cb(false) },
    })
  } catch (e) { if (cb) cb(false) }
  return clean
}
