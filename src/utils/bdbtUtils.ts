import type { BdbtBox, BdbtDumpItem } from '../types/journal'

export const BIG3_MAX = 3
export const TIME_UNIT = 5
export const DEFAULT_CATEGORIES = ['회사일', '자기개발', '일정']

// 'HH:mm' + 분 → 'HH:mm' (자정 넘어가면 24시 기준으로 순환)
export function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(':').map(Number)
  const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

// 입력 시각을 5분 단위로 내림 정렬
export function snapToUnit(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number)
  return `${String(h).padStart(2, '0')}:${String(m - (m % TIME_UNIT)).padStart(2, '0')}`
}

export function canAddBig3(dump: BdbtDumpItem[]): boolean {
  return dump.filter(d => d.big3).length < BIG3_MAX
}

export function toggleBig3(dump: BdbtDumpItem[], id: string): BdbtDumpItem[] {
  const target = dump.find(d => d.id === id)
  if (!target) return dump
  if (!target.big3 && !canAddBig3(dump)) return dump
  return dump.map(d => (d.id === id ? { ...d, big3: !d.big3 } : d))
}

// 카테고리별 묶음 — 기본 카테고리 순서 우선, 나머지는 입력 순, 미지정('')은 맨 뒤 '기타'
export function groupByCategory(dump: BdbtDumpItem[]): { category: string; items: BdbtDumpItem[] }[] {
  const order: string[] = []
  for (const c of DEFAULT_CATEGORIES) if (dump.some(d => d.category === c)) order.push(c)
  for (const d of dump) if (d.category && !order.includes(d.category)) order.push(d.category)
  const groups = order.map(category => ({ category, items: dump.filter(d => d.category === category) }))
  const etc = dump.filter(d => !d.category)
  if (etc.length) groups.push({ category: '', items: etc })
  return groups
}

export function sortBoxes(boxes: BdbtBox[]): BdbtBox[] {
  return [...boxes].sort((a, b) => a.start.localeCompare(b.start))
}

// 앞 블록의 종료 시각보다 일찍 시작하면 겹침
export function overlappingIds(boxes: BdbtBox[]): Set<string> {
  const sorted = sortBoxes(boxes)
  const ids = new Set<string>()
  for (let i = 1; i < sorted.length; i++) {
    const prevEnd = addMinutes(sorted[i - 1].start, sorted[i - 1].minutes)
    if (sorted[i].start < prevEnd) { ids.add(sorted[i].id); ids.add(sorted[i - 1].id) }
  }
  return ids
}

export const totalMinutes = (boxes: BdbtBox[]) => boxes.reduce((s, b) => s + b.minutes, 0)

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? (m ? `${h}시간 ${m}분` : `${h}시간`) : `${m}분`
}
