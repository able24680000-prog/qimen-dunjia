export async function fromLunarDateAsync(lunarYear, lunarMonth, lunarDay, hour, minute = 0, isLeapMonth = false) {
  const { Lunar } = await import('lunar-javascript')
  const lunar = Lunar.fromYmd(lunarYear, lunarMonth, lunarDay, isLeapMonth ? 1 : 0)
  const solar = lunar.getSolar()
  return new Date(solar.getYear(), solar.getMonth() - 1, solar.getDay(), hour || 0, minute || 0, 0)
}

export function safeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}
