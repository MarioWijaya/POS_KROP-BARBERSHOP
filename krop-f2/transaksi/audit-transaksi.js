(() => {
  const frame = '__FRAME__'
  const targets = {
    F3: {
      sidebar: [0, 0, 248, 1024],
      outlet: [16, 72, 215, 60],
      activeMenu: [16, 206, 215, 34],
      barber: [598, 25, 278, 34],
      categories: [272, 80, 515, 34],
      item1: [272, 134, 193, 164],
      item6: [683, 310, 193, 164],
      cart: [900, 24, 356, 864],
      discount: [1005, 337, 230, 28],
      promos: [921, 377, 314, 222],
      methods: [921, 765, 314, 34],
      pay: [921, 815, 314, 52],
    },
    F17: {
      payment: [160, 264, 960, 496],
      split: [566, 289, 129, 26],
      cash: [185, 407, 249, 76],
      qris: [446, 407, 249, 76],
      received: [185, 503, 293, 80],
      keypad: [490, 503, 206, 232],
      confirm: [744, 683, 351, 52],
    },
    F27: {
      receipt: [160, 284, 960, 456],
      cashPaid: [216, 509, 218, 82],
      change: [446, 509, 218, 82],
      share: [185, 615, 511, 42],
      done: [185, 665, 249, 50],
      newSale: [446, 665, 249, 50],
    },
  }
  if (!targets[frame]) throw Error('Pilih F3, F17 atau F27')
  const rows = [
    {
      name: 'viewport',
      actual: [innerWidth, innerHeight],
      pass:
        innerWidth === 1280 &&
        innerHeight === 1024 &&
        scrollY === 0 &&
        document.documentElement.scrollWidth <= innerWidth,
    },
  ]
  for (const [name, [x, y, w, h]] of Object.entries(targets[frame])) {
    const nodes = [...document.querySelectorAll('[data-ui="' + name + '"]')].filter(
      (n) =>
        n.getClientRects().length &&
        getComputedStyle(n).visibility !== 'hidden',
    )
    if (nodes.length !== 1) {
      rows.push({ name, visible: nodes.length, pass: false })
      continue
    }
    const r = nodes[0].getBoundingClientRect()
    const delta = [r.left - x, r.top - y, r.right - x - w, r.bottom - y - h]
    rows.push({
      name,
      actual: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
      delta: delta.map((v) => Math.round(v * 10) / 10),
      pass: delta.every((v) => Math.abs(v) <= 2),
    })
  }
  return rows
})()