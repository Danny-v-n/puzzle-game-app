import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const svg = fs.readFileSync('public/octo.svg');
const root = 'android/app/src/main/res';
const densities = [
  ['mipmap-mdpi', 48],
  ['mipmap-hdpi', 72],
  ['mipmap-xhdpi', 96],
  ['mipmap-xxhdpi', 144],
  ['mipmap-xxxhdpi', 192],
];

async function render(size, output, inset = 0) {
  const inner = size - inset * 2;
  const mascot = await sharp(svg).resize(inner, inner, { fit: 'contain' }).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: '#244637' } })
    .composite([{ input: mascot, left: inset, top: inset }])
    .png()
    .toFile(output);
}

for (const [folder, size] of densities) {
  const dir = path.join(root, folder);
  fs.mkdirSync(dir, { recursive: true });
  await render(size, path.join(dir, 'ic_launcher.png'), Math.round(size * 0.12));
  await render(size, path.join(dir, 'ic_launcher_round.png'), Math.round(size * 0.12));
}

const anydpi = path.join(root, 'mipmap-anydpi-v26');
fs.mkdirSync(anydpi, { recursive: true });
fs.writeFileSync(path.join(anydpi, 'ic_launcher.xml'), `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher" />
</adaptive-icon>
`);
fs.writeFileSync(path.join(anydpi, 'ic_launcher_round.xml'), `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher" />
</adaptive-icon>
`);
const values = path.join(root, 'values');
fs.mkdirSync(values, { recursive: true });
fs.writeFileSync(path.join(values, 'ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources><color name="ic_launcher_background">#244637</color></resources>
`);
console.log('Generated Octo launcher icons for all Android densities.');
