import fs from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {createInterface} from 'node:readline/promises'
const path=f=>fileURLToPath(new URL(f,import.meta.url))
const url=new URL(process.argv[2]||'http://localhost:5173/dashboard')
if(!['localhost','127.0.0.1'].includes(url.hostname))throw Error('Gunakan server lokal')
const launchOpts={headless:!!process.env.HEADLESS}
if(process.platform==='darwin')launchOpts.channel='chrome'
const browser=await chromium.launch(launchOpts)
try{
 const p=await browser.newPage({viewport:{width:1280,height:1024},deviceScaleFactor:1})
 await p.goto(url.href)
 if(!process.env.HEADLESS){
 const rl=createInterface({input:process.stdin,output:process.stdout})
 await rl.question('Masuk dengan akun uji bila perlu. Tunggu dashboard siap, lalu tekan Enter. ')
 rl.close()
 }
 await p.waitForSelector('[data-ui="revenue"]',{timeout:15000})
 await p.evaluate(async()=>{window.scrollTo(0,0);await document.fonts.ready})
 await p.waitForTimeout(600)
 const report=await p.evaluate(await fs.readFile(path('audit.js'),'utf8'))
 await fs.mkdir(path('local-results'),{recursive:true})
 await fs.writeFile(path('local-results/report.json'),JSON.stringify(report,null,2))
 console.table(report.checks.filter(c=>!c.pass));console.table(report.ancestors)
 await p.screenshot({path:path('local-results/actual.png')})
 const src='data:image/png;base64,'+await fs.readFile(path('target.png'),'base64')
 await p.evaluate(async src=>{
 const img=new Image();img.src=src;await img.decode()
 img.style.cssText='position:fixed;inset:0;width:1280px;height:1024px;max-width:none;opacity:.5;pointer-events:none;z-index:2147483647'
 document.body.append(img)
 },src)
 await p.screenshot({path:path('local-results/overlay.png')})
 console.log(report.pass?'Ukuran lulus. Periksa overlay.':'Ukuran belum sesuai. Baca report.json.')
 if(!report.pass)process.exitCode=1
}finally{await browser.close()}