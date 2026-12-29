export interface NavTab {
  to: string
  label: string
  icon: string
}

export const NAV_TABS: NavTab[] = [
  { to: '/future',   label: 'Future',   icon: '◎' },
  { to: '/bdbt',     label: 'BDBT',     icon: '◇' },
  { to: '/daily',    label: 'Daily',    icon: '◦' },
  { to: '/collections', label: 'Lists', icon: '▤' },
  { to: '/settings', label: 'Settings', icon: '⊙' },
]
