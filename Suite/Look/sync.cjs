// SPDX-License-Identifier: MIT
// Copies the shared look into each studio that uses it, so every repository still builds on its own.
// Run "node sync.cjs" after editing this folder, or "node sync.cjs --check" to report copies that differ.
const fs=require('node:fs'),path=require('node:path');
const github=path.resolve(__dirname,'../../..'),check=process.argv.includes('--check');
const files=['look.css','look.js',...fs.readdirSync(path.join(__dirname,'fonts')).map(f=>'fonts/'+f)];
const studios={'Jago-Repeat-Studio':'Source/Web','Jago-Dither-Studio':'Source/Look','Jago-Pulse-Studio':'Source/Web','Jago-Wobble-Studio':'Source/Browser','Jago-Material-Studio':'Source/Web','Jago-Sound-Studio':'Source/Web','Jago-World-Studio':'Source/Web','Jago-Library-Studio':'Source/Web','Jago-3D-Workshop':'Source/Look'};
// Windows Forms programs take the native half: colours, lettering and buttons in C#.
const native={'Jago-Workscape':'Source/Look','Jago-Companion':'Source/Look'};
let differ=0;
for(const [studio,folder]of Object.entries({...studios,...native})){
 const root=path.join(github,studio);if(!fs.existsSync(root))continue;
 const pairs=native[studio]?[['JagoLook.cs',path.join(root,folder,'JagoLook.cs')],['fonts/BowlbyOne-Regular.ttf',path.join(root,folder,'fonts/BowlbyOne-Regular.ttf')],['licences/bowlbyone-OFL.txt',path.join(root,'Notices/bowlbyone-OFL.txt')]]:[...files.map(f=>[f,path.join(root,folder,f)]),...fs.readdirSync(path.join(__dirname,'licences')).map(f=>['licences/'+f,path.join(root,'Notices',f)])];
 for(const [from,to]of pairs){
  const fresh=fs.readFileSync(path.join(__dirname,from));if(fs.existsSync(to)&&fs.readFileSync(to).equals(fresh))continue;
  differ++;console.log((check?'differs: ':'updated: ')+path.relative(github,to));if(check)continue;
  fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,fresh);
 }
}
console.log(differ?differ+' file(s) '+(check?'differ':'updated'):'Every studio has the current look.');process.exitCode=check&&differ?1:0;
