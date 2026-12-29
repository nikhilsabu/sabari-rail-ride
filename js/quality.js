// One place for everything that trades looks for speed.
const KEY='sabari-quality',small=Math.min(innerWidth,innerHeight)<600||/Mobi|Android/i.test(navigator.userAgent);
const read=k=>{try{return localStorage.getItem(k)}catch{return null}},write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
const SETS={
 light:   {dpr:.85,msaa:0,shadow:1024,view:760, near:95, detail:.36,step:13,tuft:14,far:120,rain:.30,mirror:.32,probe:0,air:.25,lens:0,lite:1,bushShadow:0,skin:.5,everyOther:1},
 balanced:{dpr:1,  msaa:2,shadow:2048,view:960, near:130,detail:.52,step:11,tuft:26,far:95, rain:.55,mirror:.42,probe:1,air:.34,lens:1,lite:1,bushShadow:0,skin:.5,everyOther:1},
 high:    {dpr:1.75,msaa:4,shadow:4096,view:1250,near:235,detail:1, step:8.5,tuft:95,far:62,rain:1, mirror:.6, probe:1,air:.5, lens:1,lite:0,bushShadow:1,skin:1, everyOther:0}};
const fromHash=(location.hash.match(/^#quality-(light|balanced|high)$/)||[])[1],name=fromHash||(SETS[read(KEY)]?read(KEY):small?'light':'balanced');
export const Q={name,small,...SETS[name]};
// the choice changes what gets built, so the page starts again where the train was
export function choose(n,s){write('sabari-at',String(Math.round(s)));if(!write(KEY,n)||fromHash)location.hash='quality-'+n;location.reload()}
export const resumeAt=()=>{const v=+read('sabari-at');try{localStorage.removeItem('sabari-at')}catch{}return v>0?v:0};
