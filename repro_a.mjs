const frames=[],ls={};
const ctx=new Proxy({},{get:(t,p)=>{
    if(p==='fillRect'||p==='strokeRect'||p==='fillText') return (...args)=>{};
    return t[p];
},set:(t,p,v)=>{t[p]=v;return true;}});
globalThis.document={getElementById:()=>({getContext:()=>ctx})};
globalThis.window={addEventListener:(e,f)=>{(ls[e]||=[]).push(f);},__MARIO_DEBUG__:null};
globalThis.requestAnimationFrame=cb=>{frames.push(cb);return 1;};
await import('/Users/vg/mario-level/src/main.js');
const C=await import('/Users/vg/mario-level/src/camera.js');
const d=globalThis.window.__MARIO_DEBUG__;
(ls.keydown||[]).forEach(f=>f({code:'ArrowRight',preventDefault(){}}));
let t=1000;frames[0](t);for(let i=0;i<200;i++){t+=1000/60;frames[0](t);}
console.log('live camera.x=',d.camera.x,'contract getCameraX()=',C.getCameraX());