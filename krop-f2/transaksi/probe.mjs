import { readPng } from './png.mjs'
const im = readPng(process.argv[2])
const P = (x, y) => { const o = (y * im.width + x) * 4; return [im.data[o], im.data[o + 1], im.data[o + 2]] }
const lum = (x, y) => { const [r, g, b] = P(x, y); return 0.299 * r + 0.587 * g + 0.114 * b }
const modes = {
  dark: (x, y) => lum(x, y) < 120,
  light: (x, y) => lum(x, y) > 160,
  green: (x, y) => { const [r, g, b] = P(x, y); return g > r + 15 && g < 200 && r < 150 },
  nonwhite: (x, y) => lum(x, y) < 250,
  noncanvas: (x, y) => { const c = P(x, y); return !(c[0] >= 245 && c[1] >= 246) },
}
for (const line of process.argv[3].split(';')) {
  const [name, x0, y0, x1, y1, mode] = line.trim().split(/\s+/)
  if (!name) continue
  const fn = modes[mode || 'dark']
  let a = 1e9, b = 1e9, c = -1, d = -1
  for (let y = +y0; y < +y1; y++) for (let x = +x0; x < +x1; x++) if (fn(x, y)) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y) }
  console.log(name.padEnd(16), `x${a}..${c} y${b}..${d} w${c - a + 1} h${d - b + 1}`)
}
