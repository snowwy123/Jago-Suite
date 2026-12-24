// SPDX-License-Identifier: MIT
// Makes Suite/Branding/Jago-Suite-logo-animated.gif from the same letters as logo.cjs. Needs Playwright, Edge and ffmpeg.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{logo}=require('./logo.cjs');
(async()=>{const frames=60,wide=1184,high=592,dir=fs.mkdtempSync(path.join(os.tmpdir(),'jago-logo-')),b=await chromium.launch({channel:'msedge'}),p=await b.newPage({viewport:{width:wide,height:high}});
 for(let i=0;i<frames;i++){await p.setContent(`<body style="margin:0;height:${high}px;display:grid;place-items:center"><img style="width:${wide-24}px" src="data:image/svg+xml,${encodeURIComponent(logo({at:i/frames}))}">`);await p.evaluate(()=>document.images[0].decode());await p.screenshot({path:path.join(dir,String(i).padStart(3,'0')+'.png'),omitBackground:true})}
 await b.close();
 execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','20','-i',path.join(dir,'%03d.png'),'-filter_complex','split[a][b];[a]palettegen=reserve_transparent=1:max_colors=96[p];[b][p]paletteuse=dither=none:alpha_threshold=128','-loop','0',path.join(__dirname,'../Branding/Jago-Suite-logo-animated.gif')]);
 console.log(dir)})();
