// SPDX-License-Identifier: MIT
// Draws every app icon from the studio's bar colour and motif (the drawing on its Workscape card), then
// writes the SVG, PNG and ICO files each repository uses. The Jago logo itself is made in logo.cjs; the installer's icon borrows its J.
// Run "node icons.cjs" with Playwright and Edge available, then rebuild the studios. "node icons.cjs only wobble" does one. "node icons.cjs sheet out.png" only makes a contact sheet.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const github=path.resolve(__dirname,'../../..'),ink='#14252b';
const line=(d,w)=>`<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rects=(...r)=>r.map(([x,y,w,h,q=3])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}"/>`).join('');
const wave=(y,a,f)=>{let d='';for(let x=2;x<=98;x+=4)d+=(d?'L':'M')+x+' '+(y+Math.sin(x*f+y*.05)*a).toFixed(1);return d};
const range=n=>[...Array(n).keys()];
// Each motif fills a 100 by 100 box. `small` is a simpler drawing for 16 to 32 pixels.
const motifs={
 wobble:{big:range(4).map(i=>line(wave(17+i*22,8,.075),9)).join(''),small:range(3).map(i=>line(wave(20+i*30,9,.09),14)).join('')},
 dither:{big:range(5).flatMap(y=>range(5).map(x=>{const s=5+(x+y)*1.75;return [10+x*20-s/2,10+y*20-s/2,s,s,0]})).map(r=>rects(r)).join(''),small:rects([4,4,12,12,0],[40,0,20,20,0],[74,-2,28,28,0],[0,40,20,20,0],[36,36,28,28,0],[70,32,34,34,0],[-2,74,28,28,0],[32,70,34,34,0],[66,66,36,36,0])},
 repeat:{big:range(3).flatMap(y=>range(3).map(x=>`<path d="M${1+x*34} ${16+y*34}h31a15.500 15.500 0 0 ${(x+y)%2} -31 0z"/>`)).join(''),small:range(2).flatMap(y=>range(2).map(x=>`<path d="M${2+x*52} ${25+y*50}h45a22.500 22.500 0 0 ${(x+y)%2} -45 0z"/>`)).join('')},
 worldbuilding:{big:[1,.72,.45,.18].map(s=>`<g transform="translate(50 50) scale(${s}) translate(-50 -50)"><path d="M4 55C2 26 30 6 58 5S98 30 95 54 74 96 48 95 6 82 4 55z" fill="none" stroke="#000" stroke-width="${8.5/s}"/></g>`).join(''),small:[1,.55].map(s=>`<g transform="translate(50 50) scale(${s}) translate(-50 -50)"><path d="M6 55C4 26 30 8 58 7S96 30 93 54 74 94 48 93 8 82 6 55z" fill="none" stroke="#000" stroke-width="${14/s}"/></g>`).join('')+'<circle cx="50" cy="50" r="9"/>'},
 material:{big:range(4).flatMap(y=>range(4).map(x=>(x+y)%2?[x*25+6.500,y*25+1,12,23,1]:[x*25+1,y*25+6.500,23,12,1])).map(r=>rects(r)).join(''),small:rects([0,10,46,26,2],[64,0,26,46,2],[10,54,26,46,2],[54,64,46,26,2])},
 music:{big:[34,62,94,50,76,28].map((h,i)=>rects([1+i*17.300,98-h,11.500,h,2])).join(''),small:[46,96,66,34].map((h,i)=>rects([2+i*26,98-h,17,h,2])).join('')},
 library:{big:rects([2,4,43,54],[2,66,43,31],[54,4,44,27],[54,39,44,58]),small:rects([0,2,44,54],[0,66,44,32],[56,2,44,30],[56,42,44,56])},
 pulse:{big:line('M2 55H22L35 14 52 92 66 34 74 55H98',10),small:line('M4 56H24L42 14 60 88 74 56H96',15)},
 workshop:{big:line('M50 5 92 28V73L50 96 8 73V28zM8 28 50 51 92 28M50 51V96',8.5),small:line('M50 7 92 30V72L50 94 8 72V30zM8 30 50 53 92 30M50 53V94',12)},
 companion:{big:line('M5 20 15 31 33 8M49 20H95M5 54 15 65 33 42M49 54H95M6 87H70',9.5),small:line('M6 30 20 44 42 14M60 30H94M8 76H92',14)},
 // Two smaller tools: Capture belongs to Companion and Board to Library.
 capture:{big:line('M5 28V12A7 7 0 0 1 12 5H28M72 5H88A7 7 0 0 1 95 12V28M95 72V88A7 7 0 0 1 88 95H72M28 95H12A7 7 0 0 1 5 88V72',9.5)+'<circle cx="50" cy="50" r="20"/>',small:line('M7 32V7H32M68 7H93V32M93 68V93H68M32 93H7V68',13)+'<circle cx="50" cy="50" r="19"/>'},
 board:{big:line('M5 12A7 7 0 0 1 12 5H88A7 7 0 0 1 95 12V88A7 7 0 0 1 88 95H12A7 7 0 0 1 5 88z',8)+rects([20,20,27,34],[56,20,24,20],[56,49,24,31],[20,63,27,17]),small:line('M7 7H93V93H7z',12)+rects([26,26,20,48],[56,26,18,20],[56,56,18,18])},
};
const plates={wobble:['#b5452c','#fff','#ffd9a0'],dither:['#f2b12c',ink,'#00645f'],repeat:['#007f7a','#fff','#ffd36b'],worldbuilding:['#2c5a41','#fff','#f4cf5f'],material:['#64402a','#fff','#f0c074'],music:['#2b3a78','#fff','#ff9f86'],library:['#2f5a86','#fff','#ffcf70'],pulse:['#3b2a63','#fff','#ffd36b'],workshop:['#3b444d','#fff','#f7a63b'],companion:['#6b2f4a','#fff','#ffc4a3'],capture:['#6b2f4a','#fff','#ffc4a3'],board:['#2f5a86','#fff','#ffcf70']};
function svg(key,size=512){
 const small=size<=32,plate=small?0:2,edge=100-plate*2,head=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}">`,card=c=>`<rect x="${plate}" y="${plate}" width="${edge}" height="${edge}" rx="${small?18:22}" fill="${c}"/>`;
 // Workscape holds the others: a stack of studio windows.
 if(key==='workscape'){const s=small?48:42,g=small?12:18,step=small?14:11.500;return head+card(ink)+['#007f7a','#f2b12c','#f7ecd2'].map((c,i)=>`<rect x="${g+i*step}" y="${g+i*step}" width="${s}" height="${s}" rx="9" fill="${c}" stroke="${ink}" stroke-width="${small?5:4}"/>`).join('')+'</svg>'}
 // The whole suite and its installer: the J of the logo on the paper colour.
 if(key==='suite'){const j=require('./logo.cjs').letterJ(size<=48),tall=small?80:72,k=tall/j.h;return head+card('#f7ecd2')+(small?'':`<rect x="${plate+1.5}" y="${plate+1.5}" width="${edge-3}" height="${edge-3}" rx="20.5" fill="none" stroke="${ink}" stroke-width="3"/>`)+`<g transform="rotate(-7 50 50) translate(${50-j.w*k/2} ${50-tall/2}) scale(${k})">${j.art}</g></svg>`}
 const [bar,top,craft]=plates[key],box=small?68:58,at=(100-box)/2,art=motifs[key][small?'small':'big'].replaceAll('#000','currentColor');
 // The motif is in two colours like the studio's lettering: light above, its craft colour below.
 const half=(id,y,h,c)=>`<clipPath id="${id}"><rect x="-20" y="${y}" width="140" height="${h}"/></clipPath><g clip-path="url(#${id})" color="${c}" fill="${c}">${art}</g>`;
 return head+card(bar)+`<g transform="translate(${at} ${at}) scale(${box/100})">${half('a',-20,72,top)}${half('b',52,72,craft)}</g></svg>`;
}
function ico(frames){
 const head=Buffer.alloc(6+16*frames.length);head.writeUInt16LE(1,2);head.writeUInt16LE(frames.length,4);let at=head.length;
 const bodies=frames.map(({size,png,rgba},i)=>{
  let body=png;
  // Small sizes are plain bitmaps, which every Windows icon reader accepts.
  if(size<=64){const mask=Math.ceil(size/32)*4;body=Buffer.alloc(40+size*size*4+mask*size);body.writeUInt32LE(40,0);body.writeInt32LE(size,4);body.writeInt32LE(size*2,8);body.writeUInt16LE(1,12);body.writeUInt16LE(32,14);body.writeUInt32LE(size*size*4+mask*size,20);
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){const s=(y*size+x)*4,d=40+((size-1-y)*size+x)*4;body[d]=rgba[s+2];body[d+1]=rgba[s+1];body[d+2]=rgba[s];body[d+3]=rgba[s+3];if(!rgba[s+3])body[40+size*size*4+(size-1-y)*mask+(x>>3)]|=128>>(x&7)}}
  const e=6+16*i;head[e]=head[e+1]=size&255;head.writeUInt16LE(1,e+4);head.writeUInt16LE(32,e+6);head.writeUInt32LE(body.length,e+8);head.writeUInt32LE(at,e+12);at+=body.length;return body});
 return Buffer.concat([head,...bodies]);
}
const studio=(repo,key)=>({key,svg:[repo+'/Source/Brand/studio-icon.svg'],png:[[repo+'/Source/Brand/studio-icon-4096.png',4096]],ico:[repo+'/Source/Windows/studio.ico']});
const jobs=[studio('Jago-Wobble-Studio','wobble'),studio('Jago-Dither-Studio','dither'),studio('Jago-Repeat-Studio','repeat'),studio('Jago-World-Studio','worldbuilding'),studio('Jago-Material-Studio','material'),studio('Jago-Sound-Studio','music'),studio('Jago-Library-Studio','library'),
 {key:'board',svg:['Jago-Library-Studio/Source/Brand/board-icon.svg'],png:[['Jago-Library-Studio/Source/Brand/board-icon-1024.png',1024]],ico:['Jago-Library-Studio/Source/Windows/board.ico']},
 {key:'pulse',svg:[],png:[['Jago-Pulse-Studio/Brand/Pulse.png',1024]],ico:['Jago-Pulse-Studio/Brand/Pulse.ico']},{key:'workshop',svg:[],png:[],ico:['Jago-3D-Workshop/Workshop.ico']},
 ...['Companion','Capture'].map(n=>({key:n.toLowerCase(),svg:[`Jago-Companion/Brand/${n}.svg`],png:[[`Jago-Companion/Brand/${n}-512.png`,512]],ico:[`Jago-Companion/Brand/${n}.ico`]})),
 {key:'suite',svg:[],png:[['Jago-Suite/Suite/Branding/Jago-Suite-icon.png',1024]],ico:['Jago-Suite/Installer/Brand/setup.ico']},
 {key:'workscape',svg:[],png:[['Jago-Workscape/Source/workspace-icon.png',1024]],ico:['Jago-Workscape/Source/workspace.ico']}];
for(const key of ['wobble','dither','repeat','worldbuilding','material','music','library','pulse','workshop','companion'])jobs.find(j=>j.key===key).png.push([`Jago-Workscape/Source/Brand/${key}.png`,128]);
jobs.find(j=>j.key==='repeat').svg.push('Jago-Repeat-Studio/Source/Web/favicon.svg');
const only=process.argv[2]==='only'?process.argv[3]:'';
(async()=>{
 const browser=await chromium.launch({channel:'msedge'}),page=await browser.newPage({viewport:{width:1400,height:900}});
 try{
  if(process.argv[2]==='sheet'){
   await page.setContent('<body style="margin:20px;font:13px Segoe UI;display:flex;flex-wrap:wrap;gap:22px;background:linear-gradient(90deg,#fff 50%,#202020 50%)">'+jobs.map(j=>`<div style="width:200px;background:#8886;padding:8px">${svg(j.key,160)}<br>${[64,48,32,24,16].map(s=>svg(j.key,s)).join(' ')}</div>`).join('').replace(/id="(a|b)"|url\(#(a|b)\)/g,m=>m));
   await page.screenshot({path:process.argv[3]});return;
  }
  const draw=(key,size)=>page.evaluate(async([src,size])=>{const i=new Image();i.src='data:image/svg+xml,'+encodeURIComponent(src);await i.decode();const c=new OffscreenCanvas(size,size),g=c.getContext('2d');g.drawImage(i,0,0,size,size);const bytes=new Uint8Array(await(await c.convertToBlob({type:'image/png'})).arrayBuffer());let s='';for(let k=0;k<bytes.length;k+=30000)s+=String.fromCharCode(...bytes.subarray(k,k+30000));return{png:btoa(s),rgba:size<=64?[...g.getImageData(0,0,size,size).data]:null}},[svg(key,size),size]).then(r=>({size,png:Buffer.from(r.png,'base64'),rgba:r.rgba}));
  for(const job of jobs.filter(j=>!only||j.key===only)){
   for(const f of job.svg)fs.writeFileSync(path.join(github,f),svg(job.key)+'\n');
   for(const [f,size]of job.png)fs.writeFileSync(path.join(github,f),(await draw(job.key,size)).png);
   const frames=[];for(const size of [16,20,24,32,40,48,64,128,256])frames.push(await draw(job.key,size));
   for(const f of job.ico)fs.writeFileSync(path.join(github,f),ico(frames));
   console.log(job.key);
  }
 }finally{await browser.close()}
})();
