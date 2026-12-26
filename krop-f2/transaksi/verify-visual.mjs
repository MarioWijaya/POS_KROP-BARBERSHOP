import { chromium } from 'playwright'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dir = path.dirname(fileURLToPath(import.meta.url))
const auditSource = await fs.readFile(path.join(__dir, 'audit-transaksi.js'), 'utf8')

const session = {
  access_token: 'x',
  refresh_token: 'x',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  token_type: 'bearer',
  user: {
    id: 'u1',
    email: 'mario@krop.test',
    user_metadata: { nama: 'Mario Wijaya' },
    aud: 'authenticated',
    role: 'authenticated',
  },
}

/** Fixture selaras F3: 6 kartu tab pertama, 2 barber, 3 promo, produk ke-6 bisa Pomade */
const ROWS = {
  outlet: [{ id: 'o1', nama: 'KROP Barbershop Tabanan', jumlah_kursi: 3, aktif: true }],
  layanan: [
    {
      id: 'l1',
      nama: 'Potong Dewasa',
      harga_dasar: 50000,
      durasi_menit: 30,
      kategori: 'Potong Rambut',
      aktif: true,
    },
    {
      id: 'l2',
      nama: 'Basic Cut',
      harga_dasar: 25000,
      durasi_menit: 20,
      kategori: 'Potong Rambut',
      aktif: true,
    },
    {
      id: 'l3',
      nama: 'Kids Cut',
      harga_dasar: 20000,
      durasi_menit: 20,
      kategori: 'Potong Rambut',
      aktif: true,
    },
    {
      id: 'l4',
      nama: 'Potong + Keramas',
      harga_dasar: 65000,
      durasi_menit: 45,
      kategori: 'Potong Rambut',
      aktif: true,
    },
    {
      id: 'l5',
      nama: 'Cukur Jenggot',
      harga_dasar: 25000,
      durasi_menit: 20,
      kategori: 'Potong Rambut',
      aktif: true,
    },
    {
      id: 'l6',
      nama: 'Premium Cut',
      harga_dasar: 75000,
      durasi_menit: 40,
      kategori: 'Potong Rambut',
      aktif: true,
    },
  ],
  produk: [
    {
      id: 'p1',
      nama: 'Pomade Waterbased',
      harga_jual: 85000,
      aktif: true,
      harga_modal: 50000,
      batas_stok_minimum: 2,
      dibuat_pada: '2026-01-01',
    },
  ],
  stok_outlet: [{ produk_id: 'p1', outlet_id: 'o1', jumlah: 12 }],
  barber: [
    { id: 'b1', nama: 'Andi Pratama', aktif: true },
    { id: 'b2', nama: 'Joko', aktif: true },
  ],
  pelanggan: [
    { id: 'c1', nama: 'Andi Pratama', telepon: '081234', dibuat_pada: '2026-01-01' },
  ],
  promo: [
    {
      id: 'pr1',
      nama: 'Promo GO1',
      kode: 'GO1',
      besaran: 10000,
      jenis_potongan: 'nominal',
      aktif: true,
      mulai: '2020-01-01',
      berakhir: null,
      cakupan: 'semua',
      jalur: 'preset',
      kuota: 100,
      terpakai: 0,
      outlet_id: null,
      dibuat_pada: '2026-01-01',
    },
    {
      id: 'pr2',
      nama: 'Member 5%',
      kode: null,
      besaran: 5,
      jenis_potongan: 'persen',
      aktif: true,
      mulai: '2020-01-01',
      berakhir: null,
      cakupan: 'semua',
      jalur: 'preset',
      kuota: null,
      terpakai: 0,
      outlet_id: null,
      dibuat_pada: '2026-01-01',
    },
    {
      id: 'pr3',
      nama: 'Weekend',
      kode: 'WKD',
      besaran: 15000,
      jenis_potongan: 'nominal',
      aktif: true,
      mulai: '2020-01-01',
      berakhir: null,
      cakupan: 'semua',
      jalur: 'preset',
      kuota: 50,
      terpakai: 10,
      outlet_id: null,
      dibuat_pada: '2026-01-01',
    },
  ],
  promo_layanan: [],
  transaksi: [],
  aturan_komisi: [],
}

const hargaMap = Object.fromEntries(
  ROWS.layanan.map((l) => [l.id, l.harga_dasar]),
)

function mockTransaksi() {
  return {
    id: 't1',
    kode: 'TRX-001',
    outlet_id: 'o1',
    total: 125000,
    subtotal: 135000,
    potongan_promo: 10000,
    diskon_manual: 0,
    metode: 'tunai',
    uang_diterima: 150000,
    kembalian: 25000,
    status: 'selesai',
    dibuat_pada: new Date().toISOString(),
  }
}

async function runAudit(page, frame) {
  const src = auditSource.replace("'__FRAME__'", JSON.stringify(frame))
  return page.evaluate(src)
}

async function setupRoute(page) {
  await page.route('**/*supabase.co/**', async (route) => {
    const u = new URL(route.request().url())
    if (u.pathname.includes('/rpc/')) {
      const name = u.pathname.split('/rpc/')[1]
      if (name === 'fn_harga_layanan') {
        let body = {}
        try {
          body = route.request().postDataJSON() ?? {}
        } catch {
          /* */
        }
        const h = hargaMap[body.p_layanan] ?? 50000
        return route.fulfill({ json: h })
      }
      const map = {
        fn_peran_saya: 'pemilik',
        fn_outlet_saya: 'o1',
        fn_is_pemilik: true,
        fn_simpan_transaksi: mockTransaksi(),
      }
      return route.fulfill({ json: map[name] ?? null })
    }
    const table = u.pathname.split('/rest/v1/')[1]?.split('?')[0]
    if (table === 'setelan') {
      return route.fulfill({ json: { id: 1, batas_diskon_kasir: 50000 } })
    }
    return route.fulfill({ json: ROWS[table] ?? [] })
  })
}

function printAudit(frame, rows) {
  console.log('\n=== AUDIT', frame, '===')
  let fail = 0
  for (const row of rows) {
    const mark = row.pass ? 'OK' : 'FAIL'
    if (!row.pass) fail++
    const extra = row.actual
      ? ` actual=${JSON.stringify(row.actual)} delta=${JSON.stringify(row.delta)}`
      : row.visible !== undefined
        ? ` visible=${row.visible}`
        : ''
    console.log(mark, row.name + extra)
  }
  return fail
}

const browser = await chromium.launch({ headless: true, channel: 'chrome' })
const resultsDir = path.join(__dir, 'results')
await fs.mkdir(resultsDir, { recursive: true })

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1024 },
    deviceScaleFactor: 1,
  })
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 400)))
  await setupRoute(page)
  await page.addInitScript((s) => {
    localStorage.setItem(
      'sb-nmnmasyefgyqjyefjcda-auth-token',
      JSON.stringify(s),
    )
  }, session)

  await page.goto('http://localhost:5173/transaksi/baru', {
    waitUntil: 'networkidle',
  })
  await page.waitForTimeout(1200)
  await page.evaluate(() => document.fonts.ready)

  // Kartu 1: Potong Dewasa
  await page.locator('[data-ui="item1"]').click()
  await page.waitForTimeout(300)
  // Produk tab
  await page.getByRole('tab', { name: 'Produk' }).click()
  await page.waitForTimeout(300)
  await page.getByRole('button', { name: /Pomade Waterbased/ }).click()
  await page.waitForTimeout(300)
  // Promo GO1
  await page.locator('.tx-promo-option').first().click()
  await page.waitForTimeout(300)
  // Kembali ke katalog layanan agar item1/item6 ter-audit (posisi F3)
  await page.getByRole('tab', { name: 'Potong Rambut' }).click()
  await page.waitForTimeout(300)

  const f3 = await runAudit(page, 'F3')
  const f3fail = printAudit('F3', f3)
  await page.screenshot({
    path: path.join(resultsDir, 'F3-actual.png'),
    animations: 'disabled',
  })

  await page.locator('[data-ui="pay"]').click()
  await page.waitForTimeout(600)
  await page.evaluate(() => document.fonts.ready)
  const f17 = await runAudit(page, 'F17')
  const f17fail = printAudit('F17', f17)
  await page.screenshot({
    path: path.join(resultsDir, 'F17-actual.png'),
    animations: 'disabled',
  })

  // Keypad 150000
  for (const d of ['1', '5', '0', '0', '0', '0']) {
    await page.locator('.tx-pay-key').filter({ hasText: new RegExp(`^${d}$`) }).first().click()
  }
  await page.waitForTimeout(200)
  await page.locator('[data-ui="confirm"]').click()
  await page.waitForTimeout(800)

  const f27 = await runAudit(page, 'F27')
  const f27fail = printAudit('F27', f27)
  await page.screenshot({
    path: path.join(resultsDir, 'F27-actual.png'),
    animations: 'disabled',
  })

  const totalFail = f3fail + f17fail + f27fail
  console.log('\nTOTAL FAILURES', totalFail)
  if (totalFail > 0) process.exitCode = 1
} finally {
  await browser.close()
}