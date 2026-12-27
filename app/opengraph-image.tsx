import { ImageResponse } from 'next/og'

export const alt = 'ABO — A Basketball Omnia. Everything Basketball. Beyond the Numbers.'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** The picture shown when any page is shared. Same colours as the site icon. */
export default function Image() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 90, background: 'linear-gradient(135deg, #0f172a 0%, #0b3a66 100%)', color: '#fff' }}>
      <div style={{ fontSize: 190, fontWeight: 800, letterSpacing: -6, lineHeight: 1 }}>ABO</div>
      <div style={{ width: 170, height: 10, margin: '26px 0 34px', background: '#f58426' }} />
      <div style={{ fontSize: 68, fontWeight: 700 }}>A Basketball Omnia</div>
      <div style={{ fontSize: 36, marginTop: 16, color: '#cbd5e1' }}>Everything Basketball. Beyond the Numbers.</div>
    </div>,
    size,
  )
}
