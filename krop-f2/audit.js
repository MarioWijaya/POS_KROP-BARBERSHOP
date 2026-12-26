(() => {
const specs = {
 sidebar:[0,0,248,1024], outlet:[16,72,215,60],
 search:[268,85,224,28], period:[500,82,211,34], create:[719,87,144,24],
 revenue:[268,128,323,128], commission:[603,128,322,128], cash:[937,128,323,128],
 trend:[268,268,574,315],ranking:[854,268,406,315],transactions:[268,595,992]
}
const checks=[], boxes={}
const check=(name,actual,expected,tolerance=0)=>checks.push({name,actual,expected,pass:typeof expected==='number'?Number.isFinite(actual)&&Math.abs(actual-expected)<=tolerance:actual===expected})
check('viewport',innerWidth+'x'+innerHeight,'1280x1024')
check('overflow',document.documentElement.scrollWidth<=innerWidth,true)
check('scroll',scrollY,0)
const find=k=>[...document.querySelectorAll('[data-ui="'+k+'"]')].filter(el=>el.getClientRects().length)
for(const [key,t] of Object.entries(specs)){
 const nodes=find(key)
 check(key+'.visible',nodes.length,1)
 if(nodes.length!==1)continue
 const el=nodes[0],r=boxes[key]=el.getBoundingClientRect()
 t.forEach((v,i)=>check(key+'.'+['x','y','w','h'][i],[r.x,r.y,r.width,r.height][i],v,2))
 if(key==='transactions'){
 check('table.columns',el.querySelectorAll('thead tr:last-child th').length,8)
 if(el.querySelectorAll('tbody tr').length===3)check('table.height',r.height,199,2)
 }
 if(key==='create'){
 const range=document.createRange();range.selectNodeContents(el)
 const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
 const ys=[]
 while(walker.nextNode()){if(!walker.currentNode.textContent.trim())continue
 range.selectNodeContents(walker.currentNode)
 for(const line of range.getClientRects())ys.push(line.y)}
 check('cta.singleLine',ys.length>0&&Math.max(...ys)-Math.min(...ys)<4,true)
 }
}
check('leftGutter',boxes.revenue?.left-boxes.sidebar?.right,20,2)
check('rightGutter',innerWidth-boxes.cash?.right,20,2)
for(const [a,b] of [['revenue','commission'],['commission','cash'],['trend','ranking']])
 check(a+' gap',boxes[b]?.left-boxes[a]?.right,12,2)
const amounts=find('amount')
check('amount.count',amounts.length,3)
amounts.forEach((el,i)=>{
 const css=getComputedStyle(el)
 check('amount'+i+'.fontSize',css.fontSize,'28px')
 check('amount'+i+'.family',css.fontFamily.split(',')[0].replace(/['"]/g,'').trim(),'Montserrat')
 check('amount'+i+'.top',el.getBoundingClientRect().top,amounts[0].getBoundingClientRect().top,2)
})
const ancestors=[]
for(let el=find('revenue')[0];el;el=el.parentElement){
 const c=getComputedStyle(el),r=el.getBoundingClientRect()
 ancestors.push({element:el.tagName+'.'+el.className,x:r.x,width:r.width,margin:c.marginLeft,padding:c.paddingLeft,grid:c.gridTemplateColumns,transform:c.transform})
}
return {pass:checks.every(c=>c.pass),checks,ancestors}
})()