// 15 Apple Watch curated color palettes (muted OLED-friendly tones).

export const PREFS_KEY = 'sm_prefs_v1'

export const THEMES = [
  {
    id: 'sand',
    name: '香槟沙金',
    primaryTop: '#ECD6B0',
    primaryBot: '#CBA878',
    primary: '#DFC092',
    secondary: '#B3A189',
    muted: '#827462',
    track: '#332B22',
    circleBg: '#1D1915',
    circleBorder: '#26211B',
    cardBg: '#1D1915',
    cardBorder: '#26211B',
    alert: '#E07A5F',
    aodPrimary: '#947F63',
    aodSecondary: '#6B5E4D',
    swatch: '#DFC092',
  },
  {
    id: 'bronze',
    name: '暗古铜',
    primaryTop: '#D2A778',
    primaryBot: '#B38557',
    primary: '#C49768',
    secondary: '#9E8366',
    muted: '#75614B',
    track: '#292118',
    circleBg: '#16120D',
    circleBorder: '#2E241A',
    cardBg: '#14100C',
    cardBorder: '#2D2218',
    alert: '#DC7559',
    aodPrimary: '#8C6B49',
    aodSecondary: '#664F38',
    swatch: '#C49768',
  },
  {
    id: 'starlight',
    name: '星光色',
    primaryTop: '#E0D9CC',
    primaryBot: '#C2BAA9',
    primary: '#D2CAB9',
    secondary: '#A6A095',
    muted: '#78736B',
    track: '#272521',
    circleBg: '#151412',
    circleBorder: '#2B2925',
    cardBg: '#131210',
    cardBorder: '#292723',
    alert: '#D97B5E',
    aodPrimary: '#928C80',
    aodSecondary: '#69655D',
    swatch: '#D2CAB9',
  },
  {
    id: 'white',
    name: '极简白',
    primaryTop: '#EAEAEA',
    primaryBot: '#C8C8C8',
    primary: '#DADADA',
    secondary: '#9E9E9E',
    muted: '#707070',
    track: '#262626',
    circleBg: '#141414',
    circleBorder: '#2B2B2B',
    cardBg: '#121212',
    cardBorder: '#282828',
    alert: '#E07A5F',
    aodPrimary: '#969696',
    aodSecondary: '#666666',
    swatch: '#DADADA',
  },
  {
    id: 'orange',
    name: '国际橙',
    primaryTop: '#FF773D',
    primaryBot: '#E0561E',
    primary: '#F2662B',
    secondary: '#C47654',
    muted: '#8A563F',
    track: '#2E1B12',
    circleBg: '#19100B',
    circleBorder: '#331E14',
    cardBg: '#160E0A',
    cardBorder: '#311D13',
    alert: '#FF5252',
    aodPrimary: '#A64A23',
    aodSecondary: '#733820',
    swatch: '#F2662B',
  },
  {
    id: 'amber',
    name: '琥珀黄',
    primaryTop: '#E8BE68',
    primaryBot: '#C99D44',
    primary: '#D9AE56',
    secondary: '#AD9258',
    muted: '#7D6A42',
    track: '#2B2314',
    circleBg: '#17130B',
    circleBorder: '#302716',
    cardBg: '#14110A',
    cardBorder: '#2E2515',
    alert: '#E0745A',
    aodPrimary: '#96773B',
    aodSecondary: '#69552D',
    swatch: '#D9AE56',
  },
  {
    id: 'red',
    name: '夜视红',
    primaryTop: '#E04848',
    primaryBot: '#B82E2E',
    primary: '#CC3B3B',
    secondary: '#A65454',
    muted: '#783E3E',
    track: '#2B1414',
    circleBg: '#180B0B',
    circleBorder: '#301616',
    cardBg: '#140909',
    cardBorder: '#2E1515',
    alert: '#FF7070',
    aodPrimary: '#942C2C',
    aodSecondary: '#692424',
    swatch: '#CC3B3B',
  },
  {
    id: 'olive',
    name: '橄榄绿',
    primaryTop: '#A8B687',
    primaryBot: '#859465',
    primary: '#97A676',
    secondary: '#86916E',
    muted: '#626B51',
    track: '#20241A',
    circleBg: '#12140E',
    circleBorder: '#25291E',
    cardBg: '#10120D',
    cardBorder: '#23281C',
    alert: '#D97B5E',
    aodPrimary: '#6B7553',
    aodSecondary: '#4E543F',
    swatch: '#97A676',
  },
  {
    id: 'sage',
    name: '鼠尾草绿',
    primaryTop: '#A9C2AE',
    primaryBot: '#849F8A',
    primary: '#97B19C',
    secondary: '#7F9483',
    muted: '#5D6E60',
    track: '#1D241E',
    circleBg: '#101411',
    circleBorder: '#222A24',
    cardBg: '#0E120F',
    cardBorder: '#202822',
    alert: '#D97B5E',
    aodPrimary: '#687D6C',
    aodSecondary: '#4B594E',
    swatch: '#97B19C',
  },
  {
    id: 'cypress',
    name: '松林绿',
    primaryTop: '#6EB08D',
    primaryBot: '#4E8C6B',
    primary: '#5E9E7C',
    secondary: '#5B876F',
    muted: '#446352',
    track: '#16241C',
    circleBg: '#0D1410',
    circleBorder: '#1B2B22',
    cardBg: '#0B120E',
    cardBorder: '#1A2921',
    alert: '#E07A5F',
    aodPrimary: '#447059',
    aodSecondary: '#345443',
    swatch: '#5E9E7C',
  },
  {
    id: 'navy',
    name: '午夜蓝',
    primaryTop: '#7BA3D6',
    primaryBot: '#5980B3',
    primary: '#6B92C4',
    secondary: '#6983A6',
    muted: '#4D617A',
    track: '#18212E',
    circleBg: '#0E131A',
    circleBorder: '#1D2838',
    cardBg: '#0C1117',
    cardBorder: '#1B2533',
    alert: '#E07A5F',
    aodPrimary: '#4B678A',
    aodSecondary: '#394D66',
    swatch: '#6B92C4',
  },
  {
    id: 'chambray',
    name: '丹宁蓝',
    primaryTop: '#97B5D4',
    primaryBot: '#7492B3',
    primary: '#86A4C4',
    secondary: '#788FA6',
    muted: '#57687A',
    track: '#1B2229',
    circleBg: '#0F1317',
    circleBorder: '#212933',
    cardBg: '#0E1115',
    cardBorder: '#1F2730',
    alert: '#E07A5F',
    aodPrimary: '#5D738A',
    aodSecondary: '#455466',
    swatch: '#86A4C4',
  },
  {
    id: 'burgundy',
    name: '酒红',
    primaryTop: '#D17180',
    primaryBot: '#AE505F',
    primary: '#BF606F',
    secondary: '#995E67',
    muted: '#70454C',
    track: '#29171A',
    circleBg: '#170D0F',
    circleBorder: '#2E1A1E',
    cardBg: '#140B0D',
    cardBorder: '#2B181C',
    alert: '#F28B66',
    aodPrimary: '#85434E',
    aodSecondary: '#61343C',
    swatch: '#BF606F',
  },
  {
    id: 'magenta',
    name: '洋红',
    primaryTop: '#E376A8',
    primaryBot: '#BF5486',
    primary: '#D16497',
    secondary: '#A66382',
    muted: '#78485E',
    track: '#2B1620',
    circleBg: '#170C11',
    circleBorder: '#301924',
    cardBg: '#140B0F',
    cardBorder: '#2E1822',
    alert: '#F28B66',
    aodPrimary: '#8F4668',
    aodSecondary: '#66354C',
    swatch: '#D16497',
  },
  {
    id: 'lavender',
    name: '薰衣草紫',
    primaryTop: '#B7A8E3',
    primaryBot: '#9282BF',
    primary: '#A495D1',
    secondary: '#867CA6',
    muted: '#615A78',
    track: '#201C2B',
    circleBg: '#121018',
    circleBorder: '#252133',
    cardBg: '#100E15',
    cardBorder: '#231F30',
    alert: '#E07A5F',
    aodPrimary: '#716691',
    aodSecondary: '#514A69',
    swatch: '#A495D1',
  },
]

export function getThemeById(id) {
  for (let i = 0; i < THEMES.length; i++) {
    if (THEMES[i].id === id) return THEMES[i]
  }
  return THEMES[0]
}

export function defaultPrefs() {
  return {
    themeId: 'sand',
    showSecondsTrack: true,
  }
}

export function loadWatchfacePrefs(storage, cb) {
  const fallback = defaultPrefs()
  if (!storage || typeof storage.get !== 'function') {
    if (cb) cb(fallback)
    return
  }
  try {
    storage.get({
      key: PREFS_KEY,
      default: '',
      success: (raw) => {
        if (!raw) {
          if (cb) cb(fallback)
          return
        }
        try {
          const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
          cb({
            themeId: parsed && parsed.themeId ? parsed.themeId : fallback.themeId,
            showSecondsTrack:
              parsed && typeof parsed.showSecondsTrack === 'boolean'
                ? parsed.showSecondsTrack
                : fallback.showSecondsTrack,
          })
        } catch (e) {
          cb(fallback)
        }
      },
      fail: () => {
        if (cb) cb(fallback)
      },
    })
  } catch (e) {
    if (cb) cb(fallback)
  }
}

export function saveWatchfacePrefs(storage, prefs, cb) {
  if (!storage || typeof storage.set !== 'function') {
    if (cb) cb(false)
    return
  }
  try {
    storage.set({
      key: PREFS_KEY,
      value: JSON.stringify(prefs),
      success: () => {
        if (cb) cb(true)
      },
      fail: () => {
        if (cb) cb(false)
      },
    })
  } catch (e) {
    if (cb) cb(false)
  }
}
