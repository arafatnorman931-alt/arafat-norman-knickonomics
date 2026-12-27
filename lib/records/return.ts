'use client'
// Remembers which announcement a visitor opened a list from, so going back lands on the same card at the same height.
export type Left = { url: string; key: string; top: number; label: string; tab?: string; y: number }
const KEY = 'abo-left'
let left: Left | null = null, back = 0
const here = () => location.pathname + location.search
export function remember(l: Omit<Left, 'url' | 'y'>) { left = { ...l, url: here(), y: scrollY }; back = 0; try { sessionStorage.setItem(KEY, JSON.stringify(left)) } catch { /* private window: this visit only */ } }
export function leftFrom(): Left | null { if (!left) try { left = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') } catch { left = null } return left }
/** The visitor is on the way back: the browser's back button, or the button on the list. */
export const goingBack = () => { back = Date.now() }
export const isBack = () => Date.now() - back < 4000 || (performance.now() < 4000 && (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'back_forward')
/** The remembered place, only on the page it belongs to and only when coming back to it. */
export const returning = (): Left | null => { const l = leftFrom(); return l && l.url === here() && isBack() ? l : null }
export function forget() { left = null; back = 0; try { sessionStorage.removeItem(KEY) } catch { /* nothing was stored */ } }
