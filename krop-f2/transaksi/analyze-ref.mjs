import { readPng } from './png.mjs'
const file = process.argv[2] || 'krop-f2/transaksi/ref/F3.png'
const im = readPng(file)
const hex = (o) => '#' + [im.data[o], im.data[o + 1], im.data[o + 2]].map(v => v.toString(16).padStart(2, '0')).join('')
const P = (x, y) => hex((y * im.width + x) * 4)
function bbox(x0, y0, x1, y1, bg, tol = 0) {
  let minx = 1e9, miny = 1e9, maxx = -1, maxy = -1
  const bgc = [1, 3, 5].map(i => parseInt(bg.slice(i, i + 2), 16))
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const o = (y * im.width + x) * 4
    const d = Math.abs(im.data[o] - bgc[0]) + Math.abs(im.data[o + 1] - bgc[1]) + Math.abs(im.data[o + 2] - bgc[2])
    if (d > tol) { if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y }
  }
  return `x${minx}-${maxx} y${miny}-${maxy} w${maxx - minx + 1} h${maxy - miny + 1}`
}
// find horizontal extents of the left column (dark pixels) per row in a region
function rows(x0, y0, x1, y1, tol = 60, bg = '#ffffff') {
  const bgc = [1, 3, 5].map(i => parseInt(bg.slice(i, i + 2), 16))
  let out = []
  for (let y = y0; y < y1; y++) {
    let a = null, b = null
    for (let x = x0; x < x1; x++) {
      const o = (y * im.width + x) * 4
      const d = Math.abs(im.data[o] - bgc[0]) + Math.abs(im.data[o + 1] - bgc[1]) + Math.abs(im.data[o + 2] - bgc[2])
      if (d > tol) { if (a === null) a = x; b = x }
    }
    out.push(y + ':' + (a === null ? '-' : a + '-' + b))
  }
  return out.join(' ')
}
const regions = {
  // F3 cart
  'pelanggan-label': [906, 44, 1100, 62],
  'walkin': [906, 62, 1100, 92],
  'barber-sub': [906, 92, 1100, 112],
  'pilih-btn': [1150, 55, 1260, 100, '#ffffff'],
  'item1-name': [906, 144, 1010, 165],
  'item1-sub': [906, 166, 1060, 182],
  'item1-stepper': [1050, 145, 1130, 185, '#ffffff'],
  'item1-price': [1135, 148, 1250, 172],
  'item2-name': [906, 190, 1050, 210],
  'item2-sub': [906, 210, 1060, 240],
  'item2-stepper': [1050, 190, 1130, 230, '#ffffff'],
  'item2-price': [1135, 194, 1250, 218],
  'diskon-header': [906, 280, 1000, 300],
  'reset': [1150, 280, 1250, 300],
  'diskon-label': [906, 308, 1000, 330],
  'diskon-0': [1150, 308, 1250, 330],
  'toggle-pct': [920, 333, 1000, 368, '#ffffff'],
  'input-disc': [1000, 333, 1240, 368],
  'promo-box': [915, 372, 1250, 600, '#ffffff', 2],
}
for (const [k, r] of Object.entries(regions)) { const [x0, y0, x1, y1, bg, tol] = r; console.log(k.padEnd(16), bbox(x0, y0, x1, y1, bg || '#ffffff', tol || 110)) }
console.log('--- rows ---')
console.log('diskon header rows', rows(906, 280, 1000, 302, 110))
console.log('walkin rows', rows(906, 55, 1000, 95, 110))
console.log('barber sub rows', rows(906, 92, 1110, 112, 110))
console.log('item1 name rows', rows(906, 142, 1010, 168, 110))
console.log('item1 sub rows', rows(906, 164, 1060, 185, 110))
console.log('item1 price rows', rows(1140, 145, 1250, 172, 110))
console.log('promo header rows', rows(915, 385, 1250, 410, 110))
