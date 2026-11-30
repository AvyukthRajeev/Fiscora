import sharp from 'sharp'
import { writeFileSync, mkdirSync } from 'fs'
import { join } from 'path'

// ---------------------------------------------------------------------------
// Fiscora App Icon Generator
// Creates crisp, high-res PWA & Apple Touch icons with the new modified "F"
// ---------------------------------------------------------------------------

const ICONS_DIR = join(process.cwd(), 'public', 'icons')
mkdirSync(ICONS_DIR, { recursive: true })

/**
 * Standard app icon SVG (512x512)
 * Features the signature liquid glass plate, glow, and the new modified "F" monogram
 */
function createIconSvg({ maskable = false } = {}) {
  // Maskable icons require padding so that Android circle/squircle masks don't cut off the letter
  const scale = maskable ? 0.72 : 0.84
  const offset = (512 * (1 - scale)) / 2

  return `
<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Background Gradient -->
    <linearGradient id="bg-grad" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#141E28"/>
      <stop offset="40%" stop-color="#0E151D"/>
      <stop offset="100%" stop-color="#070B0F"/>
    </linearGradient>

    <!-- Chrome Outer Ring -->
    <linearGradient id="ring-grad" x1="60" y1="20" x2="450" y2="500" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#34D399" stop-opacity="0.8"/>
      <stop offset="45%" stop-color="#10B981" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#059669" stop-opacity="0.15"/>
    </linearGradient>

    <!-- Primary Spine & Top Fin Gradient -->
    <linearGradient id="f-grad-primary" x1="120" y1="90" x2="380" y2="440" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6EE7B7"/>
      <stop offset="35%" stop-color="#34D399"/>
      <stop offset="85%" stop-color="#10B981"/>
      <stop offset="100%" stop-color="#059669"/>
    </linearGradient>

    <!-- Secondary Velocity Bar Gradient -->
    <linearGradient id="f-grad-secondary" x1="200" y1="220" x2="390" y2="320" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.98"/>
      <stop offset="35%" stop-color="#A7F3D0"/>
      <stop offset="70%" stop-color="#34D399"/>
      <stop offset="100%" stop-color="#10B981"/>
    </linearGradient>

    <!-- Sparkle Diamond Gradient -->
    <linearGradient id="f-spark" x1="390" y1="60" x2="450" y2="140" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="60%" stop-color="#A7F3D0"/>
      <stop offset="100%" stop-color="#34D399"/>
    </linearGradient>

    <!-- Radial Emerald Ambient Halo -->
    <radialGradient id="halo" cx="256" cy="256" r="220" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#10B981" stop-opacity="0.32"/>
      <stop offset="60%" stop-color="#10B981" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
    </radialGradient>

    <!-- Ambient Shadow Filter -->
    <filter id="monogram-glow" x="40" y="20" width="440" height="460" filterUnits="userSpaceOnUse">
      <feDropShadow dx="0" dy="12" stdDeviation="16" flood-color="#10B981" flood-opacity="0.45"/>
    </filter>
  </defs>

  <!-- Base Plate (full bleed for maskable, rounded squircle for standard) -->
  ${
    maskable
      ? `<rect width="512" height="512" fill="url(#bg-grad)"/>`
      : `<rect width="512" height="512" rx="128" fill="url(#bg-grad)"/>
         <rect x="4" y="4" width="504" height="504" rx="124" stroke="url(#ring-grad)" stroke-width="6"/>
         <rect x="12" y="12" width="488" height="488" rx="116" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>`
  }

  <!-- Ambient glowing core -->
  <circle cx="256" cy="256" r="200" fill="url(#halo)"/>

  <!-- Centered New Modified "F" Monogram -->
  <g transform="translate(${offset}, ${offset}) scale(${scale})">
    <g filter="url(#monogram-glow)">
      <!-- 1. Vertical primary spine with chamfered geometry -->
      <!-- Original path: M7.5 7.5 C7.5 6.4 8.4 5.5 9.5 5.5 H12 C13.1 5.5 14 6.4 14 7.5 V24.5 C14 25.6 13.1 26.5 12 26.5 H9.5 C8.4 26.5 7.5 25.6 7.5 24.5 Z scaled to 512 -->
      <path
        d="M120 120 C120 102.4 134.4 88 152 88 H192 C209.6 88 224 102.4 224 120 V392 C224 409.6 209.6 424 192 424 H152 C134.4 424 120 409.6 120 392 V120 Z"
        fill="url(#f-grad-primary)"
      />

      <!-- 2. Top aerodynamic growth fin -->
      <!-- Original path: M12.5 5.5 H22 C23.2 5.5 24.3 6.2 24.8 7.3 L26.3 10.3 C26.7 11.2 26.1 12.2 25.1 12.2 H12.5 V5.5 Z -->
      <path
        d="M200 88 H352 C371.2 88 388.8 99.2 396.8 116.8 L420.8 164.8 C427.2 179.2 417.6 195.2 401.6 195.2 H200 V88 Z"
        fill="url(#f-grad-primary)"
      />

      <!-- 3. Middle velocity shard -->
      <!-- Original path: M12.5 14 H20.5 C21.7 14 22.8 14.8 23.2 16 L23.8 17.8 C24.2 18.9 23.4 20 22.2 20 H12.5 V14 Z -->
      <path
        d="M200 224 H328 C347.2 224 364.8 236.8 371.2 256 L380.8 284.8 C387.2 302.4 374.4 320 355.2 320 H200 V224 Z"
        fill="url(#f-grad-secondary)"
      />

      <!-- 4. Luminous 4-point growth spark / diamond beacon -->
      <!-- Scaled spark at top right -->
      <path
        d="M416 64 L426.8 100.8 L464 112 L426.8 123.2 L416 160 L405.2 123.2 L368 112 L405.2 100.8 Z"
        fill="url(#f-spark)"
      />
      <!-- Spark core bright star -->
      <circle cx="416" cy="112" r="6" fill="#FFFFFF"/>
    </g>
  </g>
</svg>
`
}

async function run() {
  console.log('Generating Fiscora App Icons...')

  const standardSvg = Buffer.from(createIconSvg({ maskable: false }))
  const maskableSvg = Buffer.from(createIconSvg({ maskable: true }))

  // 1. icon-192.png (PWA standard)
  await sharp(standardSvg)
    .resize(192, 192)
    .png({ quality: 100, compressionLevel: 9 })
    .toFile(join(ICONS_DIR, 'icon-192.png'))
  console.log('✓ public/icons/icon-192.png (192x192)')

  // 2. icon-512.png (PWA splash & home screen)
  await sharp(standardSvg)
    .resize(512, 512)
    .png({ quality: 100, compressionLevel: 9 })
    .toFile(join(ICONS_DIR, 'icon-512.png'))
  console.log('✓ public/icons/icon-512.png (512x512)')

  // 3. maskable-512.png (Android adaptive icons)
  await sharp(maskableSvg)
    .resize(512, 512)
    .png({ quality: 100, compressionLevel: 9 })
    .toFile(join(ICONS_DIR, 'maskable-512.png'))
  console.log('✓ public/icons/maskable-512.png (512x512 maskable)')

  // 4. apple-touch-icon.png (iOS Safari Bookmark / Add to Home Screen)
  const appleTouchPath = join(process.cwd(), 'public', 'apple-touch-icon.png')
  await sharp(standardSvg)
    .resize(180, 180)
    .png({ quality: 100, compressionLevel: 9 })
    .toFile(appleTouchPath)
  console.log('✓ public/apple-touch-icon.png (180x180)')

  // Also write to public/icons/apple-touch-icon.png as fallback
  await sharp(standardSvg)
    .resize(180, 180)
    .png({ quality: 100, compressionLevel: 9 })
    .toFile(join(ICONS_DIR, 'apple-touch-icon.png'))

  // 5. Update fiscora-mark.svg in public root with the clean vector
  writeFileSync(join(process.cwd(), 'public', 'fiscora-mark.svg'), createIconSvg({ maskable: false }))
  console.log('✓ public/fiscora-mark.svg')

  console.log('All icons generated successfully with the new modified "F" logo!')
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
