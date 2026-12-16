export const qualityIds = [
  'clear',
  'blur',
  'lighting',
  'obstructed',
  'unrelated',
  'no_damage',
  'mismatch',
  'uncertain',
] as const
export const signIds = [
  'wallpaper_tear',
  'wallpaper_lift',
  'floor_scratch',
  'floor_dent',
  'tile_chip',
  'tile_crack',
  'silicone_gap',
  'silicone_crack',
  'moisture',
  'ceiling_water_mark',
  'water_drip',
  'drain_pool',
  'drain_backflow',
  'heater',
  'electrical_fixture',
  'fixture_damage',
  'window_damage',
  'pest_trace',
  'unknown',
] as const
export const reportedIds = [
  'none',
  'leak',
  'drain',
  'heating',
  'electric',
  'fixture',
  'window',
  'pest',
] as const
export const hazardIds = [
  'none',
  'damp',
  'dark_spots',
  'electrical',
  'gas_smoke',
  'unstable',
  'other',
] as const
export const areaIds = [
  '현관',
  '거실',
  '방',
  '침실',
  '주방',
  '싱크대',
  '욕실',
  '화장실',
  '베란다',
  '창가',
  '천장',
  '세탁실',
  '복도',
  '건물 전체',
  '미상',
] as const
export const patternIds = [
  '밤',
  '아침',
  '비가 올 때',
  '물을 쓸 때',
  '가동할 때',
  '반복',
  '갑자기',
  '미상',
] as const
export const emergencyIds = [
  'none',
  'gas_smoke',
  'electrical',
  'falling',
  'flood',
  'trapped',
  'intrusion',
] as const
export const topicIds = [
  'impact_noise',
  'machine_noise',
  'noise',
  'drain_odor',
  'odor',
  'door_lock',
  'door',
  'washer',
  'fridge',
  'screen',
  'window',
  'heating',
  'cooling',
  'leak',
  'moisture',
  'drain',
  'toilet',
  'supply',
  'electric',
  'pest',
  'wallpaper',
  'floor',
  'tile',
  'silicone',
  'internet',
  'fixture',
  'deposit',
  'other_home',
] as const

export type Emergency = (typeof emergencyIds)[number]
export type Topic = (typeof topicIds)[number]
export const intakeGapIds = ['room', 'model', 'frequency', 'extent', 'none'] as const
export type IntakeGap = (typeof intakeGapIds)[number]

export type Diagnosis = {
  dispatchGap?: IntakeGap
  /** Original bounded observations. emergency is the effective safety override. */
  sign?: (typeof signIds)[number]
  quality?: (typeof qualityIds)[number]
  reported?: (typeof reportedIds)[number]
  hazard?: (typeof hazardIds)[number]
  emergency?: Emergency
  kind:
    | 'wallpaper'
    | 'floor'
    | 'tile'
    | 'silicone'
    | 'moisture'
    | 'leak'
    | 'drain'
    | 'heating'
    | 'electric'
    | 'fixture'
    | 'window'
    | 'pest'
    | 'unknown'
  title: string
  urgent?: boolean
  observation: string
  reason: string
  condition: 'clear' | 'retake' | 'inspect'
  /** Main photograph, top-left origin. Every value is a percentage, not a pixel count. */
  box: [x: number, y: number, width: number, height: number] | null
  tone: string
  texture: string
  followUp: string
}

export type Advice = {
  dispatchGap?: IntakeGap
  topic?: Topic | 'unrelated' | 'out_of_scope'
  hazard?: Emergency
  emergency?: Emergency
  area?: (typeof areaIds)[number]
  pattern?: (typeof patternIds)[number]
  kind: Diagnosis['kind']
  title: string
  observation: string
  question: string
  steps: [string, string, string]
  trade: string
  urgent: boolean
}
