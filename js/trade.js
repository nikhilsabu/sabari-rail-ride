// Tea and snacks. Sellers work the platforms and walk through the coach being visited; passengers buy for themselves,
// and a visitor can buy too, with play money. Prices are made up for the ride.
import * as THREE from 'three';
import {things} from './plans.js';
import {lane} from './seats.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {std} from './mat.js';
import {clamp,mix,ss,rng} from './route.js';
const PI=Math.PI,$=i=>document.getElementById(i),ang=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const ITEMS=[
 {id:'chaya',en:'Chaya',note:'Milk tea',ml:'ചായ',rs:12,by:'tea',use:'Sip',n:5,hot:1},
 {id:'coffee',en:'Coffee',note:'With milk',ml:'കാപ്പി',rs:15,by:'tea',use:'Sip',n:5,hot:1},
 {id:'pazhampori',en:'Pazhampori',note:'Banana fritter',ml:'പഴംപൊരി',rs:15,by:'snack',use:'Eat',n:4},
 {id:'parippu',en:'Parippu vada',note:'Lentil fritter',ml:'പരിപ്പുവട',rs:12,by:'snack',use:'Eat',n:4},
 {id:'uzhunnu',en:'Uzhunnu vada',note:'Black gram ring',ml:'ഉഴുന്നുവട',rs:12,by:'snack',use:'Eat',n:4},
 {id:'samosa',en:'Samosa',note:'Potato filling',ml:'സമോസ',rs:15,by:'snack',use:'Eat',n:4},
 {id:'unniyappam',en:'Unniyappam',note:'Sweet rice balls, 3',ml:'ഉണ്ണിയപ്പം',rs:20,by:'snack',use:'Eat',n:3},
 {id:'chips',en:'Banana chips',note:'Small packet',ml:'കായ വറുത്തത്',rs:40,by:'snack',use:'Eat',n:6},
 {id:'biscuits',en:'Biscuits',note:'Packet',ml:'ബിസ്കറ്റ്',rs:20,by:'tea',use:'Eat',n:5},
 {id:'mixture',en:'Mixture',note:'Packed snack',ml:'മിക്സ്ചർ',rs:30,by:'snack',use:'Eat',n:6},
 {id:'water',en:'Water',note:'Bottle',ml:'കുടിവെള്ളം',rs:20,by:'any',use:'Drink',n:6}];
const CALL={tea:['ചായേ... ചായേ... ചൂട് ചായ!','കാപ്പി... കാപ്പി!','ചായേ... ചായേ...'],snack:['പഴംപൊരി, പരിപ്പുവട!','ഉഴുന്നുവട, സമോസ!','പഴംപൊരി... ചൂട് പഴംപൊരി!']},ASK={tea:'ചായ വേണോ?',snack:'പഴംപൊരി വേണോ?'};
const TIME={ask:1.4,make:2.3,give:1.2,pay:1.1};

export class Trade{
 constructor(folk,stops,scene,small){Object.assign(this,{folk,stops,small});this.r=rng(4711);this.now=0;this.sold={people:0,you:0,rs:0};this.purse=300;this.bag=[];this.shop=null;this.cool=0;this.say_=[];
  this.riders=['tea','snack'].map((k,i)=>{const p=this.seller(k);p.coach=0;p.away=i?70:18;p.x=0;p.z=0;return p});folk.trade=this;this.build(scene)}
 seller(k){const p=this.folk.person({woman:false,old:this.r()<.2});p.kind=0;p.old=0;p.pil=0;p.seller=k;p.state='sell';p.child=0;p.head=1;p.sp=.95;const h=c=>{const q=new THREE.Color(c);return[q.r,q.g,q.b]};p.col[1]=h(k==='tea'?'#33567d':'#d8a23a');p.col[2]=h('#2a2d33');p.col[5]=h('#20303f');p.pt=[0,0];p.face=this.r()<.6?0:1;p.props=k==='tea'?['cups','flask']:['tray'];p.hand=k==='tea'?'kettle':null;p.mood='stand';p.call=2+this.r()*7;p.rest=1+this.r()*4;return p}
 // called once when a platform is filled
 stock(T){const z=T.t.plan.size,stall=things(T.t.plan).stalls.find(q=>q[1]==='tea');for(const [k,d]of z===2?[['tea',-26],['snack',24],['tea',44]]:z?[['tea',-26],['snack',24]]:[['tea',2]]){const p=this.seller(k);p.d=d+this.r()*8;p.x=-5.1;p.th=PI/2;T.P.push(p)}
  if(stall){const p=this.seller('tea');p.props=[];p.hand=null;p.keeper=1;p.d=stall[0];p.x=-10.25;p.th=PI/2;p.col[1]=[.75,.72,.62];T.P.push(p);T.keeper=p}}
 talk(p,t,s=2.6){p.say=t;p.sayT=s}
 // ---- a sale, the same for everyone: ask, pour or pick, hand over, pay
 serve(p,dt){const j=p.job,c=j.c;j.t+=dt;if(j.ph==='ask'&&!j.me&&j.t>TIME.ask)this.phase(p,'make');else if(j.ph==='make'&&j.t>TIME.make)this.phase(p,'give');
  else if(j.ph==='give'){if(j.t>.6&&!j.done){j.done=1;if(j.me){this.got(j.item)}else{c.item=p.seller==='tea'?'cup':'bite';c.itemT=45+this.r()*30;c.bought=this.now+240;this.sold.people++;this.sold.rs+=j.item.rs}}if(j.t>TIME.give)this.phase(p,'pay')}
  else if(j.ph==='pay'&&j.t>TIME.pay){if(j.me){this.phase(p,'ask');j.wait=5;return false}return true}
  if(!j.me)c.deal=j.ph;return false}
 phase(p,n){p.job.ph=n;p.job.t=0;p.job.done=0}
 end(p){const j=p.job;if(j&&!j.me)j.c.deal=null;if(j?.me){this.cool=70;if(this.shop===p)this.close()}p.job=null;p.rest=1.5+this.r()*3}
 pickItem(k){const a=ITEMS.filter(i=>i.by===k&&!/chips|mixture|biscuits/.test(i.id));return a[this.r()*a.length|0]}
 order(item){const p=this.shop;if(!p?.job||!/ask/.test(p.job.ph)||this.purse<item.rs)return false;this.purse-=item.rs;this.sold.you++;p.job.item=item;p.job.wait=60;this.phase(p,'make');this.show();return true}
 got(item){this.bag.push({item,n:item.n});this.show()}
 bite(){const h=this.bag[0];if(!h||this.sip>0)return;this.sip=1.5;h.n--;if(h.n<=0)this.sip=1.5}
 // ---- platform sellers
 platform(p,dt,T,near){const r=this.r,me=this.folk.me,W=me?.on&&!me.inside&&me.i===T.i?me:null;p.sayT-=dt;p.call-=dt;
  if(p.keeper){if(p.job){if(!W||Math.hypot(W.d-p.d,W.x+8.9)>3){this.end(p)}else if(this.waitMe(p,dt))this.end(p)}else if(p.call<0){p.call=11+r()*9;this.talk(p,CALL.tea[r()*3|0])}return}
  if(p.job){const j=p.job,c=j.c;if(!j.me&&(!/idle|stay/.test(c.state)||c.path.length||near&&c.state==='idle')){p.path=[];this.end(p);return}
   if(j.ph==='go'){j.t+=dt;const l=Math.hypot(c.d-p.d,c.x-p.x);if(!p.path.length||l<.95){p.path=[];if(l<1.7){this.phase(p,'ask');this.talk(p,ASK[p.seller]);j.wait=6}else this.end(p)}else if(j.t>13){p.path=[];this.end(p)}return}
   const f=Math.atan2(c.x-p.x,c.d-p.d);p.th+=ang(p.th,f)*Math.min(1,dt*6);if(!j.me&&!c.bench)c.th+=ang(c.th,f+PI)*Math.min(1,dt*4);
   if(j.me){if(Math.hypot(c.d-p.d,c.x-p.x)>2.4||this.waitMe(p,dt))this.end(p)}else if(this.serve(p,dt))this.end(p);return}
  if(p.call<0){p.call=9+r()*8;this.talk(p,CALL[p.seller][r()*3|0])}
  if(p.path.length)return;p.rest-=dt;if(p.rest>0)return;
  const go=c=>{const u=p.d-c.d,w=p.x-c.x,l=Math.hypot(u,w)||1;let a=u/l,b=w/l;if(c.bench){a=0;b=1}p.path=[[c.d+a*.85,Math.min(c.x+b*.85,-3.2)]];p.job={c,ph:'go',t:0,me:c===W,item:c===W?null:this.pickItem(p.seller)}};
  if(W&&!W.bench&&this.cool<=0&&Math.hypot(W.d-p.d,W.x-p.x)<9&&W.x<-3){go(W);return}
  if(!near){let b=null,m=13;for(const c of T.P){if(!/idle|stay/.test(c.state)||c.staff||c.bought>this.now||c.item||c.hand||c.child||c.path.length||c.pil&&c.props.length||c.no)continue;const l=Math.hypot(c.d-p.d,c.x-p.x);if(l<m){m=l;b=c}}if(b){if(r()<.75){go(b);return}b.no=1}}
  p.rest=2+r()*4;p.path=[[clamp(p.d+(r()-.5)*34,-58,58),near?-5.3:mix(-4.4,-5.4,r())]]}
 // the visitor is choosing; true when the seller should move on
 waitMe(p,dt){const j=p.job;if(j.ph!=='ask'){this.serve(p,dt);return false}if(this.shop===p)return false;j.wait-=dt;return j.wait<0}
 // ---- the two who walk the train
 step(dt,S){this.now=(this.now||0)+dt;this.cool-=dt;if(this.sip>0){this.sip-=dt;if(this.sip<=0&&this.bag[0]?.n<=0){this.bag.shift();this.show()}}const st=this.stops,F=this.folk,me=F.me,r=this.r;
  for(const p of F.on)if(p.item&&(p.itemT-=dt)<0)p.item=null;for(const T of F.sets.values())for(const p of T.P)if(p.item&&(p.itemT-=dt)<0)p.item=null;
  for(const p of this.riders){p.sayT-=dt;p.t=(p.t||0)+dt;if(p.coach!==F.cab){if(p.coach){if(p.job)this.end(p);p.coach=0;p.away=14+r()*10}p.away-=dt;if(p.away<0&&!st.standing&&!/ALIGN|BRAKING/.test(st.state)&&!this.riders.some(q=>q!==p&&q.coach)){const at=me?.on&&me.inside?Math.sign(me.z)||1:0,e=at&&Math.abs(me.z)>8.5?-at:r()<.5?-1:1;p.coach=F.cab;p.z=e*11.0;p.x=0;p.dir=-e;p.g0=0;p.v=0;p.call=1.2;p.th=p.dir>0?PI:0;p.saw=0;
      const c=F.on.filter(q=>q.coach===F.cab&&q.state==='seated'&&q.mood!=='doze'&&!q.item&&!(q.bought>this.now)&&!q.child).sort(()=>r()-.5).slice(0,5);p.stops=c.sort((a,b)=>(a.z-b.z)*p.dir)}continue}
   p.call-=dt;const visitor=me?.on&&me.inside&&me.coach===p.coach?me:null;let v=0;
   if(p.job){const j=p.job,c=j.c,zc=j.me?(c.seat!==null?c.sz:c.z):c.z,x=j.me&&c.seat===null?0:(c.x||1)-lane(p.coach,p.z);
     if(!j.me&&c.state!=='seated'||j.me&&(!visitor||Math.abs(zc-p.z)>2.3)){this.end(p)}else{const f=j.me&&c.seat===null?(zc>p.z?PI:0):Math.sign(x)*PI/2;p.th+=ang(p.th,f)*Math.min(1,dt*6);if(j.me?this.waitMe(p,dt):this.serve(p,dt))this.end(p)}}
   else{if(p.call<0){p.call=8+r()*6;this.talk(p,CALL[p.seller][r()*3|0])}v=st.standing?0:.66;const n=p.stops[0];if(n&&(n.state!=='seated'||(n.z+.15-p.z)*p.dir<-.4))p.stops.shift();else if(n&&(n.z+.15-p.z)*p.dir<.06){p.stops.shift();p.job={c:n,ph:'ask',t:0,item:this.pickItem(p.seller)};this.talk(p,ASK[p.seller]);v=0}
     if(visitor&&!p.saw&&this.cool<=0){const z=visitor.seat!==null?visitor.sz+.15:visitor.z,g=(z-p.z)*p.dir;if(g<(visitor.seat!==null?.05:.95)&&g>-.5){p.saw=1;p.job={c:visitor,me:1,ph:'ask',t:0,wait:7};this.talk(p,ASK[p.seller],4);v=0}}
     p.th+=ang(p.th,p.dir>0?PI:0)*Math.min(1,dt*6)}
   p.v+=(v-p.v)*Math.min(1,dt*6);p.z+=p.dir*p.v*dt;p.x=lane(p.coach,p.z);p.f+=p.v*dt*4.9/p.h;p.g0+=(clamp(p.v/.9)-p.g0)*Math.min(1,dt*6);if(p.z*p.dir>11.1){p.coach=0;p.away=45+r()*50}}}
 // ---- a seller within reach of the visitor
 reach(W){const F=this.folk,cs=Math.cos(W.th),sn=Math.sin(W.th);if(W.inside){for(const p of this.riders)if(p.coach===W.coach&&Math.abs(p.z-W.z)<1.7)return p;return null}
  const T=F.sets.get(W.i);if(!T)return null;let b=null,m=3;for(const p of T.P){if(!p.seller)continue;const u=p.d-W.d,w=(p.keeper?-8.9:p.x)-W.x,l=Math.hypot(u,w);if(l<m&&l<(p.keeper?2.9:2)&&(u*cs+w*sn)/l>.2){m=l;b=p}}return b}
 open(p){if(p.job&&!p.job.me)this.end(p);if(!p.job)p.job={c:this.folk.me,me:1,ph:'ask',t:0,wait:7};else if(p.job.ph==='go'){p.path=[];this.phase(p,'ask');p.job.wait=7}p.path=[];this.shop=p;{const W=this.W;W.want=W.inside?Math.atan2(p.x-W.x,-(p.z-W.z)):Math.atan2(p.x-W.x,p.d-W.d);W.turn=1}document.exitPointerLock?.();this.show(1)}
 close(){if(this.shop?.job)this.shop.job.wait=Math.min(this.shop.job.wait??1,1.5);this.shop=null;$('shop').hidden=true}
 list(p){return ITEMS.filter(i=>p.keeper||i.by==='any'||i.by===p.seller)}
 show(focus){const p=this.shop,b=$('shop');$('purse').textContent='₹'+this.purse;if(!p){b.hidden=true;return}const busy=p.job&&p.job.ph!=='ask';b.hidden=false;$('stitle').textContent=p.keeper?'Tea stall':p.seller==='tea'?'Tea seller':'Snack seller';$('smoney').textContent='₹'+this.purse+' play money';const L=$('slist');
  if(this._p!==p){this._p=p;L.replaceChildren(...this.list(p).map((i,k)=>{const q=document.createElement('button');q.type='button';q.innerHTML=`<kbd>${k<9?k+1:''}</kbd><span><b>${i.en}</b> <i lang="ml">${i.ml}</i><small>${i.note}</small></span><em>₹${i.rs}</em>`;q._i=i;q.onclick=()=>this.order(i);return q}))}
  for(const q of L.children)q.disabled=busy||this.purse<q._i.rs;$('smore').hidden=this.purse>=40;$('swait').textContent=busy?'Coming right up...':'';if(focus)L.querySelector('button:not(:disabled)')?.focus({preventScroll:true})}
 // ---- how sellers and customers hold themselves
 pose(p,q,s,t){const j=p.job,ph=j?.ph;if(p.seller){q.hy=.35*s(t*.5);q.sp=0;if(p.seller==='tea'){q.rp=.05;q.rf=.12;q.ro=.16;q.lp=.35;q.lf=1.25;q.lt=-.2;if(p.keeper){q.lf=.7;q.rf=.7;q.lp=q.rp=.35}
    if(ph==='make'){const k=ss(0,.5,j.t)*(1-ss(1.8,2.3,j.t));q.rp=.95*k+.05;q.rf=.95*k+.12;q.rt=.45*k;q.pt=.75*k;q.lp=.45;q.lf=1.15;q.lt=.15;q.hp=.38;q.hy=0}else if(ph==='give'){q.lp=1.05;q.lf=.35;q.lt=0;q.hy=0}else if(ph==='pay'){q.lp=.8;q.lf=.7;q.hy=0}else if(ph==='ask'){q.hy=0;q.lp=.6}}
   else{q.lp=q.rp=.42;q.lf=q.rf=1.28;q.lt=-.12;q.rt=.12;q.lo=q.ro=.16;if(ph==='make'){q.rp=.5;q.rf=1.1+.12*s(t*6);q.rt=-.35;q.hp=.42;q.hy=0}else if(ph==='give'){q.rp=1.05;q.rf=.35;q.rt=0;q.hy=0}else if(ph==='pay'){q.rp=.8;q.rf=.7;q.hy=0}else if(ph==='ask')q.hy=0}return}
  if(p.deal==='give'||p.deal==='pay'){q.rp=.85;q.rf=.55;q.rt=0;q.hp=.1;q.hy=0}else if(p.item){const c=(t+p.id)%7,k=ss(0,.6,c)*(1-ss(1.5,2.2,c));q.rp=.30+.38*k;q.rf=1.30+.72*k;q.rt=.25+.35*k;q.ro=.06;q.hp=mix(q.hp*.5,-.10,k);q.hr=0}}
 extras(p){const j=p.job,a=[];if(p.item)a.push(p.item);if(j&&(j.ph==='give'&&!j.done))a.push(p.seller==='tea'?'handcup':'bite');else if(j&&j.ph==='make'&&p.seller==='tea'&&j.t>.2)a.push('handcup');return a}
 // ---- what the visitor holds, steam, and speech labels
 build(scene){const G={},V=(g,c)=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);const n=g.attributes.position.count,q=new THREE.Color(c),a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([q.r,q.g,q.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g},cyl=(a,b,h,x,y,z,n=24)=>new THREE.CylinderGeometry(a,b,h,n).translate(x,y,z),sph=(r,sx,sy,sz,x,y,z)=>new THREE.SphereGeometry(r,18,12).scale(sx,sy,sz).translate(x,y,z),bump=(g,k)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+k*Math.sin(x*310+y*170)*Math.cos(z*290+x*90);p.setXYZ(i,x*n,y*n,z*n)}g.computeVertexNormals();return g};
  const cup=t=>[V(new THREE.CylinderGeometry(.034,.025,.075,28,1,true),'#efe9dc'),V(new THREE.CylinderGeometry(.0325,.0245,.074,28,1,true).scale(-1,1,1),'#d8d0be'),V(new THREE.TorusGeometry(.034,.0016,6,28).rotateX(PI/2).translate(0,.0375,0),'#f6f1e6'),V(cyl(.0315,.0315,.001,0,.024,0),t),V(new THREE.CylinderGeometry(.0338,.0305,.018,28,1,true).translate(0,.004,0),'#b8402e')];
  const pack=c=>[V((()=>{const g=new THREE.SphereGeometry(1,20,14),p=g.attributes.position;for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)].map((v,k)=>Math.sign(v)*Math.abs(v)**(k===2?1:.35));p.setXYZ(i,q[0]*.05,q[1]*.07,q[2]*.018)}g.computeVertexNormals();return g})(),c),V(new THREE.BoxGeometry(.101,.012,.004).translate(0,.071,0),'#e8e2d0'),V(new THREE.BoxGeometry(.062,.030,.004).translate(0,.01,.0175),'#f6eccb')];
  G.chaya=cup('#a8683a');G.coffee=cup('#6d4023');G.pazhampori=[V(bump(new THREE.CapsuleGeometry(.021,.085,8,22).scale(1.25,1,.62),.035),'#c98324')];G.parippu=[V(bump(sph(.036,1,1,.42,0,0,0),.10),'#8c4f1c')];G.uzhunnu=[V(bump(new THREE.TorusGeometry(.026,.0145,14,30),.05),'#b8762c')];
  G.samosa=[V(new THREE.ConeGeometry(.045,.070,3,1).scale(1,1,.75),'#c08435')];G.unniyappam=[[-.024,-.008],[.024,-.008],[0,.030]].map(([x,y])=>V(bump(sph(.0225,1,.92,1,x,y,0),.03),'#5e2f16'));G.chips=pack('#d8b02a');G.biscuits=pack('#a03428');G.mixture=pack('#c9662a');G.water=[V(cyl(.030,.030,.13,0,0,0),'#b9d6de'),V(cyl(.012,.030,.03,0,.08,0),'#b9d6de'),V(cyl(.0135,.0135,.018,0,.103,0),'#2f6fb0'),V(cyl(.0306,.0306,.045,0,.005,0),'#3f86bf')];
  // a hand around it
  const skin='#6e4029',f=[],limb=(a,b,r,r2)=>{const d=new THREE.Vector3().subVectors(b,a),g=new THREE.CylinderGeometry(r2,r,d.length(),18,1);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()));const m=a.clone().add(b).multiplyScalar(.5);return g.translate(m.x,m.y,m.z)},P3=(x,y,z)=>new THREE.Vector3(x,y,z);
  // four fingers curl round the far side, each a little lower and shorter; the thumb rests in front
  for(let k=0;k<4;k++){const y=.016-k*.0178,R=.0375-.0016*k,a0=-.35+.05*k,a1=2.55-.16*k+(k===0?-.12:0),pts=[];for(let i=0;i<=7;i++){const a=a0+(a1-a0)*i/7;pts.push(P3(Math.cos(a)*(R+.004),y-.0035*Math.sin(i/7*PI),-Math.sin(a)*(R+.004)))}const c=new THREE.CatmullRomCurve3(pts);f.push(V(new THREE.TubeGeometry(c,18,.0083-.0006*k,9),skin),V(sph(.0086-.0006*k,1,1,1,pts[7].x,pts[7].y,pts[7].z),skin))}
  f.push(V(limb(P3(.043,-.018,.012),P3(.018,.016,.040),.0112,.0088),skin),V(limb(P3(.018,.016,.040),P3(-.006,.024,.041),.0088,.0074),skin),V(sph(.0088,1,1,1,.018,.016,.040),skin),V(sph(.0076,1,1,1,-.006,.024,.041),skin),V(sph(.030,.62,1.35,1.0,.052,-.012,.004),skin),V(sph(.026,.8,1.1,.95,.058,-.046,.010),skin),V(limb(P3(.058,-.046,.010),P3(.092,-.165,.052),.0215,.027),skin),V(limb(P3(.092,-.165,.052),P3(.125,-.29,.095),.040,.046),'#cfd8e2'));
  this.uHand={value:new THREE.Color()};const u=this.uHand,m=std({vertexColors:true,roughness:.55,side:THREE.DoubleSide,userData:{sk:'held'}},s=>{s.uniforms.uHand=u;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uHand;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uHand;')});
  this.held=new THREE.Group();this.held.visible=false;this.held.matrixAutoUpdate=false;const add=g=>{const q=new THREE.Mesh(mergeGeometries(g),m);q.frustumCulled=false;this.held.add(q);return q};this.handM=add(f);this.things={};for(const i of ITEMS)(this.things[i.id]=add(G[i.id])).visible=false;scene.add(this.held);
  // steam: soft puffs that rise, widen and thin out
  const N=this.small?26:54;this.puffs=Array.from({length:N},(_,i)=>({a:9,life:1,p:new THREE.Vector3(),s:0}));const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);this.sA=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);this.sB=new THREE.InstancedBufferAttribute(new Float32Array(N*2),2);g.setAttribute('at',this.sA);g.setAttribute('ph',this.sB);g.instanceCount=0;
  this.uSt={value:new THREE.Color(.5,.5,.5)};this.steam=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{uC:this.uSt},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
   vertexShader:'attribute vec4 at;attribute vec2 ph;varying vec2 u;varying vec2 h;void main(){u=uv-.5;h=ph;vec4 m=viewMatrix*vec4(at.xyz,1.);float c=cos(ph.y*6.+ph.x),s=sin(ph.y*6.+ph.x);m.xy+=mat2(c,-s,s,c)*position.xy*at.w;gl_Position=projectionMatrix*m;}',
   fragmentShader:'varying vec2 u;varying vec2 h;uniform vec3 uC;void main(){float r=length(u*vec2(1.25,1.))*2.;float n=.72+.28*sin(u.x*17.+h.y*20.)*sin(u.y*13.+h.y*9.);float a=smoothstep(1.,.1,r)*n*smoothstep(0.,.18,h.x)*smoothstep(1.,.35,h.x)*.20;gl_FragColor=vec4(uC,a);}'}));this.steam.frustumCulled=false;this.steam.renderOrder=7;this.steam.userData.nr=true;scene.add(this.steam);this.em=0}
 puff(x,y,z,s){const q=this.puffs[this.em=(this.em+1)%this.puffs.length];q.p.set(x+(Math.random()-.5)*s*.4,y,z+(Math.random()-.5)*s*.4);q.a=0;q.life=1.3+Math.random()*.8;q.s=s;q.r=Math.random()}
 draw(cam,S,cin,exposure,night){const me=this.folk.me,F=this.folk,dt=clamp(S.t-(this.pt??S.t),0,.1);this.pt=S.t;const h=this.bag[0],on=!!(me?.on&&h),v=this.v||(this.v=new THREE.Vector3());
  this.uHand.value.copy(F.uCab.value).multiplyScalar(cin?.40:night?.08:0);this.uSt.value.copy(F.uCab.value).multiplyScalar(cin?.8:1).addScalar(night?.03/exposure:.30/exposure);
  this.held.visible=on;if(on){for(const k in this.things)this.things[k].visible=k===h.item.id;const k=this.sip>0?ss(0,.35,1.5-this.sip)*(1-ss(1.0,1.5,1.5-this.sip)):0,b=me.calm?0:Math.sin(me.bob*.5)*.006*clamp(me.v),tall=innerHeight>innerWidth,m=this.held.matrix;m.makeRotationFromEuler(this.eu||(this.eu=new THREE.Euler())).makeTranslation(mix(tall?.07:.20,.012,k),mix(-.165,-.105,k)+b,mix(-.43,-.335,k));const T=this.m2||(this.m2=new THREE.Matrix4());m.multiply(T.makeRotationX((h.item.hot||h.item.id==='water'?.62:.15)*k));m.premultiply(cam.matrixWorld);this.held.matrixWorldNeedsUpdate=true;
   if(h.item.hot&&h.n>1&&(this.pf=(this.pf||0)+dt)>.16){this.pf=0;v.set(0,.05,0).applyMatrix4(m);this.puff(v.x,v.y,v.z,.05)}}
  // kettles and cups close by
  if((this.ks=(this.ks||0)+dt)>.22){this.ks=0;const near=[...this.riders,...[...F.sets.values()].flatMap(T=>T.P),...F.on];for(const p of near)if(p.wx&&p.seenAt===F.frame&&p.wd<11&&(p.item==='cup'||p.seller==='tea'&&!p.keeper&&(p.job?.ph==='make'||Math.random()<.35)))this.puff(p.wx[0]+p.wx[3]*.36,p.wx[1]+(p.seller?(p.job?.ph==='make'?1.15:.62):p.q.sit>.5?1.05:1.18),p.wx[2]+p.wx[4]*.36,p.seller?.10:.06)}
  const A=this.sA.array,B=this.sB.array;let n=0;for(const q of this.puffs){q.a+=dt;if(q.a>q.life)continue;const u=q.a/q.life;q.p.y+=dt*(.16-.07*u);A.set([q.p.x+Math.sin(u*5+q.r*9)*.02*u,q.p.y,q.p.z,q.s*(.9+3.0*u)],n*4);B.set([u,q.r],n*2);n++}this.steam.geometry.instanceCount=n;this.sA.needsUpdate=this.sB.needsUpdate=true;
  this.labels(cam,S)}
 labels(cam,S){const box=$('says');if(!this.folk.me?.on){return}const L=[...this.riders,...[...this.folk.sets.values()].flatMap(T=>T.P.filter(p=>p.seller))].filter(p=>p.sayT>0&&p.wx&&p.seenAt===this.folk.frame&&p.wd<17).sort((a,b)=>a.wd-b.wd).slice(0,3),v=this.v;while(box.children.length<3){const e=document.createElement('p');e.lang='ml';box.append(e)}
  for(let i=0;i<3;i++){const e=box.children[i],p=L[i];if(!p){e.style.opacity=0;continue}v.set(p.wx[0],p.wx[1]+p.h*1.84,p.wx[2]).project(cam);if(v.z>1||Math.abs(v.x)>.96||Math.abs(v.y)>.98){e.style.opacity=0;continue}if(e.textContent!==p.say)e.textContent=p.say;e.style.opacity=Math.min(1,p.sayT*2.5)*(1-.5*ss(9,17,p.wd));e.style.transform=`translate(-50%,-100%) translate(${(v.x*.5+.5)*innerWidth}px,${(.5-v.y*.5)*innerHeight}px)`}}
 // ---- the on-screen parts
 ui(W){this.W=W;$('sclose').onclick=()=>this.close();$('smore').onclick=()=>{this.purse+=200;this.show()};$('eat').onclick=()=>{this.bite();$('eat').blur()};
  addEventListener('keydown',e=>{if(!W.on)return;if(this.shop){const n=/^Digit([1-9])$/.exec(e.code);if(n){const b=$('slist').children[n[1]-1];b&&!b.disabled&&b.click();e.stopImmediatePropagation();e.preventDefault()}else if(e.code==='Escape'||e.code==='KeyE'){this.close();e.stopImmediatePropagation();e.preventDefault()}return}if(e.code==='KeyF'&&!e.repeat)this.bite()},true);this.show()}
 sync(){const h=this.bag[0],on=this.W.on&&h&&h.n>0,t=on?`${h.item.use} ${h.item.en.toLowerCase()}${this.bag.length>1?` (+${this.bag.length-1} in bag)`:''}`:'';if(t!==this._t){this._t=t;$('eat').hidden=!t;$('eat').lastElementChild.textContent=t}
  if(this.shop){const p=this.shop,busy=p.job&&p.job.ph!=='ask';if(!p.job)this.close();else if(busy!==this._b){this._b=busy;this.show()}}}}
