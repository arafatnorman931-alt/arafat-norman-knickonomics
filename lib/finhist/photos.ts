// Historical photographs with an open license, served by Wikimedia Commons. Licenses read December 28, 2026.
export type Photo = { file: string; alt: string; when: string; by: string; license: string; licenseUrl: string | null; focus?: string }
const by = (v: string) => `https://creativecommons.org/licenses/${v}/`
export const PHOTOS = {
  jordan: { file: 'Michael Jordan holds up his Chicago Bulls jersey on September 12, 1984.jpg', alt: 'Michael Jordan holding up his Chicago Bulls jersey', when: 'September 12, 1984', by: 'United Press International', license: 'Public domain', licenseUrl: null, focus: '50% 25%' },
  bird: { file: 'Larry Bird Lipofsky (high quality).jpg', alt: 'Larry Bird playing for the Boston Celtics', when: '1985', by: 'Steve Lipofsky, basketballphoto.com', license: 'CC BY-SA 3.0', licenseUrl: by('by-sa/3.0'), focus: '50% 20%' },
  stern: { file: 'David Stern 2010.jpg', alt: 'NBA commissioner David Stern', when: 'October 6, 2010', by: 'Nicolas Richoffer', license: 'CC BY-SA 4.0', licenseUrl: by('by-sa/4.0'), focus: '50% 30%' },
  buss: { file: 'Jerry Buss playing the WSOP.jpg', alt: 'Lakers owner Jerry Buss at a poker table', when: 'June 26, 2009', by: 'flipchip, LasVegasVegas.com', license: 'CC BY-SA 3.0', licenseUrl: by('by-sa/3.0'), focus: '50% 25%' },
  durant: { file: 'Kevin Durant Warriors Parade.jpg', alt: 'Kevin Durant at the Golden State Warriors championship parade', when: 'June 15, 2017', by: 'Marlon E', license: 'CC BY-SA 2.0', licenseUrl: by('by-sa/2.0'), focus: '50% 30%' },
  cuban: { file: 'Mark Cuban 2008.jpg', alt: 'Mavericks owner Mark Cuban', when: 'December 21, 2008', by: 'Keith Allison', license: 'CC BY-SA 2.0', licenseUrl: by('by-sa/2.0'), focus: '50% 25%' },
  lacob: { file: 'Joe Lacob in 2011.jpg', alt: 'Warriors owner Joe Lacob', when: 'December 25, 2011', by: 'Nicholas La', license: 'CC BY 2.0', licenseUrl: by('by/2.0'), focus: '50% 25%' },
  ballmer: { file: 'Steve Ballmer 2014.jpg', alt: 'Clippers owner Steve Ballmer', when: 'May 30, 2014', by: 'Eric Garcetti', license: 'CC BY 2.0', licenseUrl: by('by/2.0'), focus: '50% 25%' },
} satisfies Record<string, Photo>
export type PhotoId = keyof typeof PHOTOS
export const photoUrl = (p: Photo, width: number) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.file.replaceAll(' ', '_'))}?width=${width}`
export const photoPage = (p: Photo) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.file.replaceAll(' ', '_'))}`
