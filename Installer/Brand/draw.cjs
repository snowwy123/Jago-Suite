// SPDX-License-Identifier: MIT
// Draws the installer's side picture and corner picture. Needs Playwright and Edge; Python with Pillow turns the PNGs into BMPs.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const look=path.join(__dirname,'../../Suite/Look'),b64=f=>fs.readFileSync(f).toString('base64');
const logo='data:image/png;base64,'+b64(path.join(__dirname,'installer-logo.png')),font=b64(path.join(look,'fonts/BowlbyOne-Regular.ttf'));
const studios=[['Wobble','#b5452c','#fff','#ffd9a0'],['Dither','#f2b12c','#14252b','#00645f'],['Repeat','#007f7a','#fff','#ffd36b'],['World','#2c5a41','#fff','#f4cf5f'],['Material','#64402a','#fff','#f0c074'],['Workshop','#3b444d','#fff','#f7a63b'],['Sound','#2b3a78','#fff','#ff9f86'],['Library','#2f5a86','#fff','#ffcf70'],['Pulse','#3b2a63','#fff','#ffd36b'],['Companion','#6b2f4a','#fff','#ffc4a3'],['Workscape','#14252b','#f7ecd2','#f2b12c']];
const css=`@font-face{font-family:B;src:url(data:font/ttf;base64,${font})}*{box-sizing:border-box}body{margin:0;background:#f7ecd2;color:#14252b;font:16px Segoe UI}`;
(async()=>{const out=process.argv[2],b=await chromium.launch({channel:'msedge'}),p=await b.newPage({viewport:{width:328,height:760}});
 await p.setContent(`<style>${css}img{width:276px;display:block;margin:34px auto 20px}h1{font:19px/1.2 B;margin:0 26px 2px}p{margin:0 26px 26px;color:#4d6066}div{height:46px;margin-top:-1px;padding:12px 26px;font:19px/22px B}span{background:linear-gradient(var(--t) 54%,var(--c) 54%);-webkit-background-clip:text;color:transparent}</style><img src="${logo}"><h1>Your creative tools.</h1><p>Together or on their own.</p>${studios.map(([n,bar,t,c])=>`<div style="background:${bar};--t:${t};--c:${c}"><span>${n}</span></div>`).join('')}`);
 await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:path.join(out,'wizard.png')});
 await p.setViewportSize({width:110,height:110});await p.setContent(`<style>${css}body{height:110px;display:grid;place-items:center;background:#f6f2e7}img{width:100px}</style><img src="${logo}">`);await p.screenshot({path:path.join(out,'small.png')});await b.close()})();
