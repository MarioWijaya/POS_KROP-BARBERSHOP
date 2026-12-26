import { readPng } from './png.mjs'
const im = readPng(process.argv[2])
const P = (x, y) => { const o = (y * im.width + x) * 4; return [im.data[o], im.data[o + 1], im.data[o + 2]] }
const R = (x, y) => P(x, y).join(',')
// print transitions along a line; args: row|col start end
const [mode, fixed, a, b] = process.argv.slice(3)
let last = null, out = []
for (let i = +a; i <= +b; i++) {
  const c = mode === 'row' ? R(i, +fixed) : R(+fixed, i)
  if (c !== last) { out.push(`${i}:${c}`); last = c }
}
console.log(out.join(' '))
