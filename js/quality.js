// One place for everything that trades looks for speed.
const KEY='sabari-quality',small=Math.min(innerWidth,innerHeight)<600||/Mobi|Android/i.test(navigator.userAgent);
const read=k=>{try{return localStorage.getItem(k)}catch{return null}},write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
// maxPx is the most pixels ever drawn, whatever the size of the screen
const SETS={
 light:   {dpr:1,   maxPx:.95e6,msaa:0,shadow:1024,view:760, near:60, belt:42,detail:.36,step:14, tuft:10,far:120,rain:.30,mirror:.30,probe:0,air:.25,lens:0,lite:1,bushShadow:0,skin:.5,lamps:0,everyOther:1},
 balanced:{dpr:1.25,maxPx:1.7e6,msaa:2,shadow:2048,view:960, near:95, belt:70,detail:.5, step:11, tuft:22,far:95, rain:.55,mirror:.40,probe:1,air:.32,lens:1,lite:1,bushShadow:0,skin:.5,lamps:1,everyOther:1},
 high:    {dpr:1.75,maxPx:9e6, msaa:4,shadow:4096,view:1250,near:235,belt:240,detail:1, step:8.5,tuft:95,far:62, rain:1,  mirror:.6, probe:1,air:.5, lens:1,lite:0,bushShadow:1,skin:1, lamps:2,everyOther:0}};
// Auto looks at the graphics chip: built-in laptop and phone graphics start on Light
function chip(){try{const g=document.createElement('canvas').getContext('webgl');if(!g)return'';const x=g.getExtension('WEBGL_debug_renderer_info'),n=String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER));g.getExtension('WEBGL_lose_context')?.loseContext();return n}catch{return''}}
const gpu=chip();
export const software=/swiftshader|llvmpipe|softpipe|basic render|software/i.test(gpu);
const strong=/nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|\barc\b.*[ab]\d{3}|apple m\d/i.test(gpu);
const fromHash=(location.hash.match(/^#quality-(auto|light|balanced|high)$/)||[])[1],saved=read(KEY);
export const pick=fromHash||(SETS[saved]?saved:'auto');
const name=pick!=='auto'?pick:small||!strong||read('sabari-slow')?'light':'balanced';
export const Q={name,small,...SETS[name]};
export const tooSlow=()=>{if(pick==='auto')write('sabari-slow','1')};
// the choice changes what gets built, so the page starts again where the train was
export function choose(n,s){write('sabari-at',String(Math.round(s)));try{localStorage.removeItem('sabari-slow')}catch{}if(!write(KEY,n)||fromHash)location.hash='quality-'+n;location.reload()}
export const resumeAt=()=>{const v=+read('sabari-at');try{localStorage.removeItem('sabari-at')}catch{}return v>0?v:0};
