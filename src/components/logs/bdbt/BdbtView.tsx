import { useState, type ReactNode } from 'react'
import { useBdbt } from '../../../hooks/useBdbt'
import { EntryActionButton } from '../../entry/EntryActionButton'
import { formatDisplay, nextDay, prevDay, toDateString } from '../../../utils/dateUtils'
import {
  BIG3_MAX, DEFAULT_CATEGORIES, TIME_UNIT, addMinutes, canAddBig3, formatDuration,
  groupByCategory, overlappingIds, snapToUnit, sortBoxes, totalMinutes,
} from '../../../utils/bdbtUtils'

const DURATIONS = [5, 10, 15, 20, 25, 30, 45, 60, 90, 120]

// 지금 이후 가장 가까운 5분 단위 시각 (오늘이 아니면 09:00)
function defaultStart(isToday: boolean): string {
  if (!isToday) return '09:00'
  const now = new Date()
  return addMinutes(snapToUnit(`${now.getHours()}:${now.getMinutes()}`), TIME_UNIT)
}

export function BdbtView() {
  const today = toDateString(new Date())
  const [date, setDate] = useState(today)
  const isToday = date === today
  const { day, addDump, removeDump, toggleBig3, toggleDone, addBox, removeBox } = useBdbt(date)

  const [dumpText, setDumpText] = useState('')
  const [category, setCategory] = useState('')
  const [boxStart, setBoxStart] = useState(() => defaultStart(true))
  const [boxMinutes, setBoxMinutes] = useState(25)
  const [boxText, setBoxText] = useState('')

  const groups = groupByCategory(day.dump)
  const big3 = day.dump.filter(d => d.big3)
  const boxes = sortBoxes(day.boxes)
  const overlaps = overlappingIds(day.boxes)
  const categories = [...new Set([...DEFAULT_CATEGORIES, ...day.dump.map(d => d.category).filter(Boolean)])]

  const submitDump = () => {
    if (!dumpText.trim()) return
    addDump(dumpText, category)
    setDumpText('')
  }

  const submitBox = () => {
    if (!boxText.trim() || !boxStart) return
    addBox(boxStart, boxMinutes, boxText)
    setBoxText('')
    setBoxStart(addMinutes(snapToUnit(boxStart), boxMinutes)) // 다음 블록은 이어서 시작
  }

  const go = (d: string) => {
    setDate(d)
    setBoxStart(defaultStart(d === today))
  }

  return (
    <div className="flex flex-col h-full">
      {/* 날짜 */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-surface-2">
        <button onClick={() => go(prevDay(date))} className="text-zinc-500 hover:text-white text-lg px-2">‹</button>
        <div className="flex items-center gap-2">
          <span className={`text-sm font-mono ${isToday ? 'text-accent-blue' : 'text-zinc-300'}`}>
            {formatDisplay(date)}{isToday && ' · 오늘'}
          </span>
          {!isToday && (
            <button
              onClick={() => go(today)}
              className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-2 text-zinc-400 hover:text-white"
            >
              오늘
            </button>
          )}
        </div>
        <button onClick={() => go(nextDay(date))} className="text-zinc-500 hover:text-white text-lg px-2">›</button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* 1. Brain dump */}
        <Section step="1" title="Brain dump" hint="머릿속에 떠오르는 걸 전부 꺼내놓기">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                list="bdbt-categories"
                className="w-24 shrink-0 bg-surface-2 rounded px-2 py-1.5 text-xs text-zinc-300 placeholder-zinc-600 outline-none"
                placeholder="카테고리"
                value={category}
                onChange={e => setCategory(e.target.value)}
              />
              <datalist id="bdbt-categories">
                {categories.map(c => <option key={c} value={c} />)}
              </datalist>
              <input
                className="flex-1 min-w-0 bg-surface-2 rounded px-2 py-1.5 text-sm text-white placeholder-zinc-600 outline-none"
                placeholder="떠오르는 생각…"
                value={dumpText}
                onChange={e => setDumpText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) submitDump() }}
              />
              <EntryActionButton color="blue" title="추가" onClick={submitDump}>+</EntryActionButton>
            </div>

            {groups.length === 0 && <p className="text-xs text-zinc-700 pl-1">아직 비어있어요</p>}
            {groups.map(g => (
              <div key={g.category || '__etc'}>
                <p className="text-[11px] font-mono text-zinc-500 px-1 pt-1">{g.category || '기타'}</p>
                <div className="space-y-1 mt-1">
                  {g.items.map(item => (
                    <div key={item.id} className="flex items-center gap-2 px-2 py-1.5 rounded bg-surface-2/40">
                      <button
                        onClick={() => toggleBig3(item.id)}
                        disabled={!item.big3 && !canAddBig3(day.dump)}
                        title={item.big3 ? 'Big 3에서 빼기' : 'Big 3로 지정'}
                        className={`shrink-0 text-base leading-none transition-colors disabled:opacity-20 ${
                          item.big3 ? 'text-accent-amber' : 'text-zinc-600 hover:text-accent-amber'
                        }`}
                      >
                        {item.big3 ? '★' : '☆'}
                      </button>
                      <span className="flex-1 min-w-0 text-sm text-zinc-200 break-words">{item.text}</span>
                      <EntryActionButton color="red" title="삭제" ariaLabel="delete" onClick={() => removeDump(item.id)}>
                        ✕
                      </EntryActionButton>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* 2. Big 3 */}
        <Section step="2" title="Big 3" hint={`오늘 꼭 해낼 ${BIG3_MAX}가지 — 덤프에서 ☆로 고르기`}>
          <div className="space-y-1">
            {Array.from({ length: BIG3_MAX }, (_, i) => {
              const item = big3[i]
              return (
                <div key={i} className="flex items-center gap-2 px-2 py-2 rounded bg-surface-2/40">
                  <span className="shrink-0 w-5 text-center text-xs font-mono text-accent-amber">{i + 1}</span>
                  {item ? (
                    <>
                      <button
                        onClick={() => toggleDone(item.id)}
                        title={item.done ? '미완료로' : '완료'}
                        className={`shrink-0 w-4 h-4 rounded border flex items-center justify-center text-[10px] ${
                          item.done ? 'bg-accent-green border-accent-green text-white' : 'border-zinc-600 text-transparent'
                        }`}
                      >
                        ✓
                      </button>
                      <span className={`flex-1 min-w-0 text-sm break-words ${item.done ? 'line-through text-zinc-500' : 'text-white'}`}>
                        {item.text}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-zinc-700">비어있음</span>
                  )}
                </div>
              )
            })}
          </div>
        </Section>

        {/* 3. Time boxing */}
        <Section
          step="3"
          title="Time boxing"
          hint={`${TIME_UNIT}분 단위로 시간 배정${boxes.length ? ` · 총 ${formatDuration(totalMinutes(boxes))}` : ''}`}
        >
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="time"
                step={TIME_UNIT * 60}
                className="bg-surface-2 rounded px-2 py-1.5 text-xs font-mono text-zinc-300 outline-none"
                value={boxStart}
                onChange={e => setBoxStart(e.target.value)}
              />
              <select
                className="bg-surface-2 rounded px-2 py-1.5 text-xs font-mono text-zinc-300 outline-none"
                value={boxMinutes}
                onChange={e => setBoxMinutes(Number(e.target.value))}
              >
                {DURATIONS.map(m => <option key={m} value={m}>{formatDuration(m)}</option>)}
              </select>
              <input
                className="flex-1 min-w-[8rem] bg-surface-2 rounded px-2 py-1.5 text-sm text-white placeholder-zinc-600 outline-none"
                placeholder="무엇을 할지…"
                value={boxText}
                onChange={e => setBoxText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) submitBox() }}
              />
              <EntryActionButton color="blue" title="시간 블록 추가" onClick={submitBox}>+</EntryActionButton>
            </div>

            {/* Big 3를 탭하면 바로 채워짐 */}
            {big3.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {big3.map(b => (
                  <button
                    key={b.id}
                    onClick={() => setBoxText(b.text)}
                    className="text-[11px] px-2 py-0.5 rounded-full bg-accent-amber/15 text-accent-amber hover:bg-accent-amber/25 truncate max-w-full"
                  >
                    ★ {b.text}
                  </button>
                ))}
              </div>
            )}

            {boxes.length === 0 && <p className="text-xs text-zinc-700 pl-1">시간 블록이 없어요</p>}
            <div className="space-y-1">
              {boxes.map(b => (
                <div
                  key={b.id}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded border-l-2 ${
                    overlaps.has(b.id) ? 'border-l-red-500 bg-red-950/20' : 'border-l-accent-blue bg-surface-2/40'
                  }`}
                >
                  <span className="shrink-0 text-xs font-mono text-zinc-400">
                    {b.start}–{addMinutes(b.start, b.minutes)}
                  </span>
                  <span className="flex-1 min-w-0 text-sm text-zinc-200 break-words">{b.text}</span>
                  <span className="shrink-0 text-[10px] font-mono text-zinc-600">{formatDuration(b.minutes)}</span>
                  <EntryActionButton color="red" title="삭제" ariaLabel="delete" onClick={() => removeBox(b.id)}>
                    ✕
                  </EntryActionButton>
                </div>
              ))}
            </div>
            {overlaps.size > 0 && <p className="text-[11px] text-red-400 pl-1">겹치는 시간 블록이 있어요</p>}
          </div>
        </Section>
      </div>
    </div>
  )
}

function Section({ step, title, hint, children }: { step: string; title: string; hint: string; children: ReactNode }) {
  return (
    <section className="rounded-xl bg-surface-1 border border-surface-2 p-3">
      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-xs font-mono text-accent-blue">{step}</span>
        <h2 className="text-sm font-medium text-white">{title}</h2>
        <span className="text-[11px] text-zinc-600 truncate">{hint}</span>
      </div>
      {children}
    </section>
  )
}
