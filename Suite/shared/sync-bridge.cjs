// SPDX-License-Identifier: MIT
// Puts the current suite-bridge.js into every studio's copy, so each repository still builds on its own.
// The first seven studios carry it inside a larger bundle (lettering, sound, shelf, themes); Pulse and
// 3D Workshop take it on its own. Run "node sync-bridge.cjs", or add --check to report copies that differ.
const fs=require('node:fs'),path=require('node:path');
const github=path.resolve(__dirname,'../../..'),check=process.argv.includes('--check'),read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
const bridge=read(path.join(__dirname,'suite-bridge.js')).trim(),from='/* SEND BEGIN */',to='/* SEND END */',block=from+'\n'+bridge+'\n'+to;
const bundles={'Jago-Repeat-Studio':'Source/Web','Jago-Dither-Studio':'Source','Jago-Wobble-Studio':'Source/Browser','Jago-Material-Studio':'Source/Web','Jago-Sound-Studio':'Source/Web','Jago-World-Studio':'Source/Web','Jago-Library-Studio':'Source/Web'},alone={'Jago-Pulse-Studio':'Source/Web','Jago-3D-Workshop':'Source'};
let differ=0;
for(const [studio,folder]of Object.entries({...bundles,...alone})){
 const file=path.join(github,studio,folder,'suite-bridge.js');if(!fs.existsSync(path.join(github,studio)))continue;
 const old=fs.existsSync(file)?read(file):'';let next;
 if(alone[studio])next=block+'\n';
 else{
  let a=old.indexOf(from),b=old.indexOf(to);
  // Copies from before the markers are recognised by how the bridge has always begun and ended.
  if(a<0){a=old.lastIndexOf('// SPDX',old.indexOf('  let adapter, pending, working=false;'));const routing=old.indexOf("{chrome.webview.postMessage({type:'jago-workscape-options'})",a);b=old.indexOf('})();',routing)+5;if(a<0||routing<0)throw Error('Could not find the bridge in '+file)}else b+=to.length;
  let rest=old.slice(b);
  // The bridge ends with the colour themes and shortcuts. An older copy of that ending may follow it: keep one.
  const ending=bridge.slice(bridge.indexOf('(()=>{const palettes=')).trim(),again=rest.indexOf(ending);if(again>=0)rest=rest.slice(0,again).replace(/(?:\s*\/\/ SPDX[^\n]*)+\s*$/,'\n')+rest.slice(again+ending.length);
  next=old.slice(0,a)+block+rest;
 }
 if(next===old)continue;differ++;console.log((check?'differs: ':'updated: ')+path.relative(github,file));if(!check)fs.writeFileSync(file,next);
}
for(const [studio,to]of [['Jago-Pulse-Studio','Source/Windows/JagoSendHost.cs'],['Jago-3D-Workshop','Source/JagoSendHost.cs']]){
 const file=path.join(github,studio,to),next=read(path.join(__dirname,'JagoSendHost.cs'));if(!fs.existsSync(path.join(github,studio))||fs.existsSync(file)&&read(file)===next)continue;
 differ++;console.log((check?'differs: ':'updated: ')+path.relative(github,file));if(!check)fs.writeFileSync(file,next);
}
console.log(differ?differ+' file(s) '+(check?'differ':'updated'):'Every studio has the current bridge.');process.exitCode=check&&differ?1:0;
