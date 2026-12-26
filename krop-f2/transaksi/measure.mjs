import { readPng } from './png.mjs'
const im = readPng(process.argv[2] || 'krop-f2/transaksi/ref/F3.png')
const hex = (o) => '#' + [im.data[o], im.data[o+1], im.data[o+2]].map(v => v.toString(16).padStart(2, '0')).join('')
const P = (x, y) => hex((y * im.width + x) * 4)
const rowRuns = (y, x0 = 0, x1 = im.width, minRun = 1) => {
  const runs = []; let last = P(x0, y), start = x0
  for (let x = x0 + 1; x < x1; x++) { const c = P(x, y); if (c !== last) { if (x - start >= minRun) runs.push([start, x - 1, last]); start = x; last = c } }
  runs.push([start, x1 - 1, last]); return runs
}
const colRuns = (x, y0 = 0, y1 = im.height, minRun = 1) => {
  const runs = []; let last = P(x, y0), start = y0
  for (let y = y0 + 1; y < y1; y++) { const c = P(x, y); if (c !== last) { if (y - start >= minRun) runs.push([start, y - 1, last]); start = y; last = c } }
  runs.push([start, y1 - 1, last]); return runs
}
const cmd = process.argv[3]
if (cmd === 'row') { console.log(rowRuns(+process.argv[4], +(process.argv[5] ?? 0), +(process.argv[6] ?? im.width), +(process.argv[7] ?? 1)).map(r => r.join(' ')).join('\n')) }
else if (cmd === 'col') { console.log(colRuns(+process.argv[4], +(process.argv[5] ?? 0), +(process.argv[6] ?? im.height), +(process.argv[7] ?? 1)).map(r => r.join(' ')).join('\n')) }
else if (cmd === 'px') { for (const a of process.argv.slice(4)) { const [x, y] = a.split(',').map(Number); console.log(a, P(x, y)) } }
else if (cmd === 'bbox') {
  // bounding box of non-bg pixels within region for a given bg
  const [x0, y0, x1, y1] = process.argv.slice(4, 8).map(Number)
  const bg = process.argv[8] || '#ffffff'
  let minx = 1e9, miny = 1e9, maxx = -1, maxy = -1
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (P(x, y) !== bg) { if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y }
  console.log({ minx, miny, maxx, maxy, w: maxx - minx + 1, h: maxy - miny + 1 })
}
