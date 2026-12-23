// Home attendance as published. Tickets counted, not ticket revenue: teams do not publish that.
import type { Source } from '@/lib/data-labels'
export const ATTENDANCE_NOW_SOURCE: Source = { label: 'NBA attendance report (Elias)', url: 'https://cdn.nba.com/static/json/staticData/EliasGameStats/00/attend.txt' }
export const ATTENDANCE_FULL_SOURCE: Source = { label: 'ESPN 2024–25 attendance', url: 'https://www.espn.com/nba/attendance/_/year/2025/sort/homeTotal' }
export const ATTENDANCE_THROUGH = 'December 21, 2026'
/** [2026–27 home games, total, average so far, 2024–25 home total, 2024–25 average] */
export const ATTENDANCE: Record<string, [number, number, number, number, number]> = {
  ATL: [13, 208159, 16012, 657613, 16440], BOS: [13, 249028, 19156, 785396, 19156], BKN: [14, 240607, 17186, 713304, 17397], CHA: [17, 311786, 18340, 703935, 17169], CHI: [15, 290987, 19399, 825659, 20138],
  CLE: [17, 330344, 19432, 796712, 19432], DAL: [15, 288628, 19242, 803174, 20079], DEN: [11, 215654, 19605, 811211, 19785], DET: [14, 270693, 19335, 781929, 19071], GSW: [12, 216768, 18064, 740624, 18064],
  HOU: [16, 288880, 18055, 716853, 17484], IND: [13, 221326, 17025, 685434, 16717], LAC: [13, 223487, 17191, 679220, 16566], LAL: [13, 245508, 18885, 767626, 18722], MEM: [16, 246779, 15424, 683067, 16660],
  MIA: [16, 316152, 19760, 808337, 19715], MIL: [16, 222469, 13904, 732014, 17428], MIN: [17, 305749, 17985, 772249, 18835], NOP: [18, 296210, 16456, 689400, 16814], NYK: [13, 257556, 19812, 811794, 19799],
  OKC: [12, 218436, 18203, 754832, 17972], ORL: [11, 205976, 18725, 762121, 18588], PHI: [16, 337556, 21097, 813621, 19844], PHX: [15, 256065, 17071, 699911, 17071], POR: [13, 254369, 19567, 719369, 17545],
  SAC: [15, 216299, 14420, 679565, 16989], SAS: [16, 295994, 18500, 731474, 17840], TOR: [15, 287776, 19185, 768573, 18745], UTA: [15, 268005, 17867, 745175, 18175], WAS: [13, 226042, 17388, 663691, 16187],
}
