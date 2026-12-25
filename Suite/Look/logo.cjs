// SPDX-License-Identifier: MIT
// The main Jago logo in the new lettering: each letter is filled with work made in a studio (Dither, Wobble, World, Repeat).
// "node logo.cjs" writes logo/. The logo before it stays beside it as Suite/Branding/Jago-Suite-logo-2026.png.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const font=fs.readFileSync(fs.readdirSync(path.join(__dirname,'fonts')).filter(f=>/bowlby.*\.ttf$/i.test(f)).map(f=>path.join(__dirname,'fonts',f))[0]);
const u16=o=>font.readUInt16BE(o),i16=o=>font.readInt16BE(o),u32=o=>font.readUInt32BE(o),tables={};
for(let i=0;i<u16(4);i++){const o=12+i*16;tables[font.toString('latin1',o,o+4)]=u32(o+8)}
function glyphIndex(code){const c=tables.cmap;for(let i=0;i<u16(c+2);i++){const s=c+u32(c+8+i*8);if(u16(s)!==4)continue;const n=u16(s+6)/2;for(let k=0;k<n;k++){const end=u16(s+14+k*2),start=u16(s+16+n*2+k*2);if(code<start||code>end)continue;const delta=u16(s+16+n*4+k*2),ro=s+16+n*6+k*2,r=u16(ro);return r?(u16(ro+r+(code-start)*2)+delta)&65535:(code+delta)&65535}}throw Error('No glyph')}
// TrueType outline to an SVG path. The four letters used are simple glyphs.
function outline(ch){
 const g=glyphIndex(ch.charCodeAt(0)),long=u16(tables.head+50),at=k=>long?u32(tables.loca+k*4):u16(tables.loca+k*2)*2,o=tables.glyf+at(g),n=i16(o);if(n<0)throw Error('Composite glyph');
 const box=[2,4,6,8].map(k=>i16(o+k)),ends=[...Array(n).keys()].map(k=>u16(o+10+k*2));let p=o+10+n*2;p+=2+u16(p);
 const total=ends[n-1]+1,flags=[];while(flags.length<total){const f=font[p++];flags.push(f);if(f&8)for(let r=font[p++];r--;)flags.push(f)}
 const read=(short,same)=>{let v=0;return flags.map(f=>{if(f&short)v+=(f&same?1:-1)*font[p++];else if(!(f&same)){v+=i16(p);p+=2}return v})},xs=read(2,16),ys=read(4,32);
 let d='',first=0;for(const last of ends){const pts=[];for(let k=first;k<=last;k++)pts.push([xs[k],-ys[k],flags[k]&1]);first=last+1;
  const full=[];pts.forEach((q,k)=>{const r=pts[(k+1)%pts.length];full.push(q);if(!q[2]&&!r[2])full.push([(q[0]+r[0])/2,(q[1]+r[1])/2,1])});while(!full[0][2])full.push(full.shift());
  d+='M'+full[0].slice(0,2);for(let k=1;k<=full.length;k++){const q=full[k%full.length];if(q[2]){if(k<full.length)d+='L'+q.slice(0,2)}else{const r=full[(k+1)%full.length];d+='Q'+q.slice(0,2)+' '+r.slice(0,2);k++}}d+='z'}
 return{d,box}}
const ink='#14252b',cream='#f7ecd2',W=1e3,range=n=>[...Array(n).keys()],unit=u16(tables.head+18)/1000;
// The pictures inside the letters are exports from the studios themselves; logo-letters.cjs makes them.
const picture=(file,type)=>'data:image/'+type+';base64,'+fs.readFileSync(path.join(__dirname,'logo/letters',file)).toString('base64');
const fill=(file,w,from=0,shift=0)=>{const side=Math.max(w,W)*(1+from);return `<image href="${picture(file,'png')}" x="${(w-side)/2+shift}" y="${(W-side)/2}" width="${side}" height="${side}" preserveAspectRatio="xMidYMid slice"${file==='J.png'?' style="image-rendering:pixelated"':''}/>`};
const hills=()=>{const map=fs.readFileSync(path.join(__dirname,'logo/letters/G.svg'),'utf8').replace(/<style>[\s\S]*?<\/style>/,'');return 'data:image/svg+xml;base64,'+Buffer.from(map.replace('viewBox="0 0 260 260"','viewBox="47 72 140 140"').replace('width="260" height="260"','width="1400" height="1400"')).toString('base64')};
// "at" runs from 0 to 1 through one loop of the moving logo; left out, the logo is still.
const wave=(at,phase,size)=>at===undefined?0:Math.sin((at+phase)*Math.PI*2)*size,room=at=>at===undefined?0:.24;
const paint={J:(w,at)=>fill('J.png',w,room(at),Math.round(wave(at,0,110)/10)*10),A:(w,at)=>fill('A.png',w,room(at),wave(at,.2,110)),
 G:(w,at)=>{const side=Math.max(w,W)*(1+room(at));return `<image href="${hills()}" x="${wave(at,.45,90)-(side-Math.max(w,W))/2}" y="${wave(at,.7,90)-(side-Math.max(w,W))/2}" width="${side}" height="${side}"/>`},O:(w,at)=>fill('O.png',w,room(at),wave(at,.65,110))};
const lean={J:[-7,26],A:[3,-6],G:[-4,20],O:[6,-14]}; // turn and drop of each letter
function logo({ground='',at}={}){let x=90,defs='',body='',top=1e9,low=-1e9;const letters=[...'JAGO'].map(c=>{const o=outline(c);top=Math.min(top,-o.box[3]);low=Math.max(low,-o.box[1]);return{c,...o}});const scale=W/(low-top);
 for(const l of letters){const w=(l.box[2]-l.box[0])*scale,t=`translate(${(x-l.box[0]*scale).toFixed(1)} ${(60-top*scale).toFixed(1)}) scale(${scale.toFixed(4)})`;
  defs+=`<clipPath id="jago-${l.c}"><path d="${l.d}" transform="${t}" clip-rule="evenodd"/></clipPath>`;
  const step=[...'JAGO'].indexOf(l.c)*.17,turn=+(lean[l.c][0]+wave(at,step,2.2)).toFixed(2),drop=+(lean[l.c][1]+wave(at,step+.1,16)).toFixed(1);body+=`<g transform="rotate(${turn} ${(x+w/2).toFixed(1)} 640) translate(0 ${70+drop})"><g clip-path="url(#jago-${l.c})"><g transform="translate(${x.toFixed(1)} 60)">${paint[l.c](Math.ceil(w),at)}</g></g><path d="${l.d}" transform="${t}" fill="none" stroke="${ink}" stroke-width="${(26/scale).toFixed(1)}" stroke-linejoin="round"/></g>`;x+=w+22}
 const width=Math.ceil(x+68);return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 1270" role="img" aria-label="Jago"><defs>${defs}</defs>${ground?`<rect width="${width}" height="1270" fill="${ground}"/>`:''}${body}</svg>`}
// The logo's own J, for the installer's icon: patterned when there is room, two plain colours when there is not.
function letterJ(plain){const l=outline('J'),scale=W/(l.box[3]-l.box[1]),w=(l.box[2]-l.box[0])*scale,t=`translate(${-l.box[0]*scale} ${l.box[3]*scale}) scale(${scale})`;
 return{w,h:W,art:`<clipPath id="j"><path d="${l.d}" transform="${t}"/></clipPath><g clip-path="url(#j)">${plain?`<rect width="${w}" height="${W}" fill="#007f7a"/><rect y="${W*.54}" width="${w}" height="${W}" fill="#f2b12c"/>`:fill('J.png',w)}</g><path d="${l.d}" transform="${t}" fill="none" stroke="${ink}" stroke-width="${(plain?70:34)/scale}" stroke-linejoin="round"/>`}}
module.exports={logo,letterJ};
if(require.main===module)(async()=>{const out=path.join(__dirname,'logo');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'jago-logo.svg'),logo()+'\n');
 const now=fs.readFileSync(path.join(__dirname,'../Branding/Jago-Suite-logo-2026.png')).toString('base64'),b=await chromium.launch({channel:'msedge'}),p=await b.newPage({viewport:{width:1500,height:980}});
 const one=(name,art)=>`<section><h2>${name}</h2><div class="row">${['#f7ecd2','#fff','#14252b'].map(c=>`<div style="background:${c}">${art}</div>`).join('')}</div></section>`;
 await p.setContent(`<style>body{margin:36px;font:600 17px Segoe UI;background:#e9eeee;color:${ink}}h2{font-size:18px;margin:18px 0 10px}.row{display:flex;gap:18px}.row div{flex:1;border-radius:14px;padding:38px;display:grid;place-items:center}img{width:100%;max-height:200px;object-fit:contain}.s img{width:120px}</style>${one('Logo before',`<img src="data:image/png;base64,${now}">`)}${one('New logo',`<img src="data:image/svg+xml,${encodeURIComponent(logo())}">`)}<div class="row s" style="margin-top:20px"><div style="background:#fff"><img src="data:image/png;base64,${now}"></div><div style="background:#fff"><img src="data:image/svg+xml,${encodeURIComponent(logo())}"></div></div>`);
 await p.waitForTimeout(500);await p.screenshot({path:path.join(out,'compare.png')});
 const [w,h]=logo().match(/viewBox="0 0 (\d+) (\d+)/).slice(1).map(Number),wide=2400;await p.setViewportSize({width:wide,height:Math.round(wide*h/w)});await p.setContent(`<body style="margin:0"><img style="display:block;width:100%" src="data:image/svg+xml,${encodeURIComponent(logo())}">`);await p.waitForTimeout(500);await p.screenshot({path:path.join(out,'jago-logo.png'),omitBackground:true});await b.close()})();
