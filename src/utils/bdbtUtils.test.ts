import { describe, it, expect } from 'vitest'
import {
  addMinutes, snapToUnit, toggleBig3, canAddBig3, groupByCategory, overlappingIds, formatDuration,
} from './bdbtUtils'
import type { BdbtDumpItem } from '../types/journal'

const item = (id: string, category = '', big3 = false): BdbtDumpItem => ({ id, text: id, category, big3 })

describe('시간 계산 (5분 단위)', () => {
  it('분을 더하고 자정을 넘기면 순환한다', () => {
    expect(addMinutes('09:00', 25)).toBe('09:25')
    expect(addMinutes('23:50', 15)).toBe('00:05')
  })
  it('5분 단위로 내림한다', () => {
    expect(snapToUnit('09:07')).toBe('09:05')
    expect(snapToUnit('09:10')).toBe('09:10')
  })
  it('기간을 사람이 읽는 형태로 표시한다', () => {
    expect(formatDuration(25)).toBe('25분')
    expect(formatDuration(60)).toBe('1시간')
    expect(formatDuration(95)).toBe('1시간 35분')
  })
})

describe('Big 3', () => {
  it('최대 3개까지만 지정된다', () => {
    let dump = [item('a'), item('b'), item('c'), item('d')]
    for (const id of ['a', 'b', 'c', 'd']) dump = toggleBig3(dump, id)
    expect(dump.filter(d => d.big3).map(d => d.id)).toEqual(['a', 'b', 'c'])
    expect(canAddBig3(dump)).toBe(false)
  })
  it('다시 누르면 해제되어 자리가 생긴다', () => {
    let dump = [item('a', '', true), item('b', '', true), item('c', '', true), item('d')]
    dump = toggleBig3(dump, 'a')
    dump = toggleBig3(dump, 'd')
    expect(dump.filter(d => d.big3).map(d => d.id)).toEqual(['b', 'c', 'd'])
  })
})

describe('Brain dump 카테고리 묶음', () => {
  it('기본 카테고리 순서 → 사용자 카테고리 → 기타 순으로 묶는다', () => {
    const groups = groupByCategory([item('x', '취미'), item('y'), item('z', '자기개발'), item('w', '회사일')])
    expect(groups.map(g => g.category)).toEqual(['회사일', '자기개발', '취미', ''])
  })
})

describe('Time boxing 겹침', () => {
  it('앞 블록이 끝나기 전에 시작하는 블록을 표시한다', () => {
    const ids = overlappingIds([
      { id: '1', start: '09:00', minutes: 30, text: '' },
      { id: '2', start: '09:20', minutes: 10, text: '' },
      { id: '3', start: '10:00', minutes: 5, text: '' },
    ])
    expect([...ids].sort()).toEqual(['1', '2'])
  })
})
