import { readPng, crop, writePng } from './png.mjs'
// fine crop zoom + grid overlay every N px (source px)
const [,, file, sx, sy, sw, sh, zoom, out, gridArg] = process.argv
const im = readPng(file)
const z = +zoom, g = +(gridArg || 10)
const c = crop(im, +sx, +sy, +sw, +sh, z)
for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
  if ((x % (g * z) === 0) || (y % (g * z) === 0)) {
    const o = (y * c.width + x) * 4
    c.data[o] = Math.round((c.data[o] + 255) / 2); c.data[o + 1] = Math.round(c.data[o + 1] / 2); c.data[o + 2] = Math.round(c.data[o + 2] / 2); c.data[o + 3] = 255
  }
}
writePng(out, c)
console.log(out, c.width, c.height, 'grid origin', sx, sy, 'step', g)
