import { teamTheme } from '@/lib/teams'
// Shared look of the all-time lists, races and trade pages. No data here, so browser code can use it.
export const PANEL = 'overflow-hidden rounded-md border border-white/[0.12] bg-[#07090d] [font-family:var(--font-condensed),var(--font-condensed-ext),var(--font-geist-sans),sans-serif]'
export const glow = (team: string) => ({ backgroundImage: `radial-gradient(120% 80% at 50% 30%, ${teamTheme(team || 'NBA').primary}66 0%, transparent 75%), linear-gradient(180deg, #171b22 0%, #07090d 78%)` })
export const FADE = '[mask-image:linear-gradient(180deg,transparent,#000_5%,#000_62%,transparent_94%)]'
