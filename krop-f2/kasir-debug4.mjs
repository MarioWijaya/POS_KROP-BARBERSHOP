import { chromium } from 'playwright'
const session = { access_token:'x', refresh_token:'x', expires_in:3600, expires_at: Math.floor(Date.now()/1000)+3600, token_type:'bearer', user:{ id:'u1', email:'mario@krop.test', user_metadata:{ nama:'Mario Wijaya' }, aud:'authenticated', role:'authenticated' } }
const browser = await chromium.launch({ headless:true, channel:'chrome' })
try {
  const p = await browser.newPage({ viewport:{ width:1440, height:1000 } })
  p.on('request', r => { if (r.url().includes('supabase')) console.log('REQ', r.method(), r.url().slice(0,140)) })
  p.on('response', async r => { if (r.url().includes('supabase')) console.log('RES', r.status(), r.url().slice(0,100)) })
  await p.route('**/*supabase.co/**', async route => {
    const u = new URL(route.request().url())
    console.log('ROUTE', u.pathname)
    if (u.pathname.includes('/rpc/')) {
      const name = u.pathname.split('/rpc/')[1]
      const map = { fn_peran_saya:'pemilik', fn_outlet_saya:'o1', fn_is_pemilik:true, fn_harga_layanan:50000 }
      return route.fulfill({ json: map[name] ?? null })
    }
    return route.fulfill({ json: [] })
  })
  await p.addInitScript(s => { localStorage.setItem('sb-nmnmasyefgyqjyefjcda-auth-token', JSON.stringify(s)) }, session)
  await p.goto('http://localhost:5173/transaksi/baru', { waitUntil:'networkidle' })
  await p.waitForTimeout(2000)
  console.log('url', p.url())
  console.log('text', (await p.locator('body').innerText()).slice(0,400).replace(/\n+/g,' | '))
} finally { await browser.close() }
