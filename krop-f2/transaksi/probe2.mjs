// usage: node probe2.mjs file "name x0 y0 x1 y1 bgHex tol" ...
import { readPng } from './png.mjs'
const im = readPng(process.argv[2])
const P = (x, y) => [im.data[(y * im.width + x) * 4], im.data[(y * im.width + x) * 4 + 1], im.data[(y * im.width + x) * 4 + 2]]
for (const line of process.argv.slice(3)) {
  const [name, x0, y0, x1, y1, bg = '#ffffff', tol = '60'] = line.trim().split(/\s+/)
  const b = [1, 3, 5].map(i => parseInt(bg.slice(i, i + 2), 16))
  const T = +tol
  let a = 1e9, c = 1e9, d = -1, e = -1
  for (let y = +y0; y < +y1; y++) for (let x = +x0; x < +x1; x++) {
    const p = P(x, y)
    if (Math.abs(p[0] - b[0]) + Math.abs(p[1] - b[1]) + Math.abs(p[2] - b[2]) > T) { a = Math.min(a, x); c = Math.min(c, y); d = Math.max(d, x); e = Math.max(e, y) }
  }
  console.log(name.padEnd(16), `x${a}..${d} y${c}..${e} w${d - a + 1} h${e - c + 1}`)
}
