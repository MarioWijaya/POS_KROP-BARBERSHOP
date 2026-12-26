import { chromium } from 'playwright'
const session = { access_token:'x', refresh_token:'x', expires_in:3600, expires_at: Math.floor(Date.now()/1000)+3600, token_type:'bearer', user:{ id:'u1', email:'mario@krop.test', user_metadata:{ nama:'Mario Wijaya' }, aud:'authenticated', role:'authenticated' } }
const browser = await chromium.launch({ headless:true, channel:'chrome' })
try {
  const p = await browser.newPage({ viewport:{ width:1440, height:1000 } })
  p.on('request', r => { if (r.url().includes('supabase') || r.url().includes('rest') || r.url().includes('auth')) console.log('REQ', r.method(), r.url().slice(0,120)) })
  p.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0,300)))
  await p.route('**/auth/v1/**', route => route.fulfill({ json: {} }))
  await p.route('**/rest/v1/**', route => route.fulfill({ json: [] }))
  await p.addInitScript(s => { localStorage.setItem('sb-nmnmasyefgyqjyefjcda-auth-token', JSON.stringify(s)) }, session)
  await p.goto('http://localhost:5173/transaksi/baru', { waitUntil:'domcontentloaded' })
  await p.waitForTimeout(2500)
  console.log('url', p.url())
  console.log('keys', await p.evaluate(() => Object.keys(localStorage)))
} finally { await browser.close() }
