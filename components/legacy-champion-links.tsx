'use client'

import { useEffect } from 'react'

// Old root hash links were bookmarks to the championship dashboard.
const championSections = new Set(['#roster', '#compare-players', '#inflation-tools', '#staff-earnings', '#season-select', '#player-chart-h', '#timeline-h', '#method-h', '#staff-heading'])

export function LegacyChampionLinks() {
  useEffect(() => {
    const hash = window.location.hash
    if (championSections.has(hash)) window.location.replace('/champions' + window.location.search + hash)
    if (hash === '#about-project' || hash === '#about-heading') window.location.replace('/about')
  }, [])
  return null
}
