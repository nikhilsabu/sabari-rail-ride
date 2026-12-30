// One place for everything that trades looks for speed.
const KEY='sabari-quality',small=Math.min(innerWidth,innerHeight)<600||/Mobi|Android/i.test(navigator.userAgent);
const read=k=>{try{return localStorage.getItem(k)}catch{return null}},write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
// maxPx is how many pixels the ride starts with; it then sharpens step by step, up to 4K, while the computer keeps up
const SETS={
 light:   {maxPx:1.5e6,msaa:4,shadow:2048,view:820, near:75, belt:58,detail:.45,step:12.5,tuft:18,far:110,rain:.45,mirror:.38,probe:0,air:.28,lens:0,lite:1,bushShadow:0,skin:1,lamps:1,everyOther:1},
 balanced:{maxPx:2.1e6,msaa:4,shadow:2048,view:960, near:105,belt:80,detail:.55,step:11,  tuft:26,far:95, rain:.6, mirror:.42,probe:1,air:.32,lens:1,lite:1,bushShadow:0,skin:1,lamps:1,everyOther:1},
 high:    {maxPx:3.7e6,msaa:4,shadow:4096,view:1250,near:170,belt:150,detail:.8,step:9.5, tuft:60,far:75, rain:.8, mirror:.5, probe:1,air:.4, lens:1,lite:0,bushShadow:1,skin:1,lamps:2,everyOther:0},
 // always 3840 x 2160 pixels, whatever the screen
 ultra:   {maxPx:8294400,fixed:1,msaa:4,shadow:4096,view:1100,near:150,belt:130,detail:.8,step:10,tuft:50,far:80,rain:.8,mirror:.42,probe:1,air:.3,lens:1,lite:0,bushShadow:1,skin:1,lamps:2,everyOther:1}};
export const UHD=8294400;
// Auto looks at the graphics chip: built-in laptop and phone graphics start on Light
function chip(){try{const g=document.createElement('canvas').getContext('webgl');if(!g)return'';const x=g.getExtension('WEBGL_debug_renderer_info'),n=String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER));g.getExtension('WEBGL_lose_context')?.loseContext();return n}catch{return''}}
const gpu=chip();
export const software=/swiftshader|llvmpipe|softpipe|basic render|software/i.test(gpu);
const strong=/nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|\barc\b.*[ab]\d{3}|apple m\d/i.test(gpu);
const fromHash=(location.hash.match(/^#quality-(auto|light|balanced|high|ultra)$/)||[])[1],saved=read(KEY);
export const pick=fromHash||(SETS[saved]?saved:'auto');
const name=pick!=='auto'?pick:small||!strong||read('sabari-slow')?'light':'balanced';
export const Q={name,small,...SETS[name]};
export const tooSlow=()=>{if(pick==='auto')write('sabari-slow','1')};
// the choice changes what gets built, so the page starts again where the train was
export function choose(n,s){write('sabari-at',String(Math.round(s)));try{localStorage.removeItem('sabari-slow')}catch{}if(!write(KEY,n)||fromHash)location.hash='quality-'+n;location.reload()}
export const resumeAt=()=>{const v=+read('sabari-at');try{localStorage.removeItem('sabari-at')}catch{}return v>0?v:0};

export const tuned=(soft,stage)=>write('sabari-tune',JSON.stringify({n:name,soft,stage}));
export const lastTune=()=>{try{const t=JSON.parse(read('sabari-tune'));return t&&t.n===name&&t.soft>0&&t.stage>=0?t:null}catch{return null}};
