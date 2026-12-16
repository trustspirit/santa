// Renders favicon/app icons and the link-preview image from SVG sources.
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';

const icon = readFileSync(new URL('../public/favicon.svg', import.meta.url));
const out = p => new URL(`../public/${p}`, import.meta.url).pathname;
for (const [name, size] of [['favicon-32.png', 32], ['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
  await sharp(icon, { density: 600 }).resize(size, size).png().toFile(out(name));
}

const star = readFileSync(new URL('../assets/star.svg', import.meta.url), 'utf8');
const starInner = star.slice(star.indexOf('>') + 1, star.lastIndexOf('</svg>')).replaceAll('currentColor', '#fff');
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#FAFBFC"/>
  <rect x="760" y="0" width="440" height="630" fill="#D50032"/>
  <g fill="none" stroke="#fff" stroke-linecap="square" transform="translate(830 165) scale(3)">${starInner}</g>
  <text x="80" y="200" font-family="Apple SD Gothic Neo, Noto Sans KR, sans-serif" font-size="40" font-weight="700" fill="#D50032">세상을 비추라 기부 자판기</text>
  <text x="80" y="300" font-family="Apple SD Gothic Neo, Noto Sans KR, sans-serif" font-size="88" font-weight="800" fill="#1F1A17">산타 봉사 신청</text>
  <text x="80" y="380" font-family="Apple SD Gothic Neo, Noto Sans KR, sans-serif" font-size="36" font-weight="500" fill="#5B6478">12월 17일 – 27일 · 매일 10시 – 22시</text>
  <text x="80" y="520" font-family="Helvetica, Arial, sans-serif" font-size="30" font-weight="600" fill="#5B6478">Santa volunteer sign-up</text>
</svg>`;
writeFileSync(out('og-image.png'), await sharp(Buffer.from(og)).png().toBuffer());
console.log('icons written');
