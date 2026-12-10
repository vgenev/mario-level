const frames=[],ls={};
let fillRectCalls=[];
const ctx=new Proxy({},{get:(t,p)=>{
    if(p==='fillRect') return (x,y,w,h)=>{fillRectCalls.push({x,y,w,h});};
    if(p==='strokeRect'||p==='fillText') return (...args)=>{};
    return t[p];
},set:(t,p,v)=>{t[p]=v;return true;}});
globalThis.document={getElementById:()=>({getContext:()=>ctx})};
globalThis.window={addEventListener:(e,f)=>{(ls[e]||=[]).push(f);},__MARIO_DEBUG__:null};
globalThis.requestAnimationFrame=cb=>{frames.push(cb);return 1;};
await import('/Users/vg/mario-level/src/main.js');
const C=await import('/Users/vg/mario-level/src/camera.js');
const L=await import('/Users/vg/mario-level/src/level.js');
const d=globalThis.window.__MARIO_DEBUG__;
C.updateCamera(d.camera, 0);
L.setTileAt(2,2,10);
let t=1000;frames[0](t);frames[0](t+1000/60);
const count=fillRectCalls.filter(c=>c.x===64&&c.y===64&&c.w===32&&c.h===32).length;
console.log('Count of 32x32 fillRects at (64,64):',count);