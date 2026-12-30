// People. Four outfits share one 14-joint skeleton. Shapes are lofted here, poses are worked out on the CPU,
// and the graphics chip bends the bodies: each person is one row of a small texture (joints, then colours).
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {std,canvas,tex} from './mat.js';
import {ss,mix,clamp,rng} from './route.js';
export const HIPS=0,CHEST=1,HEAD=2,AL=3,FL=4,AR=5,FR=6,TL=7,SL=8,KL=9,TR=10,SR=11,KR=12,PROP=13,NB=14,ROW=52,COL=42;
const SKIN=0,TOP=1,LOW=2,HAIR=3,SHOE=4,DRAPE=5,BAG=6,PAPER=7,STEEL=8,FRY=9,VADA=10;        // the last four have colours of their own
const J=[[0,.93,0],[0,1.06,0],[0,1.47,0],[.185,1.385,0],[.205,1.11,0],[-.185,1.385,0],[-.205,1.11,0],[.09,.90,0],[.09,.49,0],[.09,.08,0],[-.09,.90,0],[-.09,.49,0],[-.09,.08,0],[0,0,0]];
// ---- which joints move a point
const torsoW=y=>{const t=ss(.94,1.10,y),n=ss(1.45,1.53,y);return[[HIPS,1-t],[CHEST,t*(1-n)],[HEAD,t*n]]};
const armW=s=>(x,y)=>{const c=ss(1.35,1.43,y)*.55,f=ss(1.16,1.06,y);return[[CHEST,c],[s>0?AL:AR,(1-c)*(1-f)],[s>0?FL:FR,(1-c)*f]]};
const legW=s=>(x,y)=>{const h=ss(.84,.96,y),k=ss(.54,.44,y);return[[HIPS,h],[s>0?TL:TR,(1-h)*(1-k)],[s>0?SL:SR,(1-h)*k]]};
const skirtW=(x,y)=>{const l=ss(-.075,.075,x),h=ss(.74,.97,y),k=ss(.58,.40,y),a=[[HIPS,h],[TL,(1-h)*l*(1-k)],[SL,(1-h)*l*k],[TR,(1-h)*(1-l)*(1-k)],[SR,(1-h)*(1-l)*k]].sort((a,b)=>b[1]-a[1]).slice(0,4);return a};
const only=b=>()=>[[b,1]];
// ---- rings joined into a smooth skin. ring: [along, cx, cz, rx, rz]; axis 'y' stands up, axis 'z' lies forward (cz is then the height)
function loft(R,seg,part,w,o={}){const P=[],ix=[],n=R.length,z=o.axis==='z',a0=o.a0||0,a1=o.a1??Math.PI*2,open=o.a1!==undefined,m=open?seg+1:seg;
 for(const [t,cx,cz,rx,rz]of R)for(let k=0;k<m;k++){const a=a0+(a1-a0)*k/seg,c=Math.cos(a),s=Math.sin(a);P.push(...(z?[cx+rx*c,cz+rz*s,t]:[cx+rx*c,t,cz+rz*s]))}
 for(let i=0;i<n-1;i++)for(let k=0;k<seg;k++){const a=i*m+k,b=i*m+(k+1)%m,c=a+m,d=b+m;ix.push(a,b,c,b,d,c)}
 if(!open&&!o.hollow)for(const i of[0,n-1]){const [t,cx,cz]=R[i],q=P.length/3;P.push(...(z?[cx,cz,t]:[cx,t,cz]));for(let k=0;k<seg;k++)i?ix.push(q,i*m+k,i*m+(k+1)%m):ix.push(q,(k+1)%m,k)}
 return finish(P,ix,part,w,o)}
function finish(P,ix,part,w,o={}){const n=P.length/3,g=new THREE.BufferGeometry(),B=new Float32Array(n*4),W=new Float32Array(n*4),T=new Float32Array(n*2);o.shape&&o.shape(P);
 for(let i=0;i<n;i++){const a=w(P[i*3],P[i*3+1],P[i*3+2]);let s=0;a.forEach(q=>s+=q[1]);a.forEach((q,k)=>{B[i*4+k]=q[0];W[i*4+k]=q[1]/s});T[i*2]=part;T[i*2+1]=o.ao?o.ao(P[i*3],P[i*3+1],P[i*3+2]):1}
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(ix);g.computeVertexNormals();g.setAttribute('jt',new THREE.BufferAttribute(B,4));g.setAttribute('wt',new THREE.BufferAttribute(W,4));g.setAttribute('kind',new THREE.BufferAttribute(T,2));
 // outward normals, whichever way the rings were wound
 if(!o.flat){let c=[0,0,0],d=0;for(let i=0;i<n;i++)for(let k=0;k<3;k++)c[k]+=P[i*3+k]/n;const N=g.attributes.normal;for(let i=0;i<n;i++)d+=N.getX(i)*(P[i*3]-c[0])+N.getZ(i)*(P[i*3+2]-c[2])+.2*N.getY(i)*(P[i*3+1]-c[1]);if(d<0){for(let i=0;i<N.array.length;i++)N.array[i]*=-1;const I=g.index.array;for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}}}
 return g}
const solid=(g,part,b)=>{g=g.index?g:g;const P=[...g.attributes.position.array],ix=g.index?[...g.index.array]:[...Array(P.length/3).keys()],q=finish(P,ix,part,only(b),{flat:1});q.setAttribute('normal',new THREE.BufferAttribute(g.attributes.normal.array.slice(),3));return q};
const box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);

// ---- one outfit, at full or light detail
function outfit(kind,hi){const G=[],S=hi?18:9,L=hi?10:6,woman=kind==='saree'||kind==='churidar',both=f=>[1,-1].forEach(f);
 const pick=(R,k)=>hi?R:R.filter((_,i)=>i%k===0||i===R.length-1);
 // head: a sphere pulled into a jaw, brow and nose
 const head=(k,hair)=>{const P=[],ix=[],A=hi?22:12,B=hi?18:9;for(let j=0;j<=B;j++)for(let i=0;i<A;i++){const f=j/B*Math.PI,a=i/A*Math.PI*2,sf=Math.sin(f),fr=Math.sin(a);let x=.075*sf*Math.cos(a),y=1.602+.118*Math.cos(f),z=.006+.095*sf*fr;const t=Math.max(0,(1.60-y)/.118);x*=1-.30*t*t;if(z>0)z+=.010*t*t-.006*Math.exp(-(((Math.abs(x)-.030)/.016)**2+((y-1.617)/.014)**2));
   if(!hair&&z>.04)z+=.021*Math.exp(-((x/.013)**2+((y-1.588)/.017)**2))+.005*Math.exp(-((x/.024)**2+((y-1.553)/.010)**2));
   if(hair){const line=mix(woman?1.50:1.535,1.668,ss(-.35,.62,fr)),q=y>line?1.075+(woman?.02:0):mix(.86,1.05,ss(line-.022,line,y));x*=q;y=1.602+(y-1.602)*(y>line?1.06:q);z=.002+(z-.006)*q}P.push(x,y,z)}
  for(let j=0;j<B;j++)for(let i=0;i<A;i++){const a=j*A+i,b=j*A+(i+1)%A;ix.push(a,b,a+A,b,b+A,a+A)}return finish(P,ix,k,only(HEAD))};
 G.push(head(SKIN),head(HAIR,1));if(hi)both(s=>{const g=new THREE.SphereGeometry(.021,8,6).scale(.45,1.15,.75).translate(s*.075,1.598,-.004);G.push(solid(g,SKIN,HEAD))});
 G.push(loft([[1.40,0,-.004,.066,.062],[1.46,0,-.004,.054,.054],[1.50,0,0,.050,.052],[1.545,0,.004,.050,.056]],L,SKIN,(x,y)=>torsoW(y)));
 if(kind==='saree')G.push(solid(new THREE.SphereGeometry(.046,hi?12:7,hi?9:5).translate(0,1.565,-.108),HAIR,HEAD));
 if(kind==='churidar')G.push(loft([[1.60,0,-.09,.034,.03],[1.52,0,-.118,.032,.026],[1.40,0,-.137,.027,.022],[1.25,0,-.140,.022,.018],[1.12,0,-.132,.010,.010]],hi?8:5,HAIR,(x,y)=>[[HEAD,ss(1.36,1.54,y)],[CHEST,1-ss(1.36,1.54,y)]]));
 // chest and stomach
 const T=woman?[[.90,0,0,.172,.128],[.97,0,0,.170,.126],[1.06,0,.002,.142,.104],[1.14,0,.004,.142,.104],[1.22,0,.012,.156,.122],[1.28,0,.018,.163,.134],[1.34,0,.008,.158,.110],[1.38,0,0,.140,.086],[1.412,0,-.002,.104,.072],[1.445,0,-.002,.070,.060]]
  :[[.835,0,.002,.196,.144],[.90,0,.002,.190,.138],[.98,0,.004,.172,.126],[1.07,0,.006,.166,.120],[1.16,0,.006,.172,.120],[1.26,0,.006,.182,.124],[1.33,0,.002,.180,.112],[1.375,0,-.002,.160,.094],[1.41,0,-.004,.122,.078],[1.440,0,-.004,.082,.068],[1.468,0,-.004,.062,.062]];
 G.push(loft(pick(T,2),S,TOP,(x,y)=>y<.92&&!woman?skirtW(x,y).map(([b,w])=>[b,w]):torsoW(Math.min(y,1.45)),{ao:(x,y)=>mix(.72,1,ss(.82,.96,y))}));
 // arms, hands
 both(s=>{const w=armW(s),x0=s*.185,x1=s*.205,sleeve=kind==='churidar'?1.0:kind==='saree'?1.24:1.17;
  G.push(loft([[1.408,s*.128,-.002,.030,.040],[1.392,s*.152,-.002,.044,.052],[1.36,s*.172,0,.050,.058],[1.30,s*.186,0,.051,.056],[sleeve+.02,mix(x1,x0,(sleeve-1.11)/.275),0,sleeve<1.1?.041:.052,sleeve<1.1?.043:.054],[sleeve,mix(x1,x0,(sleeve-1.11)/.275),0,sleeve<1.1?.040:.053,sleeve<1.1?.042:.055]],L,TOP,w,{ao:(x,y)=>.9}));
  G.push(loft([[1.30,s*.191,0,.043,.046],[1.20,s*.198,0,.041,.043],[1.11,x1,0,.036,.038],[1.03,s*.208,.002,.037,.038],[.93,s*.211,.004,.028,.030],[.865,s*.212,.004,.021,.026]].filter((r,i)=>hi||i%2===0||i===5),L-(hi?2:0),SKIN,w));
  G.push(loft([[.870,s*.212,.004,.020,.026],[.835,s*.213,.006,.019,.036],[.79,s*.212,.008,.018,.040],[.74,s*.207,.010,.015,.036],[.695,s*.200,.012,.009,.022]].filter((r,i)=>hi||i%2===0),hi?8:5,SKIN,only(s>0?FL:FR)));
  if(hi)G.push(loft([[.845,s*.207,.034,.010,.011],[.80,s*.200,.052,.010,.011],[.765,s*.196,.058,.007,.008]],6,SKIN,only(s>0?FL:FR)))});
 // legs or a wrap
 const foot=s=>G.push(loft([[-.062,s*.09,.050,.026,.034],[-.03,s*.09,.052,.036,.046],[.04,s*.092,.048,.040,.044],[.10,s*.095,.034,.046,.031],[.155,s*.096,.026,.040,.022],[.185,s*.095,.022,.020,.014]],hi?10:6,SHOE,only(s>0?KL:KR),{axis:'z'}));
 if(kind==='shirt'||kind==='churidar'){const c=kind==='churidar',k=c?.80:1;both(s=>{G.push(loft(pick([[.95,s*.074,0,.078,.092],[.86,s*.084,0,.082,.094],[.74,s*.09,.002,.080*k,.090*k],[.60,s*.09,.002,.069*k,.078*k],[.49,s*.09,.002,.062*k,.070*k],[.36,s*.09,-.004,.061*k,.068*k],[.20,s*.09,-.004,.056*k,.063*k],[c?.10:.055,s*.09,.002,.055*k,.064*k]],2),L,LOW,legW(s)));foot(s)})}
 else{const sa=kind==='saree';G.push(loft([sa?[1.045,0,.002,.166,.126]:[1.0,0,.002,.140,.100],sa?[.96,0,.002,.184,.140]:[.93,0,.002,.158,.112],sa?[.86,0,.002,.196,.150]:[.84,0,.002,.180,.130],[.72,0,.004,.196,.150],[.58,0,.006,.190,.146],[.44,0,.006,.188,.146],[.28,0,.008,.190,.150],[.14,0,.010,.196,.158],[sa?.045:.09,0,.012,.204,.166]].filter((r,i)=>hi||i%2===0),hi?24:12,LOW,skirtW,{hollow:1,shape:P=>{// pleats at the front
   for(let i=0;i<P.length;i+=3){const a=Math.atan2(P[i+2],P[i]),f=Math.max(0,Math.sin(a))**3,d=1+.035*f*Math.cos(a*22)*ss(1.0,.5,P[i+1]);P[i]*=d;P[i+2]*=d}}}));both(s=>{G.push(loft([[.42,s*.09,0,.048,.052],[.20,s*.09,-.004,.040,.046],[.07,s*.09,-.002,.036,.042]],L-(hi?2:0),sa?LOW:SKIN,legW(s)));foot(s)})}
 // tunic over the leggings
 if(kind==='churidar')G.push(loft([[1.05,0,.002,.146,.108],[.97,0,.002,.176,.132],[.86,0,.002,.190,.146],[.72,0,.004,.194,.152],[.60,0,.004,.200,.160],[.50,0,.004,.206,.166]].filter((r,i)=>hi||i%2===0||i===5),S,TOP,(x,y)=>{const a=skirtW(x,Math.max(y,.62));return a},{hollow:1}));
 // cloth over the shoulder
 const girth=y=>{let i=0;while(i<T.length-2&&y>T[i+1][0])i++;const a=T[i],b=T[i+1],t=clamp((y-a[0])/(b[0]-a[0]));return[mix(a[3],b[3],t),mix(a[4],b[4],t),mix(a[2],b[2],t)]};
 const outside=(P,n)=>{for(let i=0;i<P.length;i+=3){const [rx,rz,cz]=girth(P[i+1]),X=P[i],Z=P[i+2]-cz,lo=P[i+1]<1.02?1.16:1.09,k=Math.hypot(X/rx,Z/rz);if(k<lo&&P[i+1]<1.41){P[i]=X*lo/Math.max(k,.2);P[i+2]=cz+Z*lo/Math.max(k,.2)}}};
 const cloth=(pts,wd,w)=>{const P=[],ix=[],n=pts.length,m=hi?7:4;pts.forEach(([x,y,z,ex,ey,ez],i)=>{for(let k=0;k<m;k++){const t=(k/(m-1)-.5)*wd*(pts[i][6]||1);P.push(x+ex*t,y+ey*t,z+ez*t+.004*Math.sin(k*2.6+i))}});for(let i=0;i<n-1;i++)for(let k=0;k<m-1;k++){const a=i*m+k;ix.push(a,a+1,a+m,a+1,a+m+1,a+m)}outside(P);G.push(finish(P,ix,DRAPE,w,{flat:1}))};
 if(kind==='saree')cloth([[-.150,.97,.090,.35,.9,0,.8],[-.090,1.03,.128,.45,.85,0,.95],[-.030,1.10,.145,.55,.8,0],[.025,1.18,.158,.62,.75,-.04],[.070,1.27,.164,.72,.65,-.1],[.100,1.35,.120,.88,.35,-.1],[.106,1.408,.050,1,-.25,-.05,.85],[.106,1.418,-.02,1,-.3,0,.85],[.108,1.37,-.095,1,-.1,0,.95],[.122,1.25,-.128,1,0,0],[.118,1.08,-.128,1,0,0],[.116,.90,-.150,1,0,0],[.116,.72,-.166,1,0,0,.95]],.185,(x,y)=>torsoW(y));
 if(kind==='churidar')both(s=>cloth([[s*.012,1.27,.160,1,.1*s,0,.6],[s*.050,1.35,.120,1,-.1*s,0,.75],[s*.085,1.408,.050,1,-.25*s,0,.8],[s*.096,1.424,-.01,1,-.3*s,0,.8],[s*.102,1.38,-.095,1,-.1*s,0],[s*.105,1.22,-.135,1,0,0],[s*.105,1.02,-.140,1,0,0],[s*.105,.82,-.165,1,0,0]],.105,(x,y)=>torsoW(y)));
 return mergeGeometries(G)}
// ---- things people carry
function props(){const m=mergeGeometries,cyl=(r0,r1,h,x,y,z,n=14)=>new THREE.CylinderGeometry(r0,r1,h,n).translate(x,y,z),rr=(w,h,d,x,y,z,e=.42)=>{const g=new THREE.SphereGeometry(1,14,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.sign(v)*Math.abs(v)**e);p.setXYZ(i,q[0]*w/2+x,q[1]*h/2+y,q[2]*d/2+z)}g.computeVertexNormals();return g};
 return{backpack:m([solid(rr(.28,.40,.17,0,1.20,-.215),BAG,CHEST),solid(rr(.21,.17,.06,0,1.12,-.310),BAG,CHEST),...[-1,1].map(s=>solid(new THREE.TorusGeometry(.145,.014,6,16,Math.PI).rotateY(Math.PI/2).rotateX(-1.57).scale(1,1.05,1).translate(s*.105,1.29,-.02),SHOE,CHEST))]),
  trolley:m([solid(rr(.36,.54,.23,0,.34,0),BAG,PROP),...[-.09,.09].map(x=>solid(cyl(.007,.007,.38,x,.78,-.08,6),SHOE,PROP)),solid(box(.21,.025,.03,0,.97,-.08),SHOE,PROP),...[-1,1].flatMap(s=>[-1,1].map(e=>solid(new THREE.CylinderGeometry(.035,.035,.025,12).rotateZ(1.57).translate(s*.12,.035,e*.06),SHOE,PROP))),solid(box(.25,.06,.14,0,.075,0),SHOE,PROP)]),
  duffel:m([solid(rr(.20,.26,.46,0,-.33,0),BAG,PROP),...[-1,1].map(s=>solid(new THREE.TorusGeometry(.15,.010,6,16,Math.PI).rotateY(1.57).translate(s*.03,-.21,0),SHOE,PROP))]),
  sidebag:m([solid(rr(.09,.24,.28,.225,.93,.01),BAG,HIPS),solid(new THREE.TorusGeometry(.27,.009,6,30).scale(.72,1.05,1).rotateY(0).rotateZ(.62).translate(.02,1.19,0).scale(1,1,1),SHOE,CHEST)]),
  phone:solid(box(.012,.145,.072,.188,.735,.052),SHOE,FL),
  umbrella:m([solid(new THREE.SphereGeometry(.50,8,5,0,Math.PI*2,0,1.22).toNonIndexed().scale(1,.80,1).translate(-.10,1.66,.10),SHOE,CHEST),solid(cyl(.008,.008,1.0,-.12,1.63,.10,8).toNonIndexed(),STEEL,CHEST),solid(cyl(.016,.016,.10,-.12,1.14,.10,8).toNonIndexed(),SHOE,CHEST)]),
  load:m([solid(rr(.62,.20,.40,0,1.80,0,.25),BAG,HEAD),solid(rr(.50,.17,.34,.02,1.99,0,.3),SHOE,HEAD),solid(new THREE.TorusGeometry(.10,.025,8,18).rotateX(Math.PI/2).translate(0,1.69,0),SHOE,HEAD)]),
  irumudi:m([solid(rr(.23,.17,.36,0,1.79,0,.7),BAG,HEAD),solid(rr(.15,.14,.16,0,1.78,.20,.8),BAG,HEAD),solid(rr(.15,.14,.16,0,1.78,-.20,.8),BAG,HEAD)]),
  cap:m([solid(cyl(.099,.086,.065,0,1.700,-.004,20).scale(1,1,1.1),BAG,HEAD),solid(cyl(.088,.088,.010,0,1.668,.075,18).scale(1,1,1),SHOE,HEAD)]),
  kettle:m([solid(new THREE.SphereGeometry(.115,18,12).scale(1,.92,1).translate(0,-.33,0),STEEL,PROP),solid(cyl(.105,.105,.02,0,-.43,0,18),STEEL,PROP),solid(cyl(.05,.075,.05,0,-.225,0,16),STEEL,PROP),solid(new THREE.SphereGeometry(.016,8,6).translate(0,-.19,0),SHOE,PROP),solid(new THREE.CylinderGeometry(.012,.024,.17,10).rotateX(.85).translate(0,-.30,.155),STEEL,PROP),solid(new THREE.TorusGeometry(.115,.008,6,20,Math.PI).rotateY(Math.PI/2).scale(1,1.9,1).translate(0,-.24,0),SHOE,PROP)]),
  cups:m([solid(cyl(.034,.026,.20,.200,.76,.055,14),PAPER,FL),...[0,1,2,3,4,5].map(k=>solid(cyl(.036,.036,.004,.200,.69+k*.032,.055,14),PAPER,FL))]),
  flask:m([solid(cyl(.055,.055,.26,.235,.86,-.02,16),BAG,HIPS),solid(cyl(.042,.050,.05,.235,1.01,-.02,14),STEEL,HIPS),solid(new THREE.TorusGeometry(.27,.008,6,30).scale(.72,1.05,1).rotateZ(.62).translate(.02,1.19,0),SHOE,CHEST)]),
  tray:m([solid(box(.52,.025,.36,0,1.00,.34),VADA,CHEST),...[[.52,.012,0,.165],[.52,.012,0,-.165]].map(([w,d,x,z])=>solid(box(w,.06,d,x,1.03,.34+z),VADA,CHEST)),...[-.255,.255].map(x=>solid(box(.012,.06,.34,x,1.03,.34),VADA,CHEST)),...[0,1,2,3,4,5,6].flatMap(i=>[0,1,2].map(j=>solid(new THREE.SphereGeometry(.030,8,6).scale(i<3?1:1.0,.62,i<3?1.55:1).translate(-.21+i*.07,1.035+((i+j)%2)*.012,.24+j*.095),i<3?FRY:VADA,CHEST))),...[-1,1].map(s=>solid(new THREE.CylinderGeometry(.007,.007,.52,6).rotateX(-.92).rotateZ(-s*.18).translate(s*.17,1.19,.205),SHOE,CHEST))]),
  cup:solid(cyl(.034,.026,.078,-.205,.735,.058,14),PAPER,FR),handcup:solid(cyl(.034,.026,.078,.205,.735,.058,14),PAPER,FL),
  bite:solid(new THREE.SphereGeometry(.032,10,8).scale(.8,1.4,.7).translate(-.205,.735,.055),FRY,FR),
  flag:m([solid(cyl(.007,.007,.52,-.207,.66,.02,6),SKIN,FR),solid(box(.004,.24,.34,-.207,.56,.20),DRAPE,FR)])}}
// ---- faces: eyes, brows, lips, moustache; six of them on one sheet
function faces(){const [c,g]=canvas(768,512),r=rng(4);for(let i=0;i<6;i++){g.save();g.translate((i%3)*256,(i/3|0)*256);const X=128,man=i<3||i===5;
  g.fillStyle='rgba(60,24,14,.22)';for(const s of[-1,1]){g.beginPath();g.ellipse(X+s*46,96,30,19,0,0,7);g.fill()}
  for(const s of[-1,1]){g.fillStyle='#cbbfb2';g.beginPath();g.ellipse(X+s*46,97,18,7.4,s*.06,0,7);g.fill();g.fillStyle='#1c110c';g.beginPath();g.arc(X+s*46,97,8.8,0,7);g.fill();g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.arc(X+s*46+3,94,2,0,7);g.fill();g.strokeStyle='#160d09';g.lineWidth=man?4:5.5;g.beginPath();g.ellipse(X+s*46,98,20,10.5,0,Math.PI*1.03,Math.PI*1.97);g.stroke();g.strokeStyle='rgba(20,13,9,.92)';g.lineWidth=man?9:5;g.lineCap='round';g.beginPath();g.moveTo(X+s*22,76);g.quadraticCurveTo(X+s*48,63,X+s*72,77);g.stroke()}
  g.fillStyle='rgba(50,18,10,.5)';for(const s of[-1,1]){g.beginPath();g.ellipse(X+s*9,150,5,3.4,0,0,7);g.fill()}g.fillStyle=man?'rgba(110,48,38,.75)':'rgba(150,44,44,.85)';g.beginPath();g.ellipse(X,184,man?26:23,8,0,0,7);g.fill();g.strokeStyle='rgba(50,14,12,.8)';g.lineWidth=2.4;g.beginPath();g.moveTo(X-25,184);g.quadraticCurveTo(X,188,X+25,184);g.stroke();
  if(i===0||i===5||i===2){g.fillStyle=i===5?'rgba(190,186,180,.9)':'rgba(18,12,9,.93)';g.beginPath();g.moveTo(X-36,177);g.quadraticCurveTo(X-20,158,X,163);g.quadraticCurveTo(X+20,158,X+36,177);g.quadraticCurveTo(X,170,X-36,177);g.fill()}
  if(i===2){g.fillStyle='rgba(18,12,9,.62)';g.beginPath();g.moveTo(X-84,140);g.quadraticCurveTo(X-70,236,X,246);g.quadraticCurveTo(X+70,236,X+84,140);g.quadraticCurveTo(X+48,190,X+34,182);g.quadraticCurveTo(X,212,X-34,182);g.quadraticCurveTo(X-48,190,X-84,140);g.fill()}
  if(i===3||i===4){g.fillStyle=i===3?'#8c1420':'#2a1210';g.beginPath();g.arc(X,64,i===3?6:4,0,7);g.fill()}
  if(i===5){g.strokeStyle='rgba(235,232,224,.85)';g.lineWidth=5;for(const y of[36,46]){g.beginPath();g.moveTo(X-34,y);g.lineTo(X+34,y);g.stroke()}}g.restore()}return tex(c,{rep:0})}

const HEADV=`attribute vec4 jt,wt;attribute vec2 kind;attribute float who;uniform highp sampler2D tPose;varying vec3 vBind,vTint,vBor;varying vec4 vPick;varying vec3 vInf;
mat4 jm(float b,int y){int x=int(b+.5)*3;vec4 a=texelFetch(tPose,ivec2(x,y),0),c=texelFetch(tPose,ivec2(x+1,y),0),d=texelFetch(tPose,ivec2(x+2,y),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
mat4 skin4(){int y=int(who+.5);mat4 m=jm(jt.x,y)*wt.x;if(wt.y>0.)m+=jm(jt.y,y)*wt.y;if(wt.z>0.)m+=jm(jt.z,y)*wt.z;if(wt.w>0.)m+=jm(jt.w,y)*wt.w;return m;}`;
const FACE=faces;
export function makeMaterial(pose,uCab){const face=FACE();
 const m=std({color:'#fff',roughness:.78,side:THREE.DoubleSide,userData:{sk:'folk'}},s=>{s.uniforms.tPose=pose;s.uniforms.tFace={value:face};s.uniforms.uCab=uCab;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEADV).replace('#include <beginnormal_vertex>',`mat4 sk=skin4();vec3 objectNormal=mat3(sk)*normal;int wy=int(who+.5);vec4 cc=kind.x>6.5?vec4(kind.x<7.5?vec3(.80,.76,.66):kind.x<8.5?vec3(.52,.54,.55):kind.x<9.5?vec3(.58,.27,.05):vec3(.27,.11,.035),0.):texelFetch(tPose,ivec2(${COL}+int(kind.x+.5),wy),0),dr=texelFetch(tPose,ivec2(${COL+5},wy),0),sd=texelFetch(tPose,ivec2(${COL},wy),0);vTint=cc.rgb;vBor=dr.rgb;vPick=vec4(kind.x,cc.a,dr.a,kind.y);vBind=position;vInf=vec3(sd.a,0.,0.);`).replace('#include <begin_vertex>','vec3 transformed=(sk*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vBind,vTint,vBor;varying vec4 vPick;varying vec3 vInf;uniform sampler2D tFace;uniform vec3 uCab;').replace('#include <color_fragment>',`#include <color_fragment>
   {vec3 c=vTint;int k=int(vPick.x+.5),pt=int(vPick.y+.5);float a=atan(vBind.z,vBind.x),fine=smoothstep(26.,9.,distance(vFogW,cameraPosition));vec2 q=vec2(a*.17,vBind.y);
   if(k==${SKIN}){c*=.92+.14*wN(vBind.xy*60.);if(vBind.y>1.485&&vBind.z>.022&&abs(vBind.x)<.078){vec2 u=vec2(vBind.x/.164+.5,(vBind.y-1.483)/.240);float f=floor(vPick.z+.5);vec4 t=texture2D(tFace,vec2((mod(f,3.)+clamp(u.x,.01,.99))/3.,1.-(floor(f/3.)+1.-clamp(u.y,.01,.99))/2.));c=mix(c,t.rgb,t.a*smoothstep(.022,.045,vBind.z));}}
   else if(k==${TOP}||k==${LOW}||k==${DRAPE}){float n=wN(vBind.xy*vec2(26.,9.)+vBind.z*14.);c*=.86+.22*n;
    if(k!=${DRAPE}){if(pt==1){vec2 g=abs(fract(q*vec2(22.,20.))-.5);c=mix(c,vBor,.62*fine*max(smoothstep(.38,.43,g.x),smoothstep(.38,.43,g.y)));}else if(pt==2){c=mix(c,vBor,.55*fine*smoothstep(.30,.36,abs(fract(q.x*30.)-.5)));}else if(pt==3){vec2 g=q*vec2(16.,15.),i=floor(g);vec2 f=fract(g)-.5+(vec2(wH(i),wH(i+4.))-.5)*.4;c=mix(c,vBor,.85*fine*smoothstep(.20,.14,length(f)));}
     else if(pt==4){c=mix(c,vBor,smoothstep(.155,.140,vBind.y)*step(.0,vBind.y));c=mix(c,vBor,step(${LOW}.-.5,float(k))*.9*smoothstep(.022,.012,abs(a-1.95))*step(vBind.y,.98));}
     if(k==${TOP}&&pt<3&&vBind.z>.05&&vBind.y>.86)c*=1.-.35*fine*smoothstep(.0045,.0015,abs(vBind.x));}
    else c=mix(c,c*.62+vec3(.22,.15,.03),smoothstep(.72,.60,abs(fract(vBind.y*9.)-.5)*0.+1.)*0.);}
   diffuseColor.rgb=c*mix(.7,1.,vPick.w);}`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   {int k=int(vPick.x+.5);if(k==${SKIN})roughnessFactor=.55;else if(k==${HAIR})roughnessFactor=.42;else if(k==${SHOE}||k==${BAG})roughnessFactor=.5;else if(k==${STEEL})roughnessFactor=.26;}`).replace('#include <aomap_fragment>',`#include <aomap_fragment>
   {float i=vInf.x;if(i>0.){float up=inverseTransformDirection(normal,viewMatrix).y;reflectedLight.directDiffuse*=1.-i;reflectedLight.directSpecular*=1.-i;reflectedLight.indirectSpecular*=1.-i*.8;reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,diffuseColor.rgb*uCab*(.50+.42*up),i);}}`)});
 const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});d.onBeforeCompile=s=>{s.uniforms.tPose=pose;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEADV.replace(/varying [^;]+;/g,'')).replace('#include <begin_vertex>','vec3 transformed=(skin4()*vec4(position,1.)).xyz;')};d.customProgramCacheKey=()=>'folkdepth';
 return{m,d}}
export const OUTFITS=['shirt','mundu','saree','churidar'],PROPS=['backpack','trolley','duffel','sidebag','phone','irumudi','cap','flag','kettle','cups','flask','tray','cup','handcup','bite','umbrella','load'];
export function shapes(light){return{near:OUTFITS.map(k=>outfit(k,!light)),far:OUTFITS.map(k=>outfit(k,false)),props:props()}}

// ---- poses: angles in radians. p = forward, o = outward, t = twist, f = bend
export const POSE=['sp','sy','sr','hp','hy','hr','lp','lo','lt','lf','rp','ro','rt','rf','tl','tr','ol','or','kl','kr','sit','ry','pt'];
const P0={};for(const k of POSE)P0[k]=0;P0.lo=P0.ro=.09;P0.lf=P0.rf=.22;P0.lp=P0.rp=.02;
export const pose=o=>({...P0,...o});
const mul=(A,B)=>{const o=new Array(12);for(let r=0;r<3;r++){const a=A[r*4],b=A[r*4+1],c=A[r*4+2],d=A[r*4+3];for(let k=0;k<4;k++)o[r*4+k]=a*B[k]+b*B[4+k]+c*B[8+k]+(k===3?d:0)}return o};
// joint: move to j, turn (y, then x, then z), move back; optional scale
const joint=(j,x,y,z,s=1)=>{const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);const R=[c*e+d*b*f,-c*f+d*b*e,d*a,a*f,a*e,-b,-d*e+c*b*f,d*f+c*b*e,c*a].map(v=>v*s),[X,Y,Z]=j;return[R[0],R[1],R[2],X-(R[0]*X+R[1]*Y+R[2]*Z),R[3],R[4],R[5],Y-(R[3]*X+R[4]*Y+R[5]*Z),R[6],R[7],R[8],Z-(R[6]*X+R[7]*Y+R[8]*Z)]};
const pt=(M,x,y,z)=>[M[0]*x+M[1]*y+M[2]*z+M[3],M[4]*x+M[5]*y+M[6]*z+M[7],M[8]*x+M[9]*y+M[10]*z+M[11]];
// q: current angles; g: 0..1 how much of a walk; f: gait phase; seat: height of the seat above the floor (in body units)
export function solve(q,g,f,A,at,o){const s=Math.sin(f),c=Math.cos(f),amp=.40*g*(o.stride||1);
 // legs: the thigh swings, the knee folds while the foot travels forward
 const swing=x=>Math.max(0,Math.cos(x))**1.4,tl=q.tl+amp*s+.06*g,tr=q.tr-amp*s+.06*g,kl=q.kl+g*(.10+.95*swing(f)*(o.stride||1)),kr=q.kr+g*(.10+.95*swing(f+Math.PI)*(o.stride||1));
 const reach=(t,k)=>.41*Math.cos(t)+.41*Math.cos(t-k),drop=.82-Math.max(reach(tl,kl),reach(tr,kr)),hy=mix(-drop,o.seat+.085-.90,q.sit)+q.ry;
 const H=[1,0,0,0,0,1,0,hy,0,0,1,0],hip=mul(H,joint(J[0],-(-q.sp*.25),.10*g*s,.03*g*c+q.sr*.4)),chest=mul(hip,joint(J[1],q.sp,q.sy-.16*g*s,q.sr-.03*g*c)),head=mul(chest,joint(J[2],q.hp-q.sp*.6,q.hy+.10*g*s,q.hr,o.head||1));
 const aS=g*(o.arm??1),armL=mul(chest,joint(J[3],-(q.lp-.42*aS*s),q.lt,q.lo)),foreL=mul(armL,joint(J[4],-(q.lf+.22*aS*Math.max(0,-s)),0,0)),armR=mul(chest,joint(J[5],-(q.rp+.42*aS*s*(o.holdR?0:1)),q.rt,-q.ro)),foreR=mul(armR,joint(J[6],-(q.rf+.22*aS*Math.max(0,s)*(o.holdR?0:1)),0,0));
 const leg=(j,a,k,ou)=>{const t=mul(hip,joint(J[j],-a,0,ou)),h=mul(t,joint(J[j+1],k,0,0));return[t,h,mul(h,joint(J[j+2],mix(clamp(a-k,-.7,.35),a-k,q.sit),0,-ou))]};
 const L=leg(7,tl,kl,q.ol),R=leg(10,tr,kr,-q.or);
 let prop=[1,0,0,0,0,1,0,0,0,0,1,0];if(o.prop==='duffel'||o.prop==='kettle'){const h=pt(foreR,-.207,.76,.01),a=Math.cos(q.pt),b=Math.sin(q.pt);prop=[1,0,0,h[0],0,a,-b,h[1],0,b,a,h[2]]}else if(o.prop==='trolley'){const w=Math.min(1,g*1.4),h=pt(foreR,-.207,.76,.01),t=.62*w,a=Math.cos(t),b=Math.sin(t),px=h[0]-.03,py=mix(0,h[1]-(.97*a-.08*b),w),pz=mix(.06,h[2]-(-.97*b-.08*a),w);prop=[1,0,0,px,0,a,b,Math.max(0,py)+.06*w,0,-b,a,pz]}
 [hip,chest,head,armL,foreL,armR,foreR,...L,...R,prop].forEach((M,i)=>{for(let k=0;k<12;k++)A[at+i*12+k]=M[k]});return hy}
