// Apple Modular Studio (com.vivo.wf.watch712609200) unified configuration & presets.
export const CONFIG_STORAGE_KEY = 'ams_config_v1'
export const CONFIG_EVENT = 'ams.watchface.CONFIG_CHANGED'

export const PALETTES = {
  glass: {
    id: 'glass',
    name: 'iOS 27 液态玻璃',
    swatch: '#64D2FF',
    accent: '#64D2FF',
    secondary: '#D8ECFF',
    muted: '#94A8C4',
    digitDir: 'glass',
    tallDir: 'white',
    multiColor: true,
    bubbleTint: 'rgba(180, 224, 255, 0.14)',
  },
  white: {
    id: 'white',
    name: 'Ultra 国际橙',
    swatch: '#FF6B1A',
    accent: '#FF6B1A',
    secondary: '#C7C7CC',
    muted: '#8E8E93',
    digitDir: 'white',
    tallDir: 'white',
    multiColor: true,
    bubbleTint: 'rgba(255, 248, 242, 0.08)',
  },
  sand: {
    id: 'sand',
    name: '香槟沙金',
    swatch: '#DFC092',
    accent: '#DFC092',
    secondary: '#C4B197',
    muted: '#8A7B68',
    digitDir: 'sand',
    tallDir: 'white',
    multiColor: false,
    bubbleTint: 'rgba(236, 214, 176, 0.09)',
  },
  orange: {
    id: 'orange',
    name: '纯国际橙',
    swatch: '#FF7D3B',
    accent: '#FF6B1A',
    secondary: '#C97B57',
    muted: '#8C5840',
    digitDir: 'orange',
    tallDir: 'white',
    multiColor: false,
    bubbleTint: 'rgba(255, 118, 46, 0.09)',
  },
  red: {
    id: 'red',
    name: '夜视战术红',
    swatch: '#FF3B30',
    accent: '#FF3B30',
    secondary: '#B83028',
    muted: '#7D2420',
    digitDir: 'red',
    tallDir: 'red',
    multiColor: false,
    bubbleTint: 'rgba(255, 59, 48, 0.08)',
  },
  starlight: {
    id: 'starlight',
    name: '星光钛银',
    swatch: '#E2DDD2',
    accent: '#E2DDD2',
    secondary: '#ABA69C',
    muted: '#78746C',
    digitDir: 'starlight',
    tallDir: 'white',
    multiColor: false,
    bubbleTint: 'rgba(235, 230, 220, 0.09)',
  },
  volt: {
    id: 'volt',
    name: 'Nike 电光绿',
    swatch: '#CCFF00',
    accent: '#CCFF00',
    secondary: '#C4D19B',
    muted: '#7E8A5C',
    digitDir: 'volt',
    tallDir: 'white',
    multiColor: true,
    bubbleTint: 'rgba(204, 255, 0, 0.07)',
  },
}

const VALID_LAYOUTS = ['liquid_glass', 'modular_card', 'ultra_tall', 'flux', 'infograph', 'solar', 'wayfinder']
const VALID_BEZELS = ['v2a', 'v2b', 'seconds', 'compass', 'none']
const VALID_SURFACES = ['glass', 'solid']
const VALID_NIGHT = ['auto', 'on', 'off']
const VALID_RULERS = ['aqi', 'uv', 'heart', 'calories', 'steps', 'stand', 'battery']
const VALID_CARDS = [
  'diet', 'diet_net', 'hr_chart', 'activity_3', 'water', 'weather_5h', 'sun_arc',
  'calendar', 'todo', 'countdown', 'pomodoro', 'market', 'world_clock', 'live', 'quote', 'lunar',
]
const VALID_RINGS = [
  'weather', 'battery', 'heart', 'activity', 'aqi', 'calendar', 'moon', 'diet',
  'steps', 'calories', 'exercise', 'stand', 'uv',
]

export function defaultConfig() {
  return {
    configVersion: 1,
    presetId: 'ultra_orange',
    layout: 'modular_card',
    bezel: 'v2a',
    themeId: 'white',
    colorMode: 'multi',
    accent: '#FF6B1A',
    cardSurface: 'glass',
    nightMode: 'auto',
    leftRuler: 'aqi',
    rightRuler: 'uv',
    middleCards: ['diet', 'weather_5h', 'sun_arc', 'hr_chart', 'quote'],
    bottomSlot: 'rings_3',
    rings: ['weather', 'battery', 'heart'],
    customText: 'Less, but better.',
    customAuthor: '— Dieter Rams',
    countdown: { title: '距离春节假期', targetDate: '2027-02-06' },
    worldClocks: ['纽约', '伦敦', '东京'],
    waterGoalMl: 2000,
    caloriesGoal: 1800,
    stepsGoal: 8000,
  }
}

export const PRESETS = [
  {
    id: 'liquid_glass',
    name: 'iOS 27 液态玻璃',
    swatch: '#64D2FF',
    patch: {
      layout: 'liquid_glass', bezel: 'seconds', themeId: 'glass', colorMode: 'multi',
      accent: '#64D2FF', cardSurface: 'glass',
      middleCards: ['weather_5h', 'diet', 'sun_arc', 'hr_chart', 'quote'],
      rings: ['weather', 'battery', 'heart'],
    },
  },
  {
    id: 'ultra_orange',
    name: 'Ultra 国际橙扫秒',
    swatch: '#FF6B1A',
    patch: {
      layout: 'modular_card', bezel: 'seconds', themeId: 'white', colorMode: 'multi',
      accent: '#FF6B1A', cardSurface: 'glass', leftRuler: 'aqi', rightRuler: 'uv',
      middleCards: ['diet', 'weather_5h', 'sun_arc', 'hr_chart', 'quote'],
      rings: ['weather', 'battery', 'heart'],
    },
  },
  {
    id: 'ultra_tall',
    name: 'Ultra 巨字',
    swatch: '#FF8533',
    patch: {
      layout: 'ultra_tall', bezel: 'v2a', themeId: 'white', colorMode: 'multi',
      accent: '#FF6B1A', cardSurface: 'glass', leftRuler: 'aqi', rightRuler: 'uv',
      bottomSlot: 'diet', rings: ['weather', 'heart', 'battery'],
    },
  },
  {
    id: 'sand_glass',
    name: '香槟气泡',
    swatch: '#DFC092',
    patch: {
      layout: 'modular_card', bezel: 'seconds', themeId: 'sand', colorMode: 'mono',
      accent: '#DFC092', cardSurface: 'glass',
      middleCards: ['diet', 'quote', 'lunar', 'calendar'],
      rings: ['battery', 'calories', 'heart'],
    },
  },
  {
    id: 'night_red',
    name: '夜视战术红',
    swatch: '#FF3B30',
    patch: {
      layout: 'ultra_tall', bezel: 'v2a', themeId: 'red', colorMode: 'mono',
      accent: '#FF3B30', cardSurface: 'glass', leftRuler: 'aqi', rightRuler: 'uv',
      bottomSlot: 'diet', rings: ['weather', 'heart', 'battery'],
    },
  },
  {
    id: 'flux_orange',
    name: 'Flux 流光字',
    swatch: '#FF5E14',
    patch: {
      layout: 'flux', bezel: 'none', themeId: 'white', colorMode: 'multi',
      accent: '#FF6B1A', cardSurface: 'glass', bottomSlot: 'diet',
    },
  },
  {
    id: 'nike_volt',
    name: 'Nike 电光绿',
    swatch: '#CCFF00',
    patch: {
      layout: 'modular_card', bezel: 'seconds', themeId: 'volt', colorMode: 'multi',
      accent: '#CCFF00', cardSurface: 'glass',
      middleCards: ['activity_3', 'diet_net', 'hr_chart'],
      rings: ['activity', 'battery', 'heart'],
    },
  },
  {
    id: 'infograph',
    name: '图文大日期',
    swatch: '#5AC8FA',
    patch: {
      layout: 'infograph', bezel: 'none', themeId: 'white', colorMode: 'multi',
      accent: '#5AC8FA', cardSurface: 'glass',
      middleCards: ['sun_arc', 'weather_5h', 'diet'],
      rings: ['activity', 'aqi', 'battery'],
    },
  },
  {
    id: 'solar_dusk',
    name: 'Solar 暮色',
    swatch: '#A855F7',
    patch: {
      layout: 'solar', bezel: 'none', themeId: 'white', colorMode: 'multi',
      accent: '#FF9F0A', cardSurface: 'glass',
      middleCards: ['diet', 'sun_arc', 'lunar'],
      rings: ['weather', 'moon', 'diet'],
    },
  },
  {
    id: 'wayfinder',
    name: 'Wayfinder 罗盘',
    swatch: '#FFD60A',
    patch: {
      layout: 'wayfinder', bezel: 'compass', themeId: 'white', colorMode: 'multi',
      accent: '#FF6B1A', cardSurface: 'glass',
      middleCards: ['weather_5h', 'sun_arc', 'world_clock'],
      rings: ['weather', 'aqi', 'battery'],
    },
  },
]

export function getPresetById(id) {
  for (let i = 0; i < PRESETS.length; i++) {
    if (PRESETS[i].id === id) return PRESETS[i]
  }
  return PRESETS[0]
}

export function applyPresetToConfig(base, presetId) {
  const p = getPresetById(presetId)
  return sanitizeConfig(Object.assign({}, base, p.patch, { presetId: p.id }))
}

export function sanitizeConfig(raw) {
  const d = defaultConfig()
  if (!raw || typeof raw !== 'object') return d
  const pick = (val, arr, fb) => (arr.indexOf(val) >= 0 ? val : fb)

  const cards = Array.isArray(raw.middleCards)
    ? raw.middleCards.filter((c) => VALID_CARDS.indexOf(c) >= 0).slice(0, 6)
    : d.middleCards
  const rings = Array.isArray(raw.rings) && raw.rings.length === 3
    ? raw.rings.map((r, i) => pick(r, VALID_RINGS, d.rings[i]))
    : d.rings
  const accentStr = typeof raw.accent === 'string' && /^#[0-9A-Fa-f]{6}$/.test(raw.accent)
    ? raw.accent.toUpperCase()
    : d.accent

  const clocks = Array.isArray(raw.worldClocks) && raw.worldClocks.length === 3
    ? raw.worldClocks.map((s) => String(s).slice(0, 6))
    : d.worldClocks

  return {
    configVersion: 1,
    presetId: typeof raw.presetId === 'string' ? raw.presetId : d.presetId,
    layout: pick(raw.layout, VALID_LAYOUTS, d.layout),
    bezel: pick(raw.bezel, VALID_BEZELS, d.bezel),
    themeId: PALETTES[raw.themeId] ? raw.themeId : d.themeId,
    colorMode: raw.colorMode === 'mono' ? 'mono' : 'multi',
    accent: accentStr,
    cardSurface: pick(raw.cardSurface, VALID_SURFACES, d.cardSurface),
    nightMode: pick(raw.nightMode, VALID_NIGHT, d.nightMode),
    leftRuler: pick(raw.leftRuler, VALID_RULERS, d.leftRuler),
    rightRuler: pick(raw.rightRuler, VALID_RULERS, d.rightRuler),
    middleCards: cards.length ? cards : d.middleCards,
    bottomSlot: typeof raw.bottomSlot === 'string' ? raw.bottomSlot : d.bottomSlot,
    rings,
    customText: raw.customText ? String(raw.customText).slice(0, 48) : d.customText,
    customAuthor: raw.customAuthor ? String(raw.customAuthor).slice(0, 32) : d.customAuthor,
    countdown: {
      title: raw.countdown && raw.countdown.title ? String(raw.countdown.title).slice(0, 16) : d.countdown.title,
      targetDate: raw.countdown && raw.countdown.targetDate ? String(raw.countdown.targetDate).slice(0, 10) : d.countdown.targetDate,
    },
    worldClocks: clocks,
    waterGoalMl: Math.max(500, Math.min(6000, Number(raw.waterGoalMl) || d.waterGoalMl)),
    caloriesGoal: Math.max(100, Math.min(3000, Number(raw.caloriesGoal) || d.caloriesGoal)),
    stepsGoal: Math.max(1000, Math.min(50000, Number(raw.stepsGoal) || d.stepsGoal)),
  }
}

export function loadStudioConfig(storage, cb) {
  const fb = defaultConfig()
  if (!storage || typeof storage.get !== 'function') {
    if (cb) cb(fb)
    return
  }
  try {
    storage.get({
      key: CONFIG_STORAGE_KEY,
      default: '',
      success: (raw) => {
        if (!raw) { if (cb) cb(fb); return }
        try {
          const obj = typeof raw === 'string' ? JSON.parse(raw) : raw
          if (cb) cb(sanitizeConfig(obj))
        } catch (e) { if (cb) cb(fb) }
      },
      fail: () => { if (cb) cb(fb) },
    })
  } catch (e) { if (cb) cb(fb) }
}

export function saveStudioConfig(storage, cfg, cb) {
  const clean = sanitizeConfig(cfg)
  if (!storage || typeof storage.set !== 'function') {
    if (cb) cb(false)
    return clean
  }
  try {
    storage.set({
      key: CONFIG_STORAGE_KEY,
      value: JSON.stringify(clean),
      success: () => { if (cb) cb(true) },
      fail: () => { if (cb) cb(false) },
    })
  } catch (e) { if (cb) cb(false) }
  return clean
}
