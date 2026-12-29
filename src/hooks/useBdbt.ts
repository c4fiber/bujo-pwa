import { useEffect, useRef, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { nanoid } from 'nanoid'
import { firestore } from '../lib/firebase'
import { setDoc } from '../lib/syncedFirestore'
import { useAuthStore } from '../store/authStore'
import type { BdbtDay, BdbtDumpItem } from '../types/journal'
import { toggleBig3 as toggleBig3Pure, snapToUnit } from '../utils/bdbtUtils'

const empty = (date: string): BdbtDay => ({ date, dump: [], boxes: [] })

// 하루 한 장: journals/{journalId}/bdbt/{date}
export function useBdbt(date: string) {
  const { uid, journalId } = useAuthStore()
  const [day, setDay] = useState<BdbtDay>(() => empty(date))
  const latest = useRef(day)
  latest.current = day

  useEffect(() => {
    if (!uid) return
    setDay(empty(date))
    return onSnapshot(doc(firestore, `journals/${journalId}/bdbt/${date}`), snap => {
      const data = snap.data() as BdbtDay | undefined
      setDay(data ? { ...empty(date), ...data } : empty(date))
    })
  }, [uid, journalId, date])

  // 최신 상태를 기준으로 변경 후 문서 전체를 저장 (화면은 즉시 갱신)
  const save = (update: (d: BdbtDay) => BdbtDay) => {
    if (!uid) return
    const next = update(latest.current)
    setDay(next)
    latest.current = next
    setDoc(doc(firestore, `journals/${journalId}/bdbt/${date}`), next)
  }

  const setDump = (fn: (dump: BdbtDumpItem[]) => BdbtDumpItem[]) => save(d => ({ ...d, dump: fn(d.dump) }))

  return {
    day,
    addDump: (text: string, category: string) =>
      setDump(dump => [...dump, { id: nanoid(), text: text.trim(), category: category.trim(), big3: false }]),
    updateDump: (id: string, text: string) =>
      setDump(dump => dump.map(i => (i.id === id ? { ...i, text } : i))),
    removeDump: (id: string) => setDump(dump => dump.filter(i => i.id !== id)),
    toggleBig3: (id: string) => setDump(dump => toggleBig3Pure(dump, id)),
    toggleDone: (id: string) => setDump(dump => dump.map(i => (i.id === id ? { ...i, done: !i.done } : i))),
    addBox: (start: string, minutes: number, text: string) =>
      save(d => ({ ...d, boxes: [...d.boxes, { id: nanoid(), start: snapToUnit(start), minutes, text: text.trim() }] })),
    removeBox: (id: string) => save(d => ({ ...d, boxes: d.boxes.filter(b => b.id !== id) })),
  }
}
