// SPDX-License-Identifier: MIT
// Sends real artwork from every studio to every other one, through the receiving window, in the built pages.
// Needs Playwright (PLAYWRIGHT_PATH) and Edge. Pass studio keys to limit the sources: node send-routes.cjs repeat pulse
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),path=require('node:path'),fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const github=path.resolve(__dirname,'../../..'),folders={wobble:'Jago-Wobble-Studio',dither:'Jago-Dither-Studio',repeat:'Jago-Repeat-Studio',worldbuilding:'Jago-World-Studio',material:'Jago-Material-Studio',library:'Jago-Library-Studio',pulse:'Jago-Pulse-Studio',workshop:'Jago-3D-Workshop',music:'Jago-Sound-Studio'};
const only=process.argv.slice(2),shots=process.env.SEND_SHOTS;
(async()=>{
 const server=http.createServer((q,r)=>{const f=path.join(github,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(github)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end('Not here')}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port+'/',b=await chromium.launch({channel:'msedge',headless:true}),failures=[];let routes=0;
 try{
  const context=await b.newContext({viewport:{width:1440,height:900}}),pages={},errors=[];
  for(const [id,folder]of Object.entries(folders)){const p=pages[id]=await context.newPage();p.on('pageerror',e=>errors.push(id+': '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+folder+'/index.html');await p.waitForFunction(()=>window.JagoSuite?.adapter&&document.querySelector('#sendToStudio'));await p.evaluate(()=>JagoSuite.adapter.ready?.());await p.waitForTimeout(500)}
  // World and Library start empty, so they get something to send and to receive into.
  await pages.worldbuilding.evaluate(()=>{if(!currentMap())mutate(()=>{const m=makeMap('Test island');world.maps.push(m);selectedMap=m.id;view='maps'});else{view='maps';render()}});
  const pack=(id,o)=>pages[id].evaluate(o=>JagoSuite.adapter.export({scope:'whole',separate:false,seconds:1,fps:4,count:1,maxEdge:320,alpha:true,original:false,progress:()=>{},...o}),o);
  // Through the same window a person uses.
  async function bring(to,p,choose={}){const page=pages[to];await page.evaluate(p=>JagoSuite.receive(p),p);if(to==='pulse'&&p.media==='audio'){assert(await page.locator('#soundImportDialog').evaluate(d=>d.open));await page.locator('#soundImportCancel').click();return}
   assert(await page.locator('#suiteDialog').evaluate(d=>d.open),'the receiving window did not open');if(choose.mode&&p.media!=='audio')await page.locator('#suiteImportMode').selectOption(choose.mode);if(shots&&choose.shot)await page.screenshot({path:path.join(shots,p.sourceStudio+'-'+to+'.png')});
   const mode=await page.locator('#suiteImportMode').inputValue();await page.locator('#suiteImport').click();await page.waitForFunction(()=>!document.querySelector('#suiteDialog').open||document.querySelector('#suiteStatus').textContent&&!document.querySelector('#suiteImport').disabled,null,{timeout:20000,polling:150});
   if(await page.locator('#suiteDialog').evaluate(d=>d.open)){const why=await page.locator('#suiteStatus').textContent();await page.evaluate(()=>document.querySelector('#suiteDialog').close());throw Error(why)}return mode}
  // Everything is made before anything arrives, so each studio sends its own work. Blank ones are given a pattern first.
  const pattern=await pack('repeat',{});for(const id of ['wobble','library'])await bring(id,pattern);const sent={};
  for(const from of Object.keys(folders)){
   if(only.length&&!only.includes(from))continue;let packs;
   try{if(from==='library')await pages.library.evaluate(()=>{workspace='library';const a=state.assets.find(a=>a.type==='image');selected=new Set([a.id]);focus=a.id});
    const still=await pages[from].evaluate(()=>!!JagoSuite.adapter.stillOnly);packs={still:await pack(from,{}),loop:still?null:await pack(from,{count:4}).catch(e=>{if(/still/.test(e.message))return null;throw e}),layers:await pages[from].evaluate(()=>!JagoSuite.adapter.canSeparate||JagoSuite.adapter.canSeparate())&&from!=='library'&&from!=='music'?await pack(from,{separate:true}).catch(()=>null):null}}
   catch(e){failures.push(from+' could not send: '+e.message);continue}
   if(packs.still.media!=='audio'&&!await pages[from].evaluate(async src=>{const i=await JagoSuite.decode(src),c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);return g.getImageData(0,0,c.width,c.height).data.some((v,k)=>k%4===3&&v>8)},packs.still.layers[0].frames[0].src))failures.push(from+' sent an empty picture');sent[from]=packs}
  for(const [from,packs]of Object.entries(sent)){
   for(const to of Object.keys(folders)){if(to===from||from==='music'&&to==='workshop')continue;
    for(const [kind,p]of Object.entries(packs)){if(!p)continue;routes++;
     try{await bring(to,p,{mode:'new',shot:kind==='still'});
      if(kind==='still'&&p.media!=='audio'&&to!=='music'){const mode=await bring(to,{...p,id:require('node:crypto').randomUUID()});assert.equal(mode,'update','a second send should offer to replace the first')}}
     catch(e){failures.push(from+' to '+to+' ('+kind+'): '+e.message.split('\n')[0]);await pages[to].evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close())).catch(()=>{})}}}
  }
  // Tab to tab: Send opens the other studio, waits for it, hands over, and hears back.
  if(!only.length||only.includes('tabs')){const from=await context.newPage();await from.goto(base+folders.repeat+'/index.html');await from.waitForFunction(()=>window.JagoSuite?.adapter);await from.waitForTimeout(800);await from.locator('#sendToStudio').click();await from.locator('#suitePlates [data-studio=dither]').click();assert.equal(await from.locator('#suiteDirect').textContent(),'Send to Dither');
   const [tab]=await Promise.all([context.waitForEvent('page'),from.locator('#suiteDirect').click()]);await tab.waitForFunction(()=>document.querySelector('#suiteDialog')?.open&&!document.querySelector('#suiteReceive').hidden,null,{timeout:20000,polling:150});await tab.locator('#suiteImport').click();await from.waitForFunction(()=>/Dither brought it in/.test(document.querySelector('#suiteToast')?.textContent||''),null,{timeout:8000,polling:150});
   // And back again, into the page that sent it.
   await tab.locator('#sendToStudio').click();assert.equal(await tab.locator('#suiteDestination').inputValue(),'repeat');await tab.locator('#suiteDirect').click();await from.waitForFunction(()=>document.querySelector('#suiteDialog').open&&!document.querySelector('#suiteReceive').hidden,null,{timeout:20000,polling:150});
   // The choice is remembered, and strangers are ignored.
   await from.locator('#suiteClose').click();await from.evaluate(()=>window.postMessage({type:'jago-tab-transfer',package:{}},'*'));await from.waitForTimeout(200);assert.equal(await from.locator('#suiteDialog').evaluate(d=>d.open),false)}
  failures.push(...new Set(errors));console.log(routes+' sends checked.');
 }finally{await b.close();server.close()}
 if(failures.length){console.error(failures.join('\n'));process.exit(1)}console.log('Every route works.');
})().catch(e=>{console.error(e);process.exit(1)});
