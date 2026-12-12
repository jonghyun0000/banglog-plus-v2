// Storage, quantity calculations and regional price rules always use metric units.
export function displayLength(value: number, unit: 'cm' | 'm', imperial: boolean) {
  return imperial ? Number((value / (unit === 'cm' ? 2.54 : 0.3048)).toFixed(3)) : value
}
export function metricLength(value: number, unit: 'cm' | 'm', imperial: boolean) {
  return imperial ? Number((value * (unit === 'cm' ? 2.54 : 0.3048)).toFixed(8)) : value
}
export function lengthUnit(unit: 'cm' | 'm', imperial: boolean) {
  return imperial ? (unit === 'cm' ? 'in' : 'ft') : unit
}
export function areaString(area: number, lang: string, imperial: boolean) {
  const format = (n: number, digits: number) => n.toLocaleString(lang, { maximumFractionDigits: digits })
  const metric = format(area, 4) + ' m²'
  return imperial ? format(area / 0.3048 ** 2, 2) + ' ft² (' + metric + ')' : metric
}
