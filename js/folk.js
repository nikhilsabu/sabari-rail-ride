// The passengers. Each has an origin, a destination, a coach, a door and a seat, and keeps them for the whole trip.
// On a platform, places are (d, x): metres along the line from the middle of the platform, and metres to the right of the track.
import * as THREE from 'three';
import * as R from './route.js';
import {STATIONS,place,at,rng,clamp,mix,ss} from './route.js';
import {U} from './mat.js';
import {MARK} from './stops.js';
import {layout} from './plans.js';
import {spot,cap,lane,pane} from './seats.js';
import {OUTFITS,PROPS,ROW,COL,POSE,pose,solve,makeMaterial,shapes} from './body.js';
const DZ=10.7,F=1.27,PH=.86,SEATS=80,PI=Math.PI;
const SIZE=[50,50,30,17,33,36,20,38,17,25,22,15,28,0],PULL=[0,1.5,1.2,.7,1.5,1.6,.8,1.7,.7,1,1,.7,1.1,2.4];
const SKINS=['#9a6a48','#8a5a3c','#7a4a30','#6f4329','#a5734f','#5e3823','#93623f'],HAIR=['#120d0a','#17110d','#1d1510','#0f0b09'];
const SHIRT=['#dfe6ee','#f0ece0','#9fb8cf','#c9b05a','#6d8f73','#b0503c','#44617f','#e6d2b4','#7c6a92','#d9dcd4','#38586a','#c98a5a'],TROUSER=['#2b3342','#33302b','#4a4238','#1f2530','#5a5348','#3c4a5c'],SILK=['#a3284a','#1f6f6a','#c4553a','#6a2f78','#2f5a3a','#c79a3a','#28508c','#d8c8a4','#8a2f3a','#b04a80'],GOLD=['#c79a3a','#d2a446','#b8862e'],BAGS=['#24466a','#7a2f2c','#33383c','#4a6a3a','#8a5a34','#5a3a6a','#a0522d'];
const hex=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]},ang=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

const clearOf=(L,d,x,m)=>L.O.every(([a,b,h,w])=>Math.abs(d-a)>h+m||Math.abs(x-b)>w+m)&&L.cams.every(([a,b,r])=>Math.hypot(d-a,x-b)>r);

export class Folk{
 constructor(scene,train,Q){this.train=train;this.Q=Q;this.light=Q.name==='light';this.k=this.light?.62:Q.name==='balanced'?.85:1;this.N=this.light?120:Q.name==='balanced'?180:230;this.far=this.light?150:230;this.nearD=this.light?8:Q.name==='balanced'?13:20;this.r=rng(90210);this.cab=4;this.kept=null;this.me=null;this.on=[];this.sets=new Map();this.uid=0;this.count={boarded:0,left:0,start:0};this.hidden=0;
  this.A=new Float32Array(ROW*this.N*4);this.tex=new THREE.DataTexture(this.A,ROW,this.N,THREE.RGBAFormat,THREE.FloatType);this.tex.needsUpdate=true;this.uCab={value:new THREE.Color()};
  const {m,d}=makeMaterial({value:this.tex},this.uCab),S=shapes(false),mk=(g,cast)=>{const who=new THREE.InstancedBufferAttribute(new Float32Array(this.N),1).setUsage(THREE.DynamicDrawUsage);g.setAttribute('who',who);const q=new THREE.InstancedMesh(g,m,this.N);q.customDepthMaterial=d;q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.castShadow=cast;q.receiveShadow=true;q.frustumCulled=false;q.count=0;scene.add(q);return q};
  this.near=S.near.map(g=>mk(g,true));this.farM=S.far.map(g=>mk(g,!this.light));this.prop={};for(const k of PROPS)this.prop[k]=mk(S.props[k],k!=='phone');this.all=[...this.near,...this.farM,...Object.values(this.prop)]}
 bind(stops){this.stops=stops;stops.busy=()=>this.busy()}
 // ---- someone new
 person(o={}){const r=this.r,pick=a=>a[r()*a.length|0],woman=o.woman??r()<.46,child=o.child||0,old=!child&&(o.old??r()<.16),pil=o.pilgrim,staff=o.staff;if(o.porter)o.woman=false;let kind=woman&&!child?(old||r()<.5?2:3):r()<(old?.75:.24)&&!child?1:0;if(child&&woman)kind=3;if(pil)kind=r()<.8?1:0;if(staff)kind=0;if(o.porter)kind=r()<.5?1:0;
  const fair=pick(SKINS),gold=pick(GOLD),c=[fair,pick(SHIRT),pick(TROUSER),old?(r()<.6?'#a8a49c':'#6d6862'):pick(HAIR),r()<.5?'#1c1714':'#5b3a22',gold,pick(BAGS)],pt=[0,0];
  if(kind===0){const q=r();pt[0]=q<.34?0:q<.62?1:q<.86?2:0;c[5]=pick(['#7088a0','#8a5a2a','#3c4a5c','#b0503c'])}
  if(kind===1){const q=r();if(q<.62){c[2]='#efe9da';pt[1]=4}else{c[2]=pick(['#3c5a7a','#6a7a4a','#8a4a3a']);pt[1]=1;c[5]='#e6dcc4'}}
  if(kind===2){const kas=r()<.24;c[2]=kas?'#efe6d2':pick(SILK);c[1]=kas?pick(['#7a1f2e','#2f5a3a','#26406e','#c79a3a']):pick(SILK);pt[1]=r()<.7?4:3;c[5]=kas?gold:(r()<.6?gold:pick(SILK))}
  if(kind===3){c[1]=pick(SILK);pt[0]=r()<.55?3:r()<.5?0:1;c[2]=pick(['#e8e2d0','#2b2f4a','#1f2530','#d8c8a4']);c[5]=pick(['#f0d8a0','#e6b23a','#efe6d2','#d98a9a'])}
  const props=[];let hand=null;
  if(pil){c[1]=r()<.45?c[0]:'#16171c';c[2]=r()<.8?'#15161a':'#7a3a16';pt[0]=pt[1]=0;c[4]=c[0];if(r()<.8){props.push('irumudi');c[6]=r()<.7?'#d8c9a0':'#8c2a22'}}
  else if(o.porter){c[1]='#b3261e';c[2]=r()<.5?'#2b2f3a':'#efe9da';pt[0]=pt[1]=0;c[6]=pick(BAGS);props.push('load')}
  else if(staff){c[1]='#f1efe6';c[2]='#1b1f28';pt[0]=0;c[6]='#1b2438';c[5]='#1f7a3c';c[0]=pick(SKINS);props.push('cap')}
  else if(!child){const q=r();if(!old&&kind!==1&&kind!==2&&q<.40)props.push('backpack');else if(q<.62)hand='trolley';else if(q<.78)hand='duffel';else if(kind>1)props.push('sidebag')}
  const h=child?mix(.60,.80,child):(woman?mix(.89,.98,r()):mix(.95,1.06,r()))*(old?.975:1),face=staff?0:child?1:woman?(r()<.6?3:4):pil?(r()<.75?2:0):old?(r()<.5?5:0):r()<.55?0:1;
  const q=pose({}),p={id:++this.uid,kind,col:c.map(hex),pt,face,h,g:h*(child?.98:mix(.90,1.14,r())*(old?1.03:1)),head:child?1.24-.14*child:1,old,child,staff,porter:!!o.porter,pil,props,hand,sp:(old?.82:child?1.0:mix(1.08,1.42,r())),tw:r()*50,mood:'stand',q,want:q,d:0,x:0,th:PI/2,v:0,g0:0,f:r()*6,path:[],hx:r()<.12?1:0,...o.more};return p}
 dest(i,pil){if(pil)return 13;let w=0;for(let k=i+1;k<14;k++)w+=PULL[k]*(k-i<3?1:.8);let q=this.r()*w;for(let k=i+1;k<14;k++){q-=PULL[k]*(k-i<3?1:.8);if(q<=0)return k}return 13}
 seat(p){const c=this.r()*6|0;for(let n=0;n<6;n++){const k=(c+n)%6+1;const s=this.free(k);if(s>=0){p.coach=k;p.seat=s;return true}}return false}
 free(k){const used=new Set(this.on.filter(p=>p.coach===k).map(p=>p.seat));for(const L of this.sets.values())for(const p of L.P)if(p.coach===k&&p.state!=='gone')used.add(p.seat);if(this.kept&&this.kept[0]===k)used.add(this.kept[1]);const a=[];for(let s=0;s<cap(k);s++){if(used.has(s))continue;if(k===4){const [x,z]=spot(s,k);if(x>0&&z>-2.2&&z<1.0)continue}a.push(s)}return a.length?a[this.r()*a.length|0]:-1}
 // ---- the train's load before station i, when the ride starts there
 reset(i){this.on=[];for(const k of[...this.sets.keys()])this.sets.delete(k);this.count={boarded:0,left:0,start:0};const n=(i?170:46)*this.k|0;for(let a=0;a<n;a++){const pil=this.r()<.05+.012*i,p=this.person({pilgrim:pil});p.origin=i?this.r()*i|0:0;p.dest=i?Math.max(i,this.dest(i-1,pil)):this.dest(0,pil);p.state='seated';if(this.seat(p)){this.sit(p);this.on.push(p)}}this.count.start=this.on.length}
 sitting(i,d,x){const T=this.sets.get(i);return!!T&&T.P.some(p=>p.bench&&!p.path.length&&Math.hypot(p.d-d,p.x-x)<.4)}
 // the camera or the visitor goes to another coach: whoever was on their feet in the old one is taken to have sat down
 visit(c){if(c===this.cab)return;for(const p of this.on)if(p.coach===this.cab&&p.state!=='seated')this.sit(p);this.cab=c}
 sit(p){p.state='seated';[p.x,p.z,p.sd]=spot(p.seat,p.coach);p.mood=this.r()<.22?'doze':this.r()<.4?'sitphone':this.r()<.5?'gaze':'sit';p.v=0;p.path=[]}
 door(k,e){const C=this.train.cons[k];return MARK-C.c-e*DZ}
 // ---- fill a platform; only ever done while it is far away or behind the fade
 ensure(i,S){if(this.sets.has(i))return this.sets.get(i);const t=STATIONS[i],L=layout(t),r=this.r,P=[],T={i,t,L,P,late:[],Q:Array.from({length:12},()=>[]),out:Array.from({length:12},()=>[]),last:[]};this.sets.set(i,T);
  const time={night:.72,morning:1.1,dusk:1.1,noon:.95,monsoon:.9}[S.light]||1,n=Math.round(SIZE[i]*this.k*time),seats=[...L.bench].sort(()=>r()-.5);
  const stand=(p,d0,x0,w=4.5)=>{for(let k=0;k<60;k++){const d=d0+(r()-.5)*2*w*(1+k/30),x=x0??(r()<.78?mix(-3.4,-5.4,r()):mix(-7.9,-9.0,r()));if(d<-88||d>92||!clearOf(L,d,x,.42)||P.some(q=>Math.hypot(q.d-d,q.x-x)<.72))continue;p.d=d;p.x=x;return true}return false};
  const add=(p,dest)=>{p.origin=i;p.dest=dest;if(!this.seat(p))return null;p.e=r()<.5?-1:1;p.k=p.coach*2+(p.e>0?1:0)-2;p.state='idle';P.push(p);return p};
  for(let a=0;a<n;a++){const pil=r()<.06+.02*i,old=r()<.16,p=this.person({pilgrim:pil,old:pil?false:old});if(!add(p,this.dest(i,pil)))break;const D=this.door(p.coach,p.e);
   if(seats.length&&(old||r()<.3)&&!pil){seats.sort((u,v)=>Math.abs(u[0]-D)-Math.abs(v[0]-D));const b=seats.shift();p.d=b[0];p.x=b[1];p.bench=b[2];p.mood=r()<.4?'sitphone':'sit';p.th=PI/2;continue}
   if(!stand(p,D)){P.pop();continue}p.th=PI/2+(r()-.5)*1.1;const q=r();p.mood=p.hand?'stand':q<.34?'phone':q<.46?'watch':'stand';
   // a friend to talk to, or a child in tow
   if(a+1<n&&r()<.34){const kid=r()<.3&&!pil,b=this.person(kid?{child:r()}:{pilgrim:pil});b.origin=i;if(add(b,p.dest)){b.coach=p.coach;const s=this.free(p.coach);if(s>=0)b.seat=s;b.e=p.e;b.k=p.k;const a0=r()*6.28;let ok=false;for(let z=0;z<12&&!ok;z++){const an=a0+z*.52;b.d=p.d+Math.cos(an)*(kid?.55:.85);b.x=p.x+Math.sin(an)*(kid?.55:.85);ok=b.x<-3.1&&b.x>-9.4&&clearOf(L,b.d,b.x,.35)&&!P.some(q=>q!==b&&q!==p&&Math.hypot(q.d-b.d,q.x-b.x)<.6)}if(ok){a++;const u=Math.atan2(b.x-p.x,b.d-p.d);if(!kid){p.th=u;b.th=u+PI;if(!p.hand)p.mood='talk';b.mood=b.hand?'stand':'talk'}else b.th=PI/2}else P.splice(P.indexOf(b),1)}}}
  // station staff with the flag, and people who came to say goodbye or to meet someone
  const m=this.person({staff:1,woman:false});m.d=76.5;m.x=-3.7;m.state='stay';m.th=PI/2;P.push(m);
  for(let a=0,z=Math.round((i===13?7:4)*this.k);a<z;a++){const p=this.person({pilgrim:false});p.hand=null;p.props=p.props.filter(q=>q!=='backpack');p.state='stay';p.see=1;const D=this.door(1+(r()*6|0),r()<.5?-1:1);if(stand(p,D,null,3))P.push(p)}
  // porters go back and forth between the building and the train
  for(let a=0;a<t.plan.size;a++){const p=this.person({porter:1,woman:false,old:false});p.state='stay';p.hand=null;if(stand(p,L.way[0][0]+(a?22:-14),-5.2,4))P.push(p)}
  // a few come in late, from the building
  for(const p of P.filter(p=>p.state==='idle'&&!p.bench&&p.mood!=='talk'&&!p.child&&Math.abs(p.d-L.way[0][0])<30&&S.s<t.s-60).slice(0,Math.round(5*this.k)))T.late.push([p,p.d,p.x,150+r()*420]);for(const [p]of T.late){p.state='away';[p.d,p.x]=L.way.at(-1)}
  this.trade?.stock(T);
  return T}
 busy(){if(this.me?.inDoor)return 2;const T=this.sets.get(this.stops.i);if(!T)return 0;let b=0;for(const p of T.P){if(p.state==='board'||p.state==='alight'&&p.x>-2.5)return 2;if(p.state==='queue'&&(p.ready||Math.abs(p.d-this.door(p.coach,p.e))<9))b=1}for(const q of T.out)if(q.length)return 2;return b}
 // ---- one step of the clock
 step(dt,S){const st=this.stops,i=st.i,t=STATIONS[i];
  if(Math.abs(S.s-t.s)<1250)this.ensure(i,S);for(const [k,T]of this.sets)if(Math.abs(S.s-T.t.s)>1500)this.sets.delete(k);
  for(const T of this.sets.values())this.platform(T,dt,S,st);
  this.trade?.step(dt,S);
  if((this.tick=(this.tick||0)+dt)>.6&&this.seatTex){this.tick=0;this.seats(this.seatTex)}
  // inside the coach the camera can visit
  for(const p of this.on){p.t=(p.t||0)+dt;if(p.coach!==this.cab)continue;if(p.state==='seated'&&p.dest<=i&&st.calls&&st.d<230&&st.d>-1&&i<=13&&!st.standing){p.state='aisle';{const A=lane(p.coach);p.e2=(p.z<0?-1:1)*(9.75+this.r()*.5);p.path=A?[[p.x,p.z+.34*p.sd],[A,p.z+.34*p.sd],[A,Math.sign(p.e2)*9.3],[0,Math.sign(p.e2)*10.3]]:[[0,p.z+.30],[0,p.e2]]};p.hold=1}this.aisle(p,dt)}}
 aisle(p,dt){if(p.state==='aisle'||p.state==='toSeat'){const g=p.path[0];if(!g){if(p.state==='toSeat'){this.sit(p)}else p.v=0;p.g0+=((p.v>.05?1:0)-p.g0)*Math.min(1,dt*6);return}
   let vx=g[0]-p.x,vz=g[1]-p.z,l=Math.hypot(vx,vz);if(l<.10){p.path.shift();return}let v=.85;for(const q of this.on)if(q!==p&&q.coach===this.cab&&q.state!=='seated'&&Math.abs(q.x-lane(q.coach,q.z))<.4&&Math.abs(p.x-lane(p.coach,p.z))<.4){const a=q.z-p.z;if(Math.sign(a)===Math.sign(vz)&&Math.abs(a)<.62&&(q.state===p.state||q.id<p.id))v=0}const me=this.me;if(me?.on&&me.inside&&me.coach===p.coach&&me.seat===null&&(p.block||0)<2.5){const a=me.z-p.z;if(Math.sign(a)===Math.sign(vz)&&Math.abs(a)<.75){v=0;p.block=(p.block||0)+dt}}
   p.v+=(v-p.v)*Math.min(1,dt*5);const m=Math.min(l,p.v*dt);p.x+=vx/l*m;p.z+=vz/l*m;p.th+=ang(p.th,Math.atan2(vx,-vz))*Math.min(1,dt*7);p.f+=p.v*dt*4.9/p.h;p.g0+=(clamp(p.v/1.15)-p.g0)*Math.min(1,dt*6)}}
 platform(T,dt,S,st){const {L,P,t}=T,here=st.i===T.i,d=here?st.d:-1e3,near=here&&st.calls&&(/ALIGN/.test(st.state)||/BRAKING/.test(st.state)&&d<170||st.standing),W=L.way,r=this.r;
  for(let a=T.late.length-1;a>=0;a--){const [p,pd,px,when]=T.late[a];if(here&&(d<when||st.standing)&&d>-5){p.state='idle';p.path=[...W].reverse().slice(1).map(q=>[...q]);p.path.push([pd,W[0][1]],[pd,px]);T.late.splice(a,1)}}
  // people inside make ready, one list for each door
  if(here&&st.state==='DOORS_OPENING'&&!T.called||here&&st.open&&!T.called){T.called=1;for(const p of this.on.filter(p=>p.dest<=T.i)){p.e=p.coach===this.cab?(p.z<0?-1:1):r()<.5?-1:1;T.out[p.coach*2+(p.e>0?1:0)-2].push(p)}for(const q of T.out)q.sort((a,b)=>a.coach===this.cab?Math.abs(b.z)-Math.abs(a.z):0)}
  if(here&&st.open)for(let k=0;k<12;k++){const q=T.out[k],l=T.last[k],D=this.door((k>>1)+1,k&1?1:-1),e=k&1?1:-1;
   if(q.length&&(!l||l.state!=='alight'||l.x<-2.15)){const p=q[0];if(p.coach===this.cab&&p.state==='aisle'&&Math.abs(p.z)<9.3){p.wait=(p.wait||0)+dt;if(p.wait<9)continue}q.shift();this.on.splice(this.on.indexOf(p),1);this.count.left++;p.state='alight';p.d=D+e*1.22;p.x=-.12;p.v=.7;p.th=-PI/2;const lane=mix(-3.3,-4.6,r());p.path=[[D+e*.55,-.25],[D,-.85],[D,-1.7],[D-(r()-.5)*.3,-2.75],[D+(W[0][0]>D?.8:-.8),lane],[W[0][0]+(r()-.5)*.7,lane],...W.map(a=>[a[0]+(r()-.5)*.35,a[1]])];p.ghost=4;p.mood='stand';p.bench=null;P.push(p);T.last[k]=p;continue}
   // then those waiting, one at a time
   if(!q.length&&!st.exiting&&!st.hurry&&(!l||!/board|alight/.test(l.state)||l.x<-2.6||l.state==='board'&&l.x>-.75)){const n=T.Q[k].find(p=>p.state==='queue'&&p.ready&&(!l||l!==p));if(n&&!(l&&l.state==='alight'&&l.x>-2.9)){T.Q[k].splice(T.Q[k].indexOf(n),1);T.Q[k].forEach((p,j)=>this.slot(T,p,j));n.state='board';n.ghost=9;n.path=[[D,-2.5],[D,-1.75],[D,-.85],[D+e*.5,-.3],[D+e*1.3,-.12]];T.last[k]=n}}}
  for(const p of P){if(p.state==='gone'||p.state==='away')continue;if(p.seller)this.trade.platform(p,dt,T,near);if(p.porter)this.porter(p,dt,T);
   if(near&&p.state==='idle'&&(p.go===undefined?(p.go=r()*(p.old?1:5)):(p.go-=dt)<0)){p.state='queue';p.bench=null;p.ready=false;const q=T.Q[p.k];q.push(p);this.slot(T,p,q.length-1)}
   if(p.see&&here&&st.i===T.i&&st.state==='ACCELERATING')p.wave=1;if(p.see&&!here&&p.state==='stay'&&(p.go2=(p.go2??r()*9)-dt)<0){p.state='leave';p.wave=0;p.path=[[W[0][0]+(r()-.5)*.7,p.x>-6?p.x:-5.2],...W.map(a=>[...a])]}
   if(!here&&p.state==='queue'){p.state='idle';p.mood='stand';p.path=[]}
   this.move(p,dt,T);
   if(!p.path.length){if(p.state==='queue'){if(!p.ready){p.ready=true}p.face=p.face0??p.face}else if(p.state==='board'){p.state='in';p.origin=T.i;this.count.boarded++;if(p.coach===this.cab){const [x,z,w]=spot(p.seat,this.cab),A=lane(this.cab);p.z=MARK-this.train.cons[this.cab].c-p.d;p.x=-.1;p.state='toSeat';p.path=A?[[A,Math.sign(p.z)*9.4],[A,z+.36*w],[x,z+.34*w]]:[[0,Math.sign(p.z)*9.5],[0,z+.36],[x,z+.30]]}else this.sit(p);this.on.push(p);P[P.indexOf(p)]={state:'gone'}}else if(p.state==='alight'||p.state==='leave')p.state='gone'}}
  if(P.some(p=>p.state==='gone')){T.P=P.filter(p=>p.state!=='gone')}}
 porter(p,dt,T){if(p.path.length||(p.rest=(p.rest??this.r()*14)-dt)>0)return;const W=T.L.way,r=this.r;if(p.out){p.out=0;p.props=[];p.rest=5+r()*9;p.path=[[W[0][0],-5.2],...W.slice(0,2).map(a=>[a[0]+(r()-.5)*.4,a[1]])]}else{p.out=1;p.props=['load'];p.rest=7+r()*12;p.path=[[W[0][0],-5.2],[clamp(this.door(1+(r()*6|0),r()<.5?-1:1)+2.2,-60,72),-5.3+r()*.4]]}}
 // queues stand either side of a door and leave the middle free
 slot(T,p,j){const D=this.door(p.coach,p.e),s=j%2?1:-1,row=j>>1;let d=D+s*1.0,x=-2.8-row*.74;for(let k=0;k<6&&!clearOf(T.L,d,x,.25);k++)x-=.3;const far=Math.abs(d-p.d)>5;p.path=far?[[d+Math.sign(p.d-d)*1.2,clamp(p.x,-5.4,-4.0)],[d,x]]:[[d,x]];if(p.x<-6)p.path.unshift([p.d>0?p.d+1.6:p.d+1.6,-5.2]);p.ready=false;p.aim=Math.atan2(-1.6-x,D-d)}
 move(p,dt,T){p.t=(p.t||0)+dt;const g=p.path[0];let v=0;if(g){let a=g[0]-p.d,b=g[1]-p.x,l=Math.hypot(a,b)||1e-6;const lastOne=p.path.length===1;if(l<(p.ghost>0?.10:lastOne?.12:.45)){p.path.shift();if(p.ghost>0)p.ghost--;if(lastOne)p.v*=.3}
   else{a/=l;b/=l;v=p.sp*(p.ghost>0?.72:1);if(lastOne)v*=clamp(l/.7,.25,1);
    if(!(p.ghost>0)){let sa=0,sb=0;const me=this.me,near=me?.on&&!me.inside&&me.i===T.i?[...T.P,me]:T.P;for(const q of near){if(q===p||q.state==='gone'||q.state==='away')continue;const u=p.d-q.d,w=p.x-q.x,m=Math.hypot(u,w);if(m>.95||m<1e-4)continue;const k=(.95-m)/.95*(q.v>.2?1.1:1.6);sa+=u/m*k;sb+=w/m*k;if(q.v<.2&&(u*a+w*b)<0){const sd=Math.sign(a*w-b*u)||1;sa+=-b*sd*k*.9;sb+=a*sd*k*.9}}
     for(const [od,ox,hd,hx]of T.L.O){const u=p.d-od,w=p.x-ox,eu=Math.max(Math.abs(u)-hd,0)*Math.sign(u),ew=Math.max(Math.abs(w)-hx,0)*Math.sign(w),m=Math.hypot(eu,ew);if(m>.55)continue;const k=(.55-m)/.55*2.4,nu=m>.01?eu/m:(hd-Math.abs(u)<hx-Math.abs(w)?Math.sign(u):0),nw=m>.01?ew/m:(nu?0:Math.sign(w)||1);sa+=nu*k;sb+=nw*k;if(nu*a+nw*b<0){const sd=Math.sign((g[0]-od)*-nw+(g[1]-ox)*nu)||1;sa+=-nw*sd*k*.8;sb+=nu*sd*k*.8}}
     const k=p.squeeze>0?.25:1;a+=sa*k;b+=sb*k;if(p.x+b*.3>-2.45&&b>0)b=0;const n=Math.hypot(a,b)||1;v*=clamp(n,.35,1.05);a/=n;b/=n;
     // someone boxed in may squeeze past after a moment
     p.squeeze=(p.squeeze||0)-dt;p.chk=(p.chk||0)+dt;if(p.chk>1.6){if(Math.hypot(p.d-(p.cd??p.d+9),p.x-(p.cx??0))<.35)p.squeeze=2.2;p.cd=p.d;p.cx=p.x;p.chk=0}}
    p.v+=(v-p.v)*Math.min(1,dt*5);const m=Math.min(l,p.v*dt);p.d+=a*m;p.x+=b*m;if(p.v>.12)p.th+=ang(p.th,Math.atan2(b,a))*Math.min(1,dt*(p.ghost>0?7:5))}}
  if(!g){p.v+=(0-p.v)*Math.min(1,dt*8);if(p.state==='queue'&&p.aim!==undefined)p.th+=ang(p.th,p.aim)*Math.min(1,dt*3)}
  p.f+=p.v*dt*4.9/p.h;p.g0+=(clamp(p.v/1.15)-p.g0)*Math.min(1,dt*7)}
 // ---- how somebody holds themselves just now
 posture(p,S){const q=this.stance(p,S);if(this.trade&&(p.seller||p.deal||p.item))this.trade.pose(p,q,Math.sin,S.t+p.tw);return q}
 stance(p,S){const t=S.t+p.tw,q={...pose({})},st=this.stops,s=Math.sin,w=s(t*.55)*.5+s(t*.23+2)*.5,walking=p.g0>.25,seated=p.state==='seated'||p.bench&&!p.path.length;q.sr=w*.022;q.hy=s(t*.31)*.28*s(t*.13+1);q.sp=.012*s(t*1.7)+(p.old?.17:0);q.hr=w*.03;
  if(p.staff){q.lp=-.35;q.lf=.9;q.lt=.5;if(/SIGNAL|ACCEL/.test(st.state)&&!p.gone){q.ro=.25;q.rp=2.0+.05*s(t*3);q.rf=.15;q.hy=0}}
  if(p.pil&&p.props.length&&!seated){q.rp=2.55;q.rf=.75;q.ro=.12;q.hy*=.3;q.hr=0}
  if(p.porter&&p.props.length&&!seated){q.rp=2.5;q.rf=.72;q.ro=.16;q.hy*=.2;q.hr=0}
  if(p.um){q.rp=.50;q.rf=1.72;q.rt=.10;q.ro=.02}
  if(p.hand){q.rf=.06;q.rp=.03;q.ro=.13}
  if(seated){q.sit=1;q.tl=1.50;q.tr=1.50;q.kl=1.50+.06*w;q.kr=1.50-.05*w;q.ol=.05;q.or=.05;q.lp=q.rp=.48;q.lf=q.rf=.72;q.lt=-.24;q.rt=.24;q.lo=q.ro=0;q.sp=-.06+(p.old?.12:0);
   if(p.mood==='sitphone'){q.lp=.42;q.lf=1.35;q.lt=-.4;q.hp=.42;q.hy=0}else if(p.mood==='doze'){q.hp=.40+.03*s(t*.9);q.hr=.26;q.hy=.1;q.sp=-.02}else if(p.mood==='gaze'){q.hy=(p.x>0?-.9:.9)*(p.state==='seated'?-(p.sd||1):1);q.hp=.03}return q}
  if(walking)return q;const c=t%13;
  if(p.wave){q.rp=2.5;q.ro=.35;q.rf=.45+.38*s(t*6.5);q.hy=.5}
  else if(p.mood==='phone'&&p.state==='idle'){q.lp=.30;q.lf=1.55;q.lt=-.45;q.lo=.05;q.hp=.42;q.hy=0}
  else if(p.mood==='talk'&&p.state==='idle'){const a=ss(-.2,.6,s(t*.42+p.id));q.rp=.18+a*(.22+.12*s(t*2.9));q.rf=.35+a*(.95+.28*s(t*3.7));q.rt=.25*a;q.hy=.08*s(t*1.1);q.hp=.05*s(t*2.3)*a}
  else if(p.mood==='watch'&&c<2.6){q.lp=.55;q.lf=1.62;q.lt=-.85;q.hp=.40}
  // heads turn to the train as it comes in
  if(!p.wave&&p.state!=='alight'&&p.mood!=='phone'&&st.calls&&st.d<420&&st.d>6&&p.mood!=='talk')q.hy=clamp(ang(p.th,Math.atan2(1.7,-9)),-1.05,1.05)*-1*-1;
  if(st.standing&&p.state==='idle'&&!p.child&&p.hand===null&&p.mood==='stand'&&c>9){q.lp=-.25;q.rp=-.25;q.lf=q.rf=.9;q.lt=.5;q.rt=-.5}
  return q}
 // ---- put the visible ones on the graphics chip
 draw(cam,S,cabin,exposure){const st=this.stops,cin=S.c?.in,V=cam.position,dir=this.dir||(this.dir=new THREE.Vector3());cam.getWorldDirection(dir);const dt=clamp(S.t-(this.pt??S.t),0,.1);this.pt=S.t;const L=[],o={},night=U.uNight.value,me=this.me;this.wet=U.uRain.value>.3;
  if(cin&&cabin)this.uCab.value.copy(cabin.u.uTube.value).multiplyScalar(1.15/exposure);else this.uCab.value.setRGB(...(night?[.62,.44,.24]:[.20,.19,.17]));
  for(const T of this.sets.values()){const s0=T.t.s,mine=me?.on&&!me.inside&&me.i===T.i&&me.behind;for(const p of mine?[...T.P,this.body(me)]:T.P){p.roof=T.t.plan.can.slice(1);if(p.state==='away'||p.state==='gone')continue;at(s0+p.d,o);const y=p.x>-2.1?mix(PH,1.121,ss(-2.05,-1.68,p.x)):PH,X=o.x+o.rx*p.x,Y=o.y+y,Z=o.z+o.rz*p.x,a=X-V.x,b=Z-V.z,D=Math.hypot(a,Y+1-V.y,b);if(D>this.far||D<.45||D>14&&a*dir.x+b*dir.z<-6)continue;const c=Math.cos(p.th),e=Math.sin(p.th);p.wx=[X,Y,Z,o.tx*c+o.rx*e,o.tz*c+o.rz*e];L.push([D,p,X,Y,Z,o.tx*c+o.rx*e,o.tz*c+o.rz*e,null,ss(-1.95,-1.35,p.x)])}}
  if(cin&&cabin){const M=this.train.cars[this.cab].matrix,v=this.v3||(this.v3=new THREE.Vector3());for(const p of[...this.on,...(this.trade?this.trade.riders:[])]){if(p.coach!==this.cab)continue;v.set(p.x,F+1,p.z).applyMatrix4(M);const D=v.distanceTo(V);if(D<.62)continue;v.set(p.x,F,p.z).applyMatrix4(M);const vx=v.x,vy=v.y,vz=v.z;v.set(p.state==='seated'?0:Math.sin(p.th),0,p.state==='seated'?(p.sd||1):-Math.cos(p.th)).transformDirection(M);p.wx=[vx,vy,vz,v.x,v.z];L.push([D,p,0,0,0,0,0,M,1])}}
  L.sort((a,b)=>a[0]-b[0]);if(L.length>this.N){this.hidden=L.length-this.N;L.length=this.N}for(const q of this.all)q.count=0;
  const A=this.A,m=this.m4||(this.m4=new THREE.Matrix4()),k=1-Math.exp(-dt*6.5);
  const put=(q,row,mm)=>{const n=q.count++;q.instanceMatrix.array.set(mm.elements,n*16);q.geometry.attributes.who.array[n]=row};
  this.frame=(this.frame||0)+1;L.forEach(([D,p,X,Y,Z,fx,fz,M,ins],row)=>{p.wd=D;p.seenAt=this.frame;p.um=!M&&this.wet&&!p.child&&!p.pil&&!p.staff&&!p.porter&&!p.seller&&!p.hand&&!p.item&&!p.bench&&p.x<-2.2&&!(p.d>p.roof[0]&&p.d<p.roof[1])&&p.x>-10.9;const w=this.posture(p,S),first=!p.live;p.live=1;for(const j of POSE)p.q[j]=first?w[j]:p.q[j]+(w[j]-p.q[j])*k;
   const seat=M?.48:p.bench||.46;solve(p.q,p.g0*(1-p.q.sit),p.f,A,row*ROW*4,{seat:(seat)/p.h,head:p.head,stride:p.kind===1||p.kind===2?.86:1,prop:p.q.sit>.5?null:p.hand,holdR:!!p.um||p.porter&&p.props.length>0||!!p.hand||!!p.item||!!p.seller||p.pil&&p.props.length>0,arm:p.seller?.25:1});
   const b=(row*ROW+COL)*4;for(let c=0;c<7;c++){A[b+c*4]=p.col[c][0];A[b+c*4+1]=p.col[c][1];A[b+c*4+2]=p.col[c][2]}A[b+3]=ins;A[b+7]=p.pt[0];A[b+11]=p.pt[1];A[b+23]=p.face;
   const G=p.g,H=p.h;if(M){const c=Math.cos(p.th),e=Math.sin(p.th),th=p.state==='seated'?(p.sd<0?PI:0):Math.atan2(e,-c),C=Math.cos(th),E=Math.sin(th);m.set(C*G,0,E*G,p.x,0,H,0,F,-E*G,0,C*G,p.z-(p.state==='seated'?.02*(p.sd||1):0),0,0,0,1).premultiply(M)}else m.set(fz*G,0,fx*G,X,0,H,0,Y,-fx*G,0,fz*G,Z,0,0,0,1);
   put((D<this.nearD?this.near:this.farM)[p.kind],row,m);if(D<70){for(const n of p.props)if(!(p.q.sit>.5&&n==='backpack'))put(this.prop[n],row,m);if(p.um&&p.q.rf>1.2)put(this.prop.umbrella,row,m);if(p.hand&&p.q.sit<.5)put(this.prop[p.hand],row,m);if(D<22&&(p.mood==='phone'&&p.state==='idle'&&p.g0<.3||p.mood==='sitphone'&&p.q.sit>.5))put(this.prop.phone,row,m);if(p.staff)put(this.prop.flag,row,m);if(this.trade&&D<34)for(const n of this.trade.extras(p))put(this.prop[n],row,m)}});
  this.tex.needsUpdate=true;for(const q of this.all)if(q.count){for(const a of[q.instanceMatrix,q.geometry.attributes.who]){a.clearUpdateRanges();a.addUpdateRange(0,q.count*a.itemSize);a.needsUpdate=true}}}
 // the visitor, when seen from behind
 body(w){const b=w.body||(w.body=Object.assign(this.person({woman:false,old:false}),{state:'me',hand:null,props:['backpack']}));b.d=w.d;b.x=w.x;b.th=w.th;b.g0=clamp(w.v/1.15);b.f=w.bob/4.3*4.9/b.h;b.bench=w.bench?w.bench[2]:null;b.mood='stand';return b}
 // who sits where, for the windows seen from outside: one texel a seat, shirt colour, and skin shade in alpha
 seats(t){const a=t.image.data;a.fill(0);for(const p of this.on){if(p.state!=='seated')continue;const k=(p.coach*SEATS+pane(p.seat,p.coach))*4,c=p.col[1],q=v=>Math.round(255*Math.sqrt(v));a[k]=q(c[0]);a[k+1]=q(c[1]);a[k+2]=q(c[2]);a[k+3]=p.old?120:255}t.needsUpdate=true}
 get aboard(){return this.on.length}}
