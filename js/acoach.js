// The two air-conditioned coaches. A1 is two-tier with curtains across every bay; B1 is three-tier with the middle berth
// folded down as a backrest. By day the lower berths are seats. Windows are sealed, tinted and curtained.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {part,box,rod,tube,strip,xAt,yAt,PR,V,F,E,L2,WY0,WY1,KIND,signs,plates} from './inside.js';
import {rng} from './route.js';
import {bay,PITCH,lane} from './seats.js';
// cloth hanging in pleats along z; `a` turns it to hang along x
function cloth(x,z0,z1,y0,y1,folds,deep,turn){const w=z1-z0,g=new THREE.PlaneGeometry(w,y1-y0,folds*6,5),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/w+.5,v=p.getY(i)/(y1-y0)+.5;p.setZ(i,Math.sin(u*folds*6.283)*deep*(1.15-.3*v)+Math.sin(u*9+v*2)*deep*.25)}g.computeVertexNormals();return g.rotateY(Math.PI/2).translate(x,(y0+y1)/2,(z0+z1)/2)}

export function buildAC(train,index,mk,seed){const {PAINT,VINYL,FLOOR,METAL,CEIL,TUBE,BULB,WOOD}=KIND;const two=index===1,r=rng(seed),root=new THREE.Group();root.matrixAutoUpdate=false;root.visible=false;
 const S=[],put=(g,c,ro,k)=>S.push(part(g,c,ro,k)),both=f=>[-1,1].forEach(f),A=lane(index),mat=mk({AC:A.toFixed(3)});
 const WALL='#d9d5c6',LOW='#a9b3b0',FRAME='#8f9a9a',SEAT=two?'#5b2733':'#27566f',PAD=two?'#6b303d':'#30657f',PANEL=two?'#b99a72':'#c9c3ae',CURT=two?'#7d2a38':'#3f7286',STEEL='#c9ccd0',DARK='#20262a';
 // ---- lining and windows
 both(s=>{put(strip(s,F,WY0-.02,-E,E),LOW,.45,PAINT);put(strip(s,WY1+.02,3.14,-E,E),WALL,.45,PAINT);put(strip(s,3.14,3.85,-E,E),'#e4e2da',.5,PAINT);
  for(let k=0;k<=9;k++)put(strip(s,WY0-.02,WY1+.02,k?bay(k-1)+.71:-E,k<9?bay(k)-.71:E),WALL,.45,PAINT);
  put(box(.03,.12,2*E,s*1.525,F+.06,0),'#3a4448',.5,PAINT);put(box(.02,.03,2*E,s*1.548,WY0-.10,0),'#8d979a',.35,METAL);
  for(let k=0;k<9;k++){const c=bay(k),x=s*1.58;for(const y of[WY0-.005,WY1+.005])put(box(.12,.05,1.50,x,y,c),FRAME,.35,PAINT);for(const e of[-1,1])put(box(.12,.88,.05,x,2.445,c+e*.715),FRAME,.35,PAINT);
   // rail and curtains drawn back to each side, a little differently at every window
   put(rod(V(s*1.485,WY1+.07,c-.84),V(s*1.485,WY1+.07,c+.84),.009,8),STEEL,.3,METAL);for(const e of[-1,1]){const w=.15+r()*.13,a=c+e*.80,b=a-e*w;put(cloth(s*1.487,Math.min(a,b),Math.max(a,b),WY0-.10,WY1+.06,5,.022),CURT,.85,VINYL)}
   put(box(.018,.085,.13,s*1.535,WY0-.19,c+.52),'#eeeeea',.4,PAINT);for(const q of[-.03,.03])put(box(.006,.022,.022,s*1.524,WY0-.19,c+.52+q),'#22282b',.5,PAINT)}});
 put(box(3.1,.02,2*L2,0,F-.01,0),'#4a5154',.45,FLOOR);
 // ---- lights: flat panels, and the air vents over the aisle
 for(let k=-4.5;k<=4.5;k++)for(const s of[-1,1]){const z=k*1.795;if(Math.abs(z)>8.4)continue;const g=(w,h,d,dy)=>new THREE.BoxGeometry(w,h,d).translate(0,dy,0).rotateZ(s*.36).translate(s*1.02,yAt(1.02)-.006,z);put(g(.20,.03,.74,-.006),'#d6d8d4',.4,PAINT);put(g(.15,.014,.66,-.026),'#f4fbff',.2,TUBE)}
 for(let k=0;k<9;k++){const z=bay(k),y=yAt(.3)-.03;put(box(.34,.03,.62,.18,y,z),'#cfd2ce',.45,PAINT);for(let q=0;q<9;q++)put(new THREE.BoxGeometry(.30,.004,.05).rotateX(.6).translate(.18,y-.018,z-.26+q*.065),'#8b9494',.5,PAINT)}
 // ---- bays
 const wall=(x0,x1,y0,y1,z,c,k=PAINT)=>put(box(x1-x0,y1-y0,.035,(x0+x1)/2,(y0+y1)/2,z),c,.42,k),X0=-1.535,X1=A-.36,Y0=A+.36,TOP=F+2.12,UP=F+1.66;
 const cushion=(w,h,d,x,y,z,c=SEAT)=>put(new RoundedBoxGeometry(w,h,d,3,Math.min(h,d)*.32).translate(x,y,z),c,.36,VINYL);
 for(let k=0;k<=9;k++){const z=k?bay(k-1)+PITCH/2:bay(0)-PITCH/2;wall(X0,X1,F,TOP,z,PANEL,WOOD);wall(Y0,1.535,F,TOP,z,PANEL,WOOD);put(new THREE.CylinderGeometry(.021,.021,TOP-F,12).translate(X1+.005,(F+TOP)/2,z),STEEL,.22,METAL);put(new THREE.CylinderGeometry(.018,.018,TOP-F,12).translate(Y0-.005,(F+TOP)/2,z),STEEL,.22,METAL)}
 for(let k=0;k<9;k++){const c=bay(k),cx=(X0+X1)/2,W=X1-X0-.06;
  both(e=>{const w=c+e*PITCH/2,at=d=>w-e*d;                                  // e: which end of the bay; at(d): d metres out from its partition
   cushion(W,.11,.52,cx,F+.405,at(.34));put(box(W-.04,.05,.46,cx,F+.33,at(.33)),DARK,.5,PAINT);for(const x of[X0+.12,X1-.10])put(box(.045,.32,.045,x,F+.16,at(.52)),'#4c565a',.4,METAL);
   put(new RoundedBoxGeometry(W,.52,.085,3,.035).rotateX(e*.10).translate(cx,F+.80,at(.10)),PAD,.36,VINYL);if(!two)put(box(W-.02,.03,.10,cx,F+1.09,at(.09)),'#9aa3a4',.35,METAL);
   put(box(W,.035,.60,cx,UP,at(.32)),'#c4c6bf',.45,PAINT);cushion(W-.03,.075,.56,cx,UP+.055,at(.32));put(box(W,.07,.022,cx,UP+.01,at(.63)),STEEL,.3,METAL);for(const x of[X0+.30,X1-.12])put(rod(V(x,UP+.03,at(.61)),V(x,TOP+.42,at(.05)),.007,6),'#8b9294',.35,METAL);
   // bed linen left on some of the upper berths
   if(r()<.62){const x=X0+.24+r()*.9;put(new RoundedBoxGeometry(.42,.10,.32,3,.04).translate(x,UP+.145,at(.30)),'#eceae2',.8,PAINT);put(new RoundedBoxGeometry(.40,.05,.30,3,.022).translate(x,UP+.22,at(.30)),two?'#6d4a34':'#7a5a3c',.85,PAINT)}
   put(new THREE.CylinderGeometry(.03,.04,.05,14).translate(X0+.10,F+1.42,at(.04)),'#f4efdd',.4,PAINT);
   // steps up to the berth at the aisle end
   for(let q=0;q<4;q++)put(rod(V(X1+.045,F+.55+q*.30,at(.02)),V(X1+.045,F+.55+q*.30,at(.26)),.011,8),STEEL,.25,METAL);put(rod(V(X1+.045,F+.45,at(.26)),V(X1+.045,UP+.05,at(.26)),.012,8),STEEL,.25,METAL);
   // the pair of seats along the other wall
   cushion(.50,.10,.56,1.265,F+.41,at(.38));put(box(.47,.05,.50,1.265,F+.34,at(.36)),DARK,.5,PAINT);put(box(.045,.32,.045,1.06,F+.16,at(.58)),'#4c565a',.4,METAL);put(new RoundedBoxGeometry(.50,.56,.075,3,.032).rotateX(e*.10).translate(1.265,F+.82,at(.09)),PAD,.36,VINYL);
   if(two){const g=.30+r()*.20;put(cloth(X1+.012,Math.min(at(.03),at(g)),Math.max(at(.03),at(g)),F+.42,F+2.02,4,.020),CURT,.85,VINYL);put(cloth(Y0-.012,Math.min(at(.03),at(.22+r()*.1)),Math.max(at(.03),at(.24)),F+.42,F+2.02,4,.018),CURT,.85,VINYL)}});
  if(two)for(const x of[X1+.012,Y0-.012])put(rod(V(x,F+2.04,c-PITCH/2),V(x,F+2.04,c+PITCH/2),.009,8),STEEL,.3,METAL);
  // tables, the side upper berth, a bottle now and then
  put(new RoundedBoxGeometry(.36,.025,.46,2,.01).translate(-1.36,F+.70,c),'#d8d6cc',.35,PAINT);put(new RoundedBoxGeometry(.40,.025,.40,2,.01).translate(1.33,F+.70,c),'#d8d6cc',.35,PAINT);
  put(box(.56,.035,PITCH-.06,1.25,UP-.06,c),'#c4c6bf',.45,PAINT);cushion(.52,.075,PITCH-.10,1.25,UP-.005,c);put(box(.022,.07,PITCH-.06,Y0+.02,UP-.05,c),STEEL,.3,METAL);
  for(const [x,q]of[[-1.36,.5],[1.33,.3]])if(r()<q){const z=c+(r()-.5)*.24;put(new THREE.CylinderGeometry(.031,.031,.17,14).translate(x,F+.80,z),'#9fc3cf',.15,PAINT);put(new THREE.CylinderGeometry(.013,.029,.04,14).translate(x,F+.905,z),'#9fc3cf',.15,PAINT);put(new THREE.CylinderGeometry(.015,.015,.02,12).translate(x,F+.93,z),'#2456a0',.4,PAINT)}
  if(r()<.35)put(new THREE.BoxGeometry(.24,.012,.33).rotateY(r()).translate(-1.36,F+.72,c+.05),'#dcd8c8',.8,PAINT);
  // luggage goes under the seats here
  both(e=>{if(r()<.6)put(new RoundedBoxGeometry(.56+r()*.12,.24,.36,3,.035).translate(-.35-r()*.5,F+.13,c+e*(PITCH/2-.34)),['#24466a','#7a2f2c','#33383c','#4a6a3a','#5a3a6a'][r()*5|0],.6,VINYL)})}
 // ---- ends: a sliding door pushed back, then the lobby shared by every coach
 both(e=>{const z=e*E,pn=(a,b,y0,y1)=>put(box(b-a,y1-y0,.05,(a+b)/2,(y0+y1)/2,z),PANEL,.42,WOOD),a=A-.36,b=A+.36;pn(-1.53,a,F,2.95);pn(b,1.53,F,2.95);for(const x of[a,b])put(box(.05,2.0,.09,x,F+1.0,z),FRAME,.35,PAINT);
  const h=new THREE.Shape(),top=PR.filter(p=>p[1]>2.94);h.moveTo(-xAt(2.94),2.94);for(const p of top)h.lineTo(-p[0],p[1]);for(const p of[...top].reverse())h.lineTo(p[0],p[1]);h.lineTo(xAt(2.94),2.94);h.lineTo(b,2.94);h.lineTo(b,3.24);h.lineTo(a,3.24);h.lineTo(a,2.94);h.closePath();put(new THREE.ShapeGeometry(h).translate(0,0,z-e*.02),PANEL,.42,WOOD);put(box(.78,.07,.09,A,3.25,z),FRAME,.35,PAINT);
  put(box(.70,1.96,.03,a-.38,F+.98,z-e*.05),'#aab4b4',.35,PAINT);put(box(.40,.80,.034,a-.38,F+1.35,z-e*.05),'#1b2529',.15,PAINT);put(box(.03,.22,.05,a-.10,F+1.05,z-e*.075),STEEL,.2,METAL);
  both(s=>{put(strip(s,F,3.85,e<0?-L2:E,e<0?-E:L2),'#c3c2b8',.45,PAINT);put(box(.03,1.9,.82,s*1.53,F+.96,e*10.7),'#6e2530',.35,PAINT);put(box(.035,.46,.42,s*1.52,F+1.38,e*10.7),'#11181d',.2,PAINT)});
  put(box(3.1,2.6,.04,0,F+1.28,e*L2),'#b9b8ae',.45,PAINT);for(let y=0;y<30;y++)put(new THREE.BoxGeometry(.78,.062,.012).rotateX(.35).translate(0,F+.05+y*.064,e*(L2-.05)),'#2d2624',.5,PAINT);both(s=>put(box(.05,1.98,.07,s*.42,F+.99,e*(L2-.05)),'#5f6d74',.4,PAINT));
  put(new THREE.SphereGeometry(.05,16,12).translate(0,3.60,e*10.5),'#fff',.3,BULB);put(new THREE.CylinderGeometry(.05,.07,.08,16).translate(0,3.68,e*10.5),'#6b6f70',.4,METAL)});
 const add=m=>{m.frustumCulled=false;m.matrixAutoUpdate=false;root.add(m);return m};add(new THREE.Mesh(mergeGeometries(S),mat));
 const sg=signs(train,index,mk,{AC:A.toFixed(3)},[[-1.12,.27,.0675,3.11,.5],[-.45,.205,.0675,3.10,0]]);add(sg.mesh);
 // berth numbers where people can read them from the aisle
 {const L=[];for(let k=0;k<9;k++){L.push([X1+.028,F+1.98,bay(k)-PITCH/2+.14,1,`${k*8+1} - ${k*8+6}`]);L.push([Y0-.028,F+1.98,bay(k)-PITCH/2+.14,-1,`${k*8+7}   ${k*8+8}`])}add(plates(L,mk,{AC:A.toFixed(3)}))}
 // tinted sealed glass
 {const g=[];both(s=>{for(let k=0;k<9;k++)g.push(new THREE.PlaneGeometry(1.42,.83).rotateY(-s*Math.PI/2).translate(s*1.612,2.445,bay(k)))});const m=add(new THREE.Mesh(mergeGeometries(g),new THREE.MeshBasicMaterial({color:'#10201d',transparent:true,opacity:.30,depthWrite:false,side:THREE.DoubleSide,fog:false})));m.renderOrder=6}
 return{root,plate:sg.plate}}
