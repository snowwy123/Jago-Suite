// SPDX-License-Identifier: MIT
// Makes the four pictures inside the Jago logo with the studios themselves, by working each one's own controls and exporting.
// "node logo-letters.cjs" writes logo/letters/ (a PNG and the editable project for each); then run logo.cjs.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const github=path.join(__dirname,'../../..'),out=path.join(__dirname,'logo/letters');
const set=(p,values)=>p.evaluate(values=>{for(const [id,v]of Object.entries(values)){const e=document.getElementById(id);if(!e)throw Error('No control '+id);if(e.type==='checkbox')e.checked=v;else e.value=v;for(const n of ['input','change'])e.dispatchEvent(new Event(n,{bubbles:true}))}},values);
const letters={
 // Dither: a teal to amber gradient printed with an ordered pattern in two inks.
 J:['Jago-Dither-Studio',async p=>{
  await p.evaluate(()=>{scene.layers=[]});
  await set(p,{sceneWidth:800,sceneHeight:1000});await p.evaluate(()=>document.getElementById('applyCanvas').click());
  await p.evaluate(()=>document.getElementById('addGradient').click());await p.waitForTimeout(300);
  await set(p,{layerColour:'#000000',layerColour2:'#ffffff',gradientAngle:100,gradientW:800,gradientH:1000,layerX:400,layerY:500});
  await set(p,{method:'bayer4',cell:20});await set(p,{inkCodes:'#007f7a #f2b12c'});await p.waitForTimeout(600);
 }],
 // Wobble: waves drawn with the studio pen on brick paper.
 A:['Jago-Wobble-Studio',async p=>{await set(p,{resizePaperWidth:1000,resizePaperHeight:1000});await p.evaluate(()=>document.getElementById('resizePaperApply').click());await p.waitForTimeout(400);await set(p,{paperColor:'#b5452c'});await p.evaluate(()=>{
  const id=project.activeLayer;
  project.frames[0].contents[id]=Array.from({length:10},(_,i)=>({kind:'stroke',tool:'pen',color:i%3===1?'#f2b12c':'#ffd9a0',size:38,opacity:1,pressure:true,animate:true,mirror:false,seed:7+i,points:Array.from({length:60},(_,k)=>({x:-30+k*18,y:40+i*104+Math.sin(k*.2+i*.75)*34,p:.42+.22*Math.sin(k*.31+i)}))}));commit()});await p.waitForTimeout(500)}],
 // World: a generated land with its height lines and height colours.
 G:['Jago-World-Studio',async p=>{await p.evaluate(()=>mutate(()=>{const m=makeMap('Jago');world.maps=[m];selectedMap=m.id;view='maps';m.width=m.height=260;
  installGeneratedMap(m,{kind:'world',seed:'jago-10',style:'continent',count:1,coverage:98,roughness:35,mountains:80,forests:0,rivers:0,relief:95,settlements:0});m.width=m.height=260;m.objects=[];m.cartographyStyle='plan';m.compass=false;m.legend=false;m.border=false;
  m.palette={...(m.palette||{}),ink:'#f4cf5f',land:'#2c5a41',water:'#1f4a35'};m.contours={lines:true,count:9,weight:100,every:1,numbers:false,tint:0,peak:1200,unit:'m'}}));await p.waitForTimeout(800)}],
 // Repeat: one half circle, turned and mirrored into a pattern.
 O:['Jago-Repeat-Studio',async p=>{await p.evaluate(async()=>{const svg=s=>'data:image/svg+xml;base64,'+btoa('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">'+s+'</svg>');
  const settings=Object.fromEntries([...document.querySelectorAll('input[id],select[id]')].filter(e=>e.type!=='file').map(e=>[e.id,e.type==='checkbox'?e.checked:e.value]));
  Object.assign(settings,{mode:'pattern',layout:'mirror',tw:'1000',th:'1000',cols:'3',rows:'3',size:'100',gapx:'0',gapy:'0',rotation:'0',rotJitter:'0',jitter:'0',sizeJitter:'0',mix:'cycle',bg:'#3b2a63',transparent:false,avoidOverlap:false,output:'tile',suiteAudioData:'[]'});
  const half=c=>svg(`<path d="M0 0H96A48 48 0 0 1 0 0Z" fill="${c}"/><path d="M0 48H96A48 48 0 0 1 0 48Z" fill="${c==='#ff9f86'?'#ffd36b':'#ff9f86'}"/>`);
  const project={version:1,settings,assets:['#ff9f86','#ffd36b'].map((c,i)=>({name:'Half circle '+(i+1),src:half(c),scale:100,rotate:0,opacity:100,flip:false,enabled:true})),arrangement:{overrides:{},manualItems:[]},texture:null};
  await document.getElementById('projectFile').onchange({workspaceRestore:true,target:{files:[new File([JSON.stringify(project)],'Jago O.jagorepeat')],value:''}})});await p.waitForTimeout(800)}]
};
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({channel:'msedge'}),only=process.argv[2];
 for(const [letter,[repo,make]]of Object.entries(letters)){if(only&&!only.includes(letter))continue;const p=await b.newPage({viewport:{width:1400,height:900}});p.on('pageerror',e=>console.log(letter,'error:',e.message));
  await p.goto('file:///'+path.join(github,repo,'index.html').replaceAll('\\','/'));await p.evaluate(()=>JagoSuite.adapter.ready());await p.waitForTimeout(1500);await make(p);
  const sent=await p.evaluate(async()=>{const r=await JagoSuite.adapter.export({scope:'whole',count:1,seconds:1,fps:1,maxEdge:1280,alpha:false,original:true,separate:false,progress:()=>{}});const map=typeof mapSVG==='function'&&currentMap&&currentMap();return {svg:map?mapSVG(map,{exporting:true}):'',src:r.layers[0].frames[0].src,layers:r.layers.length,original:r.original,w:r.width,h:r.height}});
  if(sent.svg)fs.writeFileSync(path.join(out,letter+'.svg'),sent.svg);else fs.writeFileSync(path.join(out,letter+'.png'),Buffer.from(sent.src.split(',')[1],'base64'));if(sent.original)fs.writeFileSync(path.join(out,'Jago '+letter+sent.original.extension),typeof sent.original.data==='string'?sent.original.data:JSON.stringify(sent.original.data));
  console.log(letter,repo,sent.w+'×'+sent.h,sent.layers,'layer');await p.close()}await b.close()})().catch(e=>{console.error(e.message);process.exit(1)});
