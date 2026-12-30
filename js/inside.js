// Inside a sleeper-era second-class coach: blue vinyl benches with steel grab handles, caged ceiling fans, tube lights,
// luggage racks and barred open windows. Built only after the ride has started. All light in here is worked out in the
// coach's own space: tube lights, rack shadows on the walls, and sun or sky coming through the window openings.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {U,canvas,tex} from './mat.js';
import {rng} from './route.js';
import {isAC} from './seats.js';
import {buildAC} from './acoach.js';
export const V=(x,y,z)=>new THREE.Vector3(x,y,z),F=1.27,E=9.2,L2=11.62,WY0=2.03,WY1=2.86;const PZ=1.795,AISLE=.33;
const PAINT=0,VINYL=1,FLOOR=2,METAL=3,CEIL=4,TUBE=5,BULB=6,WOOD=7;export const KIND={PAINT,VINYL,FLOOR,METAL,CEIL,TUBE,BULB,WOOD};
// one part: geometry + colour + [roughness, kind]
export const part=(g,col,ro,kind)=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);const n=g.attributes.position.count,c=new THREE.Color(col),C=new Float32Array(n*3),K=new Float32Array(n*2);for(let i=0;i<n;i++){C.set([c.r,c.g,c.b],i*3);K.set([ro,kind],i*2)}g.setAttribute('tint',new THREE.BufferAttribute(C,3));g.setAttribute('sort',new THREE.BufferAttribute(K,2));return g};
export const box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
export const rod=(a,b,r,n=10)=>{const d=V().subVectors(b,a),g=new THREE.CylinderGeometry(r,r,d.length(),n,1,true);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));const m=a.clone().add(b).multiplyScalar(.5);return g.translate(m.x,m.y,m.z)};
export const tube=(pts,r,s=20,n=10)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,false,'catmullrom',.25),s,r,n);

// inner lining, a little inside the outer body shell
export const PR=new THREE.CatmullRomCurve3([[1.54,F],[1.555,1.6],[1.56,WY0],[1.56,2.6],[1.545,WY1],[1.51,3.12],[1.44,3.34],[1.30,3.52],[1.05,3.67],[.72,3.77],[.36,3.83],[0,3.85]].map(p=>V(p[0],p[1],0)),false,'centripetal').getSpacedPoints(44).map(p=>[p.x,p.y]);PR[0]=[1.54,F];PR[44]=[0,3.85];
export const xAt=y=>{for(let i=0;i<PR.length-1;i++)if(y<=PR[i+1][1]){const t=(y-PR[i][1])/(PR[i+1][1]-PR[i][1]);return PR[i][0]+(PR[i+1][0]-PR[i][0])*t}return 0},yAt=x=>{for(let i=PR.length-1;i>20;i--)if(x<=PR[i-1][0]){const t=(x-PR[i][0])/(PR[i-1][0]-PR[i][0]);return PR[i][1]+(PR[i-1][1]-PR[i][1])*t}return 3.1};
// a strip of lining between heights y0..y1 and z0..z1 on side s
export function strip(s,y0,y1,z0,z1){const ys=[y0,...PR.map(p=>p[1]).filter(y=>y>y0+.001&&y<y1-.001),y1],P=[],N=[];
 for(let i=0;i<ys.length-1;i++){const a=[y0>=3.84?0:xAt(ys[i]),ys[i]],b=[ys[i+1]>=3.85?0:xAt(ys[i+1]),ys[i+1]],q=[[a,z0],[b,z0],[b,z1],[a,z0],[b,z1],[a,z1]],nn=k=>{const y=k[1],h=.05,x0=xAt(Math.max(F,y-h)),x1=y+h>=3.85?0:xAt(y+h),n=V(-(Math.min(y+h,3.85)-Math.max(F,y-h)),x1-x0,0).normalize();return y>=3.83?V(0,-1,0):n};
  for(const [k,z]of s>0?q:[q[0],q[2],q[1],q[3],q[5],q[4]]){P.push(s*k[0],k[1],z);const n=nn(k);N.push(s*n.x,n.y,0)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g}

const GLSL=`
uniform mat4 uBack;uniform vec3 uTube,uSky,uSunL,uSunC,uWarm;uniform float uTime,uMove,uExp,uOpen;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n2(p)*.5+n2(p*2.1+7.)*.27+n2(p*4.3+3.)*.15+n2(p*9.1)*.08;}
// how much of a window opening is clear at height y and length z
float hole(float y,float z,float soft){
#ifdef AC
 float qa=mod(z+8.70,1.98);return smoothstep(-soft,soft,qa)*smoothstep(-soft,soft,1.42-qa)*smoothstep(-soft,soft,y-2.03)*smoothstep(-soft,soft,2.86-y)*step(abs(z),8.8);
#endif
 float q=mod(z+8.75,${PZ.toFixed(3)});float w=smoothstep(-soft,soft,q-.02)*smoothstep(-soft,soft,1.28-q)*smoothstep(-soft,soft,y-${WY0.toFixed(2)})*smoothstep(-soft,soft,${WY1.toFixed(2)}-y)*step(abs(z),8.8);
 float b=1.;for(int k=0;k<5;k++)b*=1.-.9*smoothstep(.012+soft,.004,abs(y-(${(WY0+.12).toFixed(2)}+float(k)*.148)));return w*b;}`;
const VS=`attribute vec3 tint;attribute vec2 sort;varying vec3 vP,vN,vC,vW;varying vec2 vS;
#ifdef SPIN
attribute float phase;uniform float uTime;
#endif
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef SPIN
 float a=uTime*21.+phase,c=cos(a),s=sin(a);p.xz=mat2(c,s,-s,c)*p.xz;n.xz=mat2(c,s,-s,c)*n.xz;
#endif
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
 vP=p.xyz;vN=n;vC=tint;vS=sort;vec4 w=modelMatrix*p;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`varying vec3 vP,vN,vC,vW;varying vec2 vS;${GLSL}
#ifdef PLATE
uniform sampler2D tP;
#endif
#ifdef AC
#define AXV AC
#define SKYK .44
#else
#define AXV 0.
#define SKYK .62
#endif
void main(){vec3 p=vP,n=normalize(vN);float ax=abs(p.x-AXV);if(uOpen>0.&&p.x<-1.40&&p.y>1.285&&p.y<3.19&&abs(abs(p.z)-10.7)<.405)discard;vec3 eye=(uBack*vec4(cameraPosition,1.)).xyz,v=normalize(eye-p);if(dot(n,v)<0.)n=-n;float D=distance(eye,p);
 int kind=int(vS.y+.5);float ro=vS.x;vec3 c=vC;float met=0.,ao=1.,fine=smoothstep(9.,1.5,D);
 vec2 q=abs(n.y)>.7?p.xz:abs(n.x)>.7?p.zy:p.xy;
 if(kind==${TUBE}){gl_FragColor=vec4(uTube*c*2.3/uExp,.12);return;}
 if(kind==${BULB}){gl_FragColor=vec4(uWarm*c*5./uExp,.1);return;}
 // ---- worn surfaces
 float big=fb(q*1.7+float(kind)*13.),mid=fb(q*9.+3.),grit=n2(q*210.);
 if(kind==${PAINT}){c*=.86+.26*big;float chip=smoothstep(.70,.76,fb(q*vec2(6.,3.)+21.))*smoothstep(.55,.75,mid);c=mix(c,vec3(.20,.17,.15),chip*.55);c*=1.-.22*smoothstep(.62,.30,fract(q.y*.7))*n2(vec2(q.x*24.,q.y*1.2));ro+=.18*(big-.5);n=normalize(n+vec3(n2(q*14.)-.5,n2(q*14.+5.)-.5,n2(q*14.+9.)-.5)*.035*fine);}
 else if(kind==${CEIL}){float st=fb(vec2(p.x*3.,p.z*.9));c*=.66+.55*st;c=mix(c,c*vec3(.62,.60,.58),smoothstep(.45,.75,fb(p.xz*1.3+40.))*.6);
  float js=abs(mod(p.z+.45,.9)-.45);c*=1.-.42*smoothstep(.012,.003,js);vec2 rv=vec2(mod(p.x+.06,.12)-.06,js-.035);c*=1.-.35*smoothstep(.0065,.0035,length(rv))*fine;n=normalize(n+vec3(n2(p.xz*5.)-.5,0.,n2(p.xz*5.+4.)-.5)*.07);}
 else if(kind==${VINYL}){float wr=fb(q*vec2(5.,11.)+floor(p.z/.45)*3.1);c*=.88+.22*big;c=mix(c,c*1.4+.02,smoothstep(.60,.80,mid)*.18);float e=.012;float a0=fb(q*7.+floor(p.z*1.1)*5.),ax=fb((q+vec2(e,0.))*7.+floor(p.z*1.1)*5.),ay=fb((q+vec2(0.,e))*7.+floor(p.z*1.1)*5.);vec3 g=abs(n.y)>.7?vec3(a0-ax,0.,a0-ay):vec3(a0-ax,a0-ay,0.);n=normalize(n+g*1.05);n=normalize(n+vec3(grit-.5,n2(q*210.+9.)-.5,0.)*.05*fine);ro=clamp(ro+.22*(wr-.5),.16,.7);}
 else if(kind==${FLOOR}){float sp=n2(p.xz*150.);c*=.75+.45*big;c=mix(c,vec3(.42,.47,.50),smoothstep(.80,.88,sp)*.55*fine);c=mix(c,vec3(.03),smoothstep(.16,.10,sp)*.5*fine);c=mix(c,c*1.35+.012,smoothstep(.26,.0,ax)*.5*fb(p.xz*vec2(5.,1.2)));ro=mix(ro,.32,smoothstep(.45,.75,fb(p.xz*2.3))*.7);}
 else if(kind==${METAL}){met=.8;c*=.85+.35*mid;ro+=.2*(mid-.4);}
 else if(kind==${WOOD}){c*=.80+.3*big;c*=.93+.12*n2(q*vec2(3.,46.));}
#ifdef PLATE
 c=texture2D(tP,vS).rgb;kind=${PAINT};ro=.45;
#endif
 // ---- tight places get less light: under and between the benches, corners, behind the racks
 float f=p.y-${F.toFixed(2)},in1=smoothstep(${AISLE.toFixed(2)}-.06,${AISLE.toFixed(2)}+.22,ax)*step(abs(p.z),9.1);ao*=mix(1.,mix(.13,1.,smoothstep(.0,.98,f)),in1);ao*=mix(1.,.72,smoothstep(.35,.0,f)*(1.-in1));ao*=.62+.38*smoothstep(0.,.16,1.56-abs(p.x)+step(2.95,p.y));
 // ---- tube lights: the nearest four fittings on each side
 vec3 dif=vec3(0.),spe=vec3(0.);float a2=max(ro*ro,.012);a2*=a2;vec3 f0=mix(vec3(.045),c,met);float room=smoothstep(9.45,9.1,abs(p.z));
 float zc=(floor(p.z/${PZ.toFixed(3)})+.5)*${PZ.toFixed(3)};vec3 r=reflect(-v,n);
 for(int s=0;s<2;s++)for(int k=-2;k<=2;k++){float z=zc+float(k)*${PZ.toFixed(3)};if(abs(z)>8.4)continue;vec3 lp=vec3(s==0?1.02:-1.02,3.575,z);
  vec3 a=lp;a.z+=clamp(p.z-z,-.30,.30);vec3 l=a-p;float d2=dot(l,l),d=sqrt(d2);l/=d;float nl=max(dot(n,l)*.86+.14,0.);
  float sh=1.;if(p.y<2.98&&a.y>3.0){float t=(3.0-p.y)/(a.y-p.y);vec3 h=p+(a-p)*t;float hx=abs(h.x),sf=.006+.020*t*d;
#ifndef AC
  if(hx>1.02&&hx<1.52&&h.x*p.x>0.)
#else
  if(false)
#endif
  {for(int i=0;i<6;i++)sh*=1.-.80*smoothstep(sf+.016,.004,abs(hx-(1.08+float(i)*.075)));}}
  float e=sh/(d2+.10);dif+=vec3(nl*e*(l.y>-.02?1.:.35));
  // highlight from the lit length of the tube
  vec3 b=lp;b.z+=clamp(p.z+r.z*d-z,-.30,.30);vec3 m=normalize(b-p),hh=normalize(m+v);float nh=max(dot(n,hh),0.),gg=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.));vec3 fr=f0+(1.-f0)*pow(1.-max(dot(m,hh),0.),5.);spe+=fr*min(gg,26.)*max(dot(n,m),0.)*e*.10;}
 dif*=.30;
#ifdef AC
 dif*=mix(1.,.62,smoothstep(2.98,2.86,p.y)*smoothstep(.32,.6,ax)*room);
#endif
 vec3 lit=uTube*(dif+.16)*mix(.30,1.,room);spe*=uTube*room;
 // warm bulb in each vestibule
 {vec3 lp=vec3(0.,3.5,sign(p.z)*10.5),l=lp-p;float d2=dot(l,l);float seen=max(1.-room,smoothstep(.42,.25,ax)*smoothstep(3.4,.4,9.2-abs(p.z))*step(p.y,3.2));lit+=mix(uWarm,vec3(uWarm.r)*vec3(1.,.82,.62),1.-room)*max(dot(n,normalize(l))*.8+.2,0.)*seen/(d2+.55)*mix(1.1,2.3,1.-room);}
 // ---- sky light from both rows of windows, and the sun where it can reach through a window
 for(int s=0;s<2;s++){float sd=s==0?1.:-1.;vec3 l=vec3(sd*1.58,2.45,p.z)-p;float d=length(l);l/=max(d,.05);lit+=uSky*max(dot(n,l)*.8+.2,0.)*SKYK/(.35+d*d*.9)*room*(.7+.3*sin((p.z+8.75)*3.5));}
 if(uSunC.r+uSunC.g>0.02){float sx=sign(uSunL.x);float t=(sx*1.60-p.x)/uSunL.x;vec3 h=p+uSunL*t;if(t>0.&&uSunL.y>0.){float w=hole(h.y,h.z,.004+.010*t);
   float leaf=smoothstep(.40,.62,fb(vec2(h.z*.55+uMove*.21+uSunL.z*3.,h.y*.8)));w*=mix(.12,1.,leaf);lit+=uSunC*max(dot(n,uSunL),0.)*w;vec3 hh=normalize(uSunL+v);float nh=max(dot(n,hh),0.);spe+=uSunC*f0*min(a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)),20.)*w*max(dot(n,uSunL),0.)*.8;}}
 // room colour picked up in metal and glossy vinyl
 float up=r.y*.5+.5;vec3 env=(uTube*mix(vec3(.045,.055,.065),vec3(.26,.27,.28),up)*mix(.15,1.,room)+uSky*.25*smoothstep(.35,.9,abs(r.x))*room);float fre=pow(1.-max(dot(n,v),0.),5.);spe+=env*(f0+(1.-f0)*fre*(1.-ro)*.8)*(1.-ro*.65);
 vec3 o=c*(1.-met)*lit*ao+spe*mix(ao,1.,.25);gl_FragColor=vec4(max(o,0.)/uExp,1.);}`;

function buildSL(train,index,u,mk0){
 const r=rng(515),root=new THREE.Group();root.matrixAutoUpdate=false;root.visible=false;
 const mk=mk0,mat=mk({}),spin=mk({SPIN:1});
 const add=(m,static_)=>{m.frustumCulled=false;m.matrixAutoUpdate=false;root.add(m);return m};
 const BLUE='#86b4d2',FRAME='#5f8ba6',CREAM='#c9c7b0',GREY='#b7bbbc',SEAT='#447089',STEEL='#c9ccd0',DARK='#1b2024',S=[],both=f=>[-1,1].forEach(f);
 const put=(g,c,ro,k)=>S.push(part(g,c,ro,k));
 // ---- lining, windows, floor and ceiling
 const wz=k=>3.0+k*PZ-11.75;
 both(s=>{put(strip(s,F,WY0-.02,-E,E),BLUE,.42,PAINT);put(strip(s,WY1+.02,3.14,-E,E),BLUE,.42,PAINT);put(strip(s,3.14,3.85,-E,E),GREY,.55,CEIL);
  for(let k=0;k<=10;k++)put(strip(s,WY0-.02,WY1+.02,k?wz(k-1)+1.3:-E,k<10?wz(k):E),BLUE,.42,PAINT);
  for(let k=0;k<10;k++){const z0=wz(k),z=z0+.65,x=s*1.585;                       // deep frame, sill, bars and a part-lowered shutter
   for(const y of[WY0-.005,WY1+.005])put(box(.13,.045,1.36,x,y,z),FRAME,.4,PAINT);for(const q of[z0-.005,z0+1.305])put(box(.13,.86,.045,x,2.445,q),FRAME,.4,PAINT);put(box(.115,.83,.05,x,2.445,z),FRAME,.4,PAINT);
   put(box(.10,.03,1.34,s*1.51,WY0-.035,z),'#9aa3a6',.3,METAL);
   for(let b=0;b<5;b++)put(rod(V(s*1.632,WY0+.12+b*.148,z0),V(s*1.632,WY0+.12+b*.148,z0+1.3),.0095,8),'#8e979b',.38,METAL);
   for(const q of[0,1])if(r()<.42){const h=.16+r()*.34;for(let y=0;y<h;y+=.04)put(new THREE.BoxGeometry(.012,.043,.6).rotateZ(s*.5).translate(s*1.59,WY1-.03-y,z0+.33+q*.65),'#98a7ad',.45,PAINT)}
   put(box(.02,1.92,.085,s*1.545,F+.96,z0-.247),FRAME,.4,PAINT);put(box(.03,.05,.05,s*1.525,WY1+.17,z0-.247),'#8d9396',.35,METAL);put(tube([V(s*1.53,WY1+.17,z0-.247),V(s*1.47,WY1+.15,z0-.247),V(s*1.462,WY1+.19,z0-.247)],.006,8,6),STEEL,.25,METAL)}
  put(box(.025,.10,2*E,s*1.53,F+.05,0),'#2c3a42',.5,PAINT);
  // ---- luggage rack: long rods on curved brackets
  for(let i=0;i<6;i++)put(rod(V(s*(1.08+i*.075),3.0+i*.006,-E+.05),V(s*(1.08+i*.075),3.0+i*.006,E-.05),i?.0095:.015,8),'#aeb4b7',.3,METAL);
  for(let k=0;k<=10;k++){const z=-E+.10+k*(2*E-.2)/10;put(tube([V(s*1.53,2.93,z),V(s*1.3,2.965,z),V(s*1.1,2.975,z),V(s*1.055,3.02,z),V(s*1.10,3.065,z)],.013,14,8),'#7f8b92',.4,METAL);put(box(.05,.05,.05,s*1.075,3.0,z),'#8b9296',.35,METAL)}});
 put(box(3.1,.02,2*L2,0,F-.01,0),'#3d474d',.5,FLOOR);
 // ---- tube lights
 const T0=[];for(let k=-4.5;k<=4.5;k++)for(const s of[-1,1]){const z=k*PZ;if(Math.abs(z)>8.4)continue;const y=yAt(1.02)-.012,g=(w,h,d,dy)=>new THREE.BoxGeometry(w,h,d).translate(0,dy,0).rotateZ(-s*-.36).translate(s*1.02,y,z);put(g(.165,.05,.72,-.012),'#c4c8c8',.45,PAINT);put(new RoundedBoxGeometry(.125,.045,.64,3,.02).translate(0,-.05,0).rotateZ(s*.36).translate(s*1.02,y,z),'#f4fbff',.2,TUBE)}
 // ---- partitions with the way through, and the vestibules beyond
 both(e=>{const z=e*E,wall=(x0,x1,y0,y1,c,k=PAINT)=>put(box(x1-x0,y1-y0,.05,(x0+x1)/2,(y0+y1)/2,z),c,.4,k);both(s=>{const a=s<0?-1.53:.36,b=s<0?-.36:1.53;wall(a,b,F,2.95,CREAM,WOOD);put(box(.06,2.0,.09,s*.375,F+1.0,z),FRAME,.4,PAINT)});{const h=new THREE.Shape(),top=PR.filter(p=>p[1]>2.94);h.moveTo(-xAt(2.94),2.94);for(const p of top)h.lineTo(-p[0],p[1]);for(const p of [...top].reverse())h.lineTo(p[0],p[1]);h.lineTo(xAt(2.94),2.94);h.lineTo(.40,2.94);h.lineTo(.40,3.24);h.lineTo(-.40,3.24);h.lineTo(-.40,2.94);h.closePath();put(new THREE.ShapeGeometry(h).translate(0,0,z-e*.02),CREAM,.4,WOOD)}put(box(.82,.07,.09,0,3.25,z),FRAME,.4,PAINT);put(box(.36,.12,.012,.78,3.12,z-e*.031),'#a8201c',.4,PAINT);put(box(.42,.32,.012,-.86,3.10,z-e*.031),'#d9d6c6',.5,PAINT);
  both(s=>{put(strip(s,F,3.85,e<0?-L2:E,e<0?-E:L2),'#7f4a34',.45,WOOD);put(box(.03,1.9,.82,s*1.53,F+.96,e*10.7),'#274b86',.35,PAINT);put(box(.035,.46,.42,s*1.52,F+1.38,e*10.7),'#11181d',.2,PAINT)});
  put(box(3.1,2.6,.04,0,F+1.28,e*L2),'#8a5a40',.45,WOOD);for(let y=0;y<30;y++)put(new THREE.BoxGeometry(.78,.062,.012).rotateX(.35).translate(0,F+.05+y*.064,e*(L2-.05)),'#2d2624',.5,PAINT);both(s=>put(box(.05,1.98,.07,s*.42,F+.99,e*(L2-.05)),'#5f6d74',.4,PAINT));
  put(new THREE.SphereGeometry(.05,16,12).translate(0,3.60,e*10.5),'#fff',.3,BULB);put(new THREE.CylinderGeometry(.05,.07,.08,16).translate(0,3.68,e*10.5),'#6b6f70',.4,METAL)});
 // ---- things people bring, and a charging socket in every bay
 both(s=>{for(let k=0;k<10;k++){const z=wz(k);put(box(.02,.085,.13,s*1.535,WY0-.17,z-.247+.16),'#e6e6df',.4,PAINT);for(const q of[-.03,.03])put(box(.006,.022,.022,s*1.523,WY0-.17,z-.087+q),'#22282b',.5,PAINT);
  for(let q=0;q<2;q++)if(r()<.62){const w=.24+r()*.1,h=.16+r()*.09,d=.34+r()*.28,c=['#24466a','#7a2f2c','#33383c','#4a6a3a','#8a5a34','#5a3a6a'][r()*6|0],zz=z+.3+q*.8;put(new RoundedBoxGeometry(d,h,w,3,.035).rotateY(Math.PI/2+(r()-.5)*.2).translate(s*1.24,3.035+h/2,zz),c,.6,VINYL);put(tube([V(s*1.24,3.03+h,zz-.09),V(s*1.24,3.075+h,zz-.05),V(s*1.24,3.075+h,zz+.05),V(s*1.24,3.03+h,zz+.09)],.009,10,6),'#1b1f22',.6,PAINT)}
  if(r()<.34){const x=s*1.475,zz=z+.2+r()*.9,y=WY0-.02;put(new THREE.CylinderGeometry(.031,.031,.17,14).translate(x,y+.085,zz),'#9fc3cf',.15,PAINT);put(new THREE.CylinderGeometry(.013,.029,.04,14).translate(x,y+.19,zz),'#9fc3cf',.15,PAINT);put(new THREE.CylinderGeometry(.015,.015,.02,12).translate(x,y+.215,zz),'#2456a0',.4,PAINT)}
  if(r()<.22)put(new THREE.BoxGeometry(.27,.014,.38).rotateY(r()).translate(s*1.24,3.05,z+1.0),'#dcd8c8',.8,PAINT)}});
 add(new THREE.Mesh(mergeGeometries(S),mat));
 // ---- benches: they face the +z end; one mesh per row pair
 const B=[],bp=(g,c,ro,k)=>B.push(part(g,c,ro,k)),W=1.13,CX=AISLE+.03+W/2;
 both(s=>{const cx=s*CX,back=(g)=>g.rotateX(-.13).translate(cx,F+.47,-.17);
  bp(new RoundedBoxGeometry(W,.115,.47,5,.045).translate(cx,F+.425,.075),SEAT,.34,VINYL);bp(back(new RoundedBoxGeometry(W,.74,.095,6,.042).translate(0,.40,0)),SEAT,.34,VINYL);
  bp(back(new RoundedBoxGeometry(W+.022,.762,.030,4,.014).translate(0,.40,-.038)),'#0d1114',.5,PAINT);bp(back(box(W-.02,.72,.02,0,.40,-.055)),'#47667a',.4,PAINT);
  bp(box(W-.02,.05,.42,cx,F+.35,.06),DARK,.5,PAINT);
  for(const x of[AISLE+.10,1.42]){bp(box(.045,.35,.045,s*x,F+.175,.23),DARK,.45,PAINT);bp(box(.045,.35,.045,s*x,F+.175,-.13),DARK,.45,PAINT);bp(box(.045,.04,.40,s*x,F+.10,.05),DARK,.45,PAINT);bp(box(.09,.012,.09,s*x,F+.006,.23),'#3a4146',.45,PAINT)}
  // grab handle on the aisle corner
  const h=(x,y)=>V(s*x,y,0),hz=-.17-.105;bp(tube([h(AISLE+.10,F+1.13),h(AISLE+.10,F+1.24),h(AISLE+.125,F+1.305),h(AISLE+.19,F+1.335),h(AISLE+.31,F+1.335),h(AISLE+.375,F+1.305),h(AISLE+.40,F+1.24),h(AISLE+.40,F+1.13)],.0135,36,12).translate(0,0,hz),STEEL,.17,METAL);for(const x of[AISLE+.10,AISLE+.40])bp(new THREE.CylinderGeometry(.024,.026,.02,16).translate(s*x,F+1.175,hz),STEEL,.22,METAL)});
 const m=new THREE.Matrix4(),rows=[];for(let z=-8.45;z<=8.7;z+=PZ/2)rows.push(z);
 const I=add(new THREE.InstancedMesh(mergeGeometries(B),mat,rows.length));rows.forEach((z,i)=>I.setMatrixAt(i,m.makeTranslation(0,0,z)));
 // ---- ceiling fans: stem, wire cage, spinning blades
 const fans=[];for(let k=0;k<10;k++){const z=-8.05+k*PZ;fans.push([k%2?0:-.80,z,0],[k%2?0:.80,z,0]);}const seen=new Set(),FN=fans.filter(f=>{const k=f[0]+'|'+f[1];if(seen.has(k))return false;seen.add(k);return true});
 const C=[],cp=(g,c,ro,k)=>C.push(part(g,c,ro,k)),CR=.215,CH=.085;
 cp(new THREE.CylinderGeometry(.062,.062,.30,24).translate(0,.24,0),'#54707f',.38,PAINT);for(const y of[.375,.27,.13])cp(new THREE.CylinderGeometry(.078,.078,.028,24).translate(0,y,0),'#48616e',.38,PAINT);cp(new THREE.CylinderGeometry(.05,.075,.12,24).translate(0,.06,0),'#2c363c',.4,PAINT);
 for(const [y,R]of[[0,CR],[-.052,CR*.93],[-CH,CR*.70],[-CH-.012,CR*.42],[.045,CR*.80],[-CH-.014,CR*.18]])cp(new THREE.TorusGeometry(R,.0032,5,44).rotateX(Math.PI/2).translate(0,y,0),'#15191c',.42,PAINT);
 for(let k=0;k<30;k++){const a=k/30*Math.PI*2,q=(R,y)=>V(Math.cos(a)*R,y,Math.sin(a)*R);cp(tube([q(.07,.07),q(CR*.80,.045),q(CR,0),q(CR*.93,-.052),q(CR*.70,-CH),q(CR*.18,-CH-.014)],.0019,12,4),'#15191c',.42,PAINT)}
 cp(new THREE.CylinderGeometry(.036,.036,.006,20).translate(0,-CH-.017,0),'#7d868a',.3,METAL);
 const FI=add(new THREE.InstancedMesh(mergeGeometries(C),mat,FN.length)),bl=[];for(let k=0;k<3;k++)bl.push(part(new THREE.BoxGeometry(.125,.004,.085).rotateX(.42).translate(.108,-.022,0).rotateY(k*2.094),'#39434a',.35,PAINT));bl.push(part(new THREE.CylinderGeometry(.04,.04,.05,18).translate(0,-.022,0),'#22292d',.35,PAINT));
 const bg=mergeGeometries(bl),ph=new Float32Array(FN.length);bg.setAttribute('phase',new THREE.InstancedBufferAttribute(ph,1));const BI=add(new THREE.InstancedMesh(bg,spin,FN.length));
 FN.forEach(([x,z],i)=>{ph[i]=r()*6;m.makeTranslation(x,yAt(Math.abs(x))-.385,z);FI.setMatrixAt(i,m);BI.setMatrixAt(i,m)});
 // ---- seat number plates above the windows
 {const [c,g]=canvas(1024,512),P=[],N=[],Uv=[];g.fillStyle='#d8dcd8';g.fillRect(0,0,1024,512);g.textAlign='center';g.textBaseline='middle';for(let k=0;k<20;k++){const x=(k%5)*204.8,y=(k/5|0)*128;g.strokeStyle='#38454c';g.lineWidth=4;g.strokeRect(x+8,y+8,188,112);g.fillStyle='#1b2226';g.font='600 62px "Anek Latin",Arial,sans-serif';g.fillText(`${k*4+1}  ${k*4+2}`,x+102,y+68)}
  let k=0;both(s=>{for(let i=0;i<10;i++,k++){const z=wz(i)+.65,x=s*1.532,y=WY1+.13,w=.11,h=.034,u0=(k%5)/5,v0=1-((k/5|0)+1)/4,q=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];for(const [a,b]of q){P.push(x-s*b*.004,y+b*h,z+a*w);N.push(-s,0,0);Uv.push(u0+(s>0?a*.5+.5:.5-a*.5)/5,v0+(b*.5+.5)/4)}}});
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setAttribute('sort',new THREE.Float32BufferAttribute(Uv,2));G.setAttribute('tint',new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1),3));add(new THREE.Mesh(G,mk({PLATE:1},{tP:{value:tex(c,{rep:0})}})))}
 const sg=signs(train,index,mk,{},[[.78,.27,.0675,3.11,.5],[-.86,.205,.0675,3.10,0]]);add(sg.mesh);return{root,plate:sg.plate}}

// ---- the red safety plate and the coach plate over each way through
export function signs(train,index,mk,def,list){const [pc,pg]=canvas(1024,512),pt=tex(pc,{rep:0}),plate=i=>{pg.textAlign='center';pg.textBaseline='middle';pg.fillStyle='#a8201c';pg.fillRect(0,0,1024,256);pg.fillStyle='#fff';pg.font='700 66px "Anek Malayalam",sans-serif';pg.fillText('അപായച്ചങ്ങല',512,72);pg.font='700 58px "Anek Latin",Arial,sans-serif';pg.fillText('EMERGENCY: PULL CHAIN TO STOP',512,184,980);pg.fillStyle='#ece9da';pg.fillRect(0,256,1024,256);pg.strokeStyle='#5c1720';pg.lineWidth=14;pg.strokeRect(14,270,996,228);pg.fillStyle='#5c1720';pg.font='700 150px "Anek Latin",Arial,sans-serif';pg.fillText('COACH '+(train.cons[i]?.code||''),512,392,940);pt.needsUpdate=true};plate(index);
 const P=[],N=[],Uv=[];for(const e of[-1,1])for(const [x,w,h,y,v]of list)for(const [a,b]of QUAD){P.push(x+a*w,y+b*h,e*E-e*.042);N.push(0,0,-e);Uv.push(.5-a*.5*e,v+(b*.5+.5)*.5)}
 return{mesh:new THREE.Mesh(plateG(P,N,Uv),mk({...def,PLATE:1},{tP:{value:pt}})),plate}}
const QUAD=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
const plateG=(P,N,Uv)=>{const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setAttribute('sort',new THREE.Float32BufferAttribute(Uv,2));G.setAttribute('tint',new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1),3));return G};
// small number plates facing the aisle: [x, y, z, which way they look, text]
export function plates(L,mk,def){const n=5,m=Math.ceil(L.length/n),[c,g]=canvas(1024,64*m),P=[],N=[],Uv=[];g.fillStyle='#e4e6e0';g.fillRect(0,0,1024,64*m);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#1b2226';g.font='700 40px "Anek Latin",Arial,sans-serif';
 L.forEach(([x,y,z,s,t],i)=>{const u=i%n/n,v=1-((i/n|0)+1)/m;g.fillText(t,(i%n+.5)*1024/n,((i/n|0)+.54)*64);for(const [a,b]of QUAD){P.push(x,y+b*.03,z+a*.095);N.push(s,0,0);Uv.push(u+(s<0?a*.5+.5:.5-a*.5)/n,v+(b*.5+.5)/m)}});return new THREE.Mesh(plateG(P,N,Uv),mk({...def,PLATE:1},{tP:{value:tex(c,{rep:0})}}))}

// ---- one interior on show at a time, moved to whichever coach is being visited
export function buildInside(train,index){let car=train.cars[index],shown=false;const root=new THREE.Group(),kinds={};
 const u={uBack:{value:new THREE.Matrix4()},uTube:{value:new THREE.Color(1,1,1)},uSky:{value:new THREE.Color()},uSunL:{value:V(0,1,0)},uSunC:{value:new THREE.Color()},uWarm:{value:new THREE.Color(1.,.52,.2)},uTime:{value:0},uMove:{value:0},uExp:{value:1},uOpen:U.uDoor};
 const mk=(defines,extra={})=>new THREE.ShaderMaterial({uniforms:{...u,...extra},defines,vertexShader:VS,fragmentShader:FS,side:THREE.DoubleSide});
 const kind=i=>isAC(i)?i:'sl',get=i=>{const k=kind(i);if(!kinds[k]){kinds[k]=k==='sl'?buildSL(train,i,u,mk):buildAC(train,i,mk,640+i);root.add(kinds[k].root)}return kinds[k]};let now=get(index);
 const outside=[],hideable=()=>{outside.length=0;car.traverse(o=>{if(o.isMesh)outside.push(o)})};hideable();
 return{root,get car(){return car},u,index,
  // the air-conditioned coaches are built a little later, so the first ride inside does not wait for them
  build(i){const k=get(i);return k.root},
  use(i){if(train.cars[i]===car)return;const v=shown;this.show(false);car=train.cars[i];this.index=i;now=get(i);now.plate(i);hideable();this.show(v)},
  show(v){if(v===shown)return;shown=v;root.visible=v;for(const k of Object.values(kinds))k.root.visible=v&&k===now;for(const o of outside)v?o.layers.disable(0):o.layers.enable(0)},
  update(t,s,exposure,night){if(!shown)return;now.root.matrix.copy(car.matrix);now.root.matrixWorldNeedsUpdate=true;u.uBack.value.copy(car.matrix).invert();u.uTime.value=t;u.uMove.value=s;u.uExp.value=exposure;const e=exposure;
   u.uSunL.value.copy(U.uSun.value).transformDirection(u.uBack.value);u.uSunC.value.copy(U.uSunCol.value).multiplyScalar(e*(night?.25:.62));u.uSky.value.copy(U.uHaze.value).multiplyScalar(e*(night?1.4:1.75));u.uTube.value.setRGB(.93,.98,1.).multiplyScalar(night?1.02:.52)}}}
