// BlueOS HealthManager IDs used when older firmware omits the DATA_TYPES table.
export function healthType(health, metric) {
  const types = health && health.DATA_TYPES
  const value = types && types[metric === 'heart' ? 'HEART_RATE' : 'STRESS']
  return value == null ? (metric === 'heart' ? 0 : 9) : value
}

function matchesDataType(rawType, metric, expectedType) {
  if (rawType == null) return true
  const s = String(rawType).toUpperCase()
  if (s === String(expectedType).toUpperCase()) return true
  if (metric === 'heart') return s === 'HEART_RATE' || s === 'HEART' || s === 'HR'
  return s === 'STRESS' || s === 'PRESSURE'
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
    if (!matchesDataType(raw.dataType, metric, type)) return null
    const ts = Number(raw.timestamp || raw.timeStamp || raw.last_timestamp || raw.time || raw.endTime || raw.startTime) || inheritedTs
    const keys = metric === 'heart'
      ? ['heartRate', 'hr', 'bpm', 'lastValue', 'value', 'val']
      : ['last_stress', 'stress', 'pressure', 'score', 'value', 'val']
    const nested = keys.concat(['data', 'samples', 'list', 'records'])
    for (let i = 0; i < nested.length; i++) {
      const sample = extractHealthSample(raw[nested[i]], metric, type, ts)
      if (sample) return sample
    }
    return null
  }
  const value = typeof raw === 'number' || typeof raw === 'string' ? Number(raw) : NaN
  const valid = metric === 'heart' ? value >= 30 && value <= 240 : value >= 1 && value <= 99
  if (!valid) return null
  const normalizedTs = inheritedTs > 0 && inheritedTs < 1e12 ? inheritedTs * 1000 : inheritedTs
  return { value: Math.round(value), ts: normalizedTs }
}

// OrbitD / vivo official watchface native health bridge: requireModule('health_dial_module')
// statusId: 1 = heart (HEALTH_EVENT_CURRENT_HEART -> getHeartRate: { hr, timestamp })
// statusId: 2 = stress (HEALTH_EVENT_CURRENT_STRESS -> getSingleStressData: { last_stress, last_timestamp })
export const DIAL_HEALTH_SPECS = {
  heart: { api: 'getHeartRate', statusId: 1, eventName: 'HEALTH_EVENT_CURRENT_HEART' },
  stress: { api: 'getSingleStressData', statusId: 2, eventName: 'HEALTH_EVENT_CURRENT_STRESS' },
}

export function loadHealthDialModule() {
  try {
    if (typeof requireModule === 'function') return requireModule('health_dial_module')
  } catch (e) {}
  try {
    if (typeof globalThis !== 'undefined' && typeof globalThis.requireModule === 'function') {
      return globalThis.requireModule('health_dial_module')
    }
  } catch (e) {}
  return null
}

export function readHealthDialMetric(dial, metric) {
  const spec = DIAL_HEALTH_SPECS[metric]
  if (!dial || !spec || typeof dial[spec.api] !== 'function') return null
  try {
    const raw = dial[spec.api]()
    return extractHealthSample(raw, metric, metric === 'heart' ? 0 : 9)
  } catch (e) {
    return null
  }
}
