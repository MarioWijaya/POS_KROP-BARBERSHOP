import { chromium } from 'playwright'

const session = { access_token:'x', refresh_token:'x', expires_in:3600, expires_at: Math.floor(Date.now()/1000)+3600, token_type:'bearer', user:{ id:'u1', email:'mario@krop.test', user_metadata:{ nama:'Mario Wijaya' }, aud:'authenticated', role:'authenticated' } }

const ROWS = {
  outlet: [{ id:'o1', nama:'KROP Barbershop Tabanan', jumlah_kursi:3, aktif:true }],
  layanan: [
    { id:'l1', nama:'Potong Dewasa', harga_dasar:50000, durasi_menit:30, kategori:'Layanan', aktif:true },
    { id:'l2', nama:'Basic Cut', harga_dasar:25000, durasi_menit:20, kategori:'Layanan', aktif:true },
    { id:'l3', nama:'Kids Cut', harga_dasar:20000, durasi_menit:20, kategori:'Layanan', aktif:true },
    { id:'l4', nama:'Potong + Keramas', harga_dasar:65000, durasi_menit:45, kategori:'Layanan', aktif:true },
    { id:'l5', nama:'Cukur Jenggot', harga_dasar:25000, durasi_menit:20, kategori:'Layanan', aktif:true },
  ],
  produk: [{ id:'p1', nama:'Pomade Waterbased', harga_jual:85000, aktif:true, harga_modal:50000, batas_stok_minimum:2, dibuat_pada:'2026-01-01' }],
  stok_outlet: [{ produk_id:'p1', outlet_id:'o1', jumlah:2 }],
  barber: [{ id:'b1', nama:'Mario Jawa Kristen', aktif:true }, { id:'b2', nama:'Joko', aktif:true }],
  promo: [], promo_layanan: [], pelanggan: [], transaksi: [],
}

const browser = await chromium.launch({ headless:true, channel:'chrome' })
try {
  const p = await browser.newPage({ viewport:{ width:1440, height:1000 }, deviceScaleFactor:1 })
  p.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0,300)))
  await p.route('**/*supabase.co/**', async route => {
    const u = new URL(route.request().url())
    if (u.pathname.includes('/rpc/')) {
      const name = u.pathname.split('/rpc/')[1]
      const map = { fn_peran_saya:'pemilik', fn_outlet_saya:'o1', fn_is_pemilik:true, fn_harga_layanan:50000 }
      return route.fulfill({ json: map[name] ?? null })
    }
    const table = u.pathname.split('/rest/v1/')[1]
    if (table === 'setelan') return route.fulfill({ json: { id:1, batas_diskon_kasir: 50000 } })
    return route.fulfill({ json: ROWS[table] ?? [] })
  })
  await p.addInitScript(s => { localStorage.setItem('sb-nmnmasyefgyqjyefjcda-auth-token', JSON.stringify(s)) }, session)
  await p.goto('http://localhost:5173/transaksi/baru', { waitUntil:'networkidle' })
  await p.waitForTimeout(1500)
  console.log('url', p.url())
  console.log('text', (await p.locator('body').innerText()).slice(0,400).replace(/\n+/g,' | '))
  await p.screenshot({ path:'/tmp/kasir.png' })
} finally { await browser.close() }
