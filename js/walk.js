// Walk around as a passenger. On a platform you are at (d, x), as in folk.js; in a coach at (x, z) in the coach's own space.
// `th` is the way you face: 0 along the line, a quarter turn to the right looks at the train from the platform. It is the same in both.
import {STATIONS,clamp,mix,ss} from './route.js';
import {MARK} from './stops.js';
import {layout} from './plans.js';
import {spot,cap,lane,isAC} from './seats.js';
const PH=.86,F=1.27,DZ=10.7,PI=Math.PI,EYE=1.60,$=i=>document.getElementById(i);
const ang=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export class Walker{
 constructor(train,folk,stops,calm){Object.assign(this,{train,folk,stops,calm});this.on=false;this.inside=true;this.coach=4;this.i=0;this.d=2;this.x=0;this.z=0;this.th=PI;this.ph=-.03;this.seat=null;this.keys=new Set();this.pad=[0,0];this.v=0;this.bob=0;this.y=F+EYE;this.act=null;this.vx=this.vz=0;this.off=0;
  folk.me=this;stops.guest=()=>this.on&&!this.inside&&stops.i===this.i}
 get C(){return this.train.cons[this.coach].c}
 // ---- where you may stand
 L(){if(this._i!==this.i){this._i=this.i;this._L=layout(STATIONS[this.i])}return this._L}
 freeOut(d,x){const t=STATIONS[this.i],st=this.stops,open=st.i===this.i&&st.doors>.8&&st.standing;
  // the doorway, and only while the doors are open
  if(x>-2.3)return open&&x<-1.2&&this.doorAt(d)!==null;
  if(x>(open?-2.3:-3.05))return false;                            // behind the yellow line unless the doors are open
  const L=this.L();if(Math.abs(d)>L.end||t.s+d<8||x<L.back(d))return false;
  if(x<-11.1&&x>-11.95&&L.vp.some(q=>Math.abs(d-q)<.42))return false;           // veranda posts
  return L.O.every(([a,b,h,w])=>Math.abs(d-a)>h+.26||Math.abs(x-b)>w+.26)}
 doorAt(d){for(let c=1;c<7;c++)for(const e of[-1,1]){const q=MARK-this.train.cons[c].c-e*DZ;if(Math.abs(d-q)<.24)return[c,e,q]}return null}
 freeIn(x,z){const a=Math.abs(z),open=this.stops.doors>.8&&this.stops.standing;if(a>11.25)return false;if(x<-1.22)return open&&Math.abs(a-DZ)<.24;if(a>9.42)return x<1.22;return Math.abs(x-lane(this.coach))<(a>9.0?.17:.15)}
 // ---- entering and leaving the mode
 async begin(ready){await ready();this.on=true;this.seat=null;document.body.classList.add('walk');this.off=0;const st=this.stops;if(st.standing&&st.doors>.5&&!this.folk.done){this.outside(st.i,3.4,-4.6,PI/2)}else this.aisle(this.coach,2.6,PI)}
 end(){this.on=false;this.trade?.close();this.leaveSeat();document.body.classList.remove('walk','full');this.keys.clear();this.pad=[0,0];document.exitPointerLock?.()}
 outside(i,d,x,th){this.inside=false;this.i=i;this.d=d;this.x=x;this.th=th;this.ph=-.02;this.y=PH+EYE;this.leaveSeat();for(let k=0;k<40&&!this.freeOut(this.d,this.x);k++)this.d+=.4}
 aisle(c,z,th=PI){this.leaveSeat();this.inside=true;this.enter(c);this.x=lane(c,z);this.z=z;this.th=th;this.ph=-.03;this.y=F+EYE}
 enter(c){this.coach=c;this.folk.visit(c);this.onCoach&&this.onCoach(c)}
 // put straight into a window seat, after a jump or a missed train
 board(){this.aisle(this.coach,2.6);const s=this.pickSeat(1)??this.pickSeat(0);if(s!==null)this.sit(s)}
 leaveSeat(){this.trade?.shop&&this.trade.close();this.seat=null;this.bench=null;this.folk.kept=null}
 taken(s){return this.folk.on.some(p=>p.coach===this.coach&&p.seat===s)||[...this.folk.sets.values()].some(T=>T.P.some(p=>p.coach===this.coach&&p.seat===s&&p.state!=='gone'))}
 pickSeat(win){const n=cap(this.coach);for(let q=0;q<n;q++){const s=(q+(n>>1))%n;if(Math.abs(spot(s,this.coach)[0])>1===!!win&&!this.taken(s))return s}return null}
 sit(s){const [x,z,w]=spot(s,this.coach);this.sw=w;this.seat=s;this.folk.kept=[this.coach,s];this.sx=x;this.sz=z;this.want=Math.sign(x)*(PI/2+w*(Math.abs(x)>1?.42:.62));this.turn=1}
 // ---- looking and acting
 look(dx,dy){this.th+=dx*.0032;this.ph=clamp(this.ph-dy*.0028,-1.15,1.0);this.turn=0}
 find(){const cs=Math.cos(this.th),sn=Math.sin(this.th),st=this.stops,sel=this.trade?.reach(this);if(sel)return{t:sel.keeper?'Buy at the tea stall':sel.seller==='tea'?'Buy from the tea seller':'Buy from the snack seller',f:()=>this.trade.open(sel)};if(this.seat!==null||this.bench)return{t:'Stand up',f:()=>this.stand()};
  if(this.inside){const e=Math.sign(this.z),a=Math.abs(this.z);
   if(a>10.2&&-cs*e>.55){const n=this.coach+(e>0?1:-1),C=this.train.cons[n];if(C&&!C.loco)return{t:'Go to coach '+C.code,f:()=>this.next(n,e)}}
   if(a<9.0){let b=null,m=1e9;const far=isAC(this.coach)?2.15:1.55;for(let s=0;s<cap(this.coach);s++){const [x,z,f]=spot(s,this.coach),u=x-this.x,w=z+.1*f-this.z,l=Math.hypot(u,w);if(l>far)continue;const k=(u*sn-w*cs)/l;if(k<.35)continue;const q=l*(1.6-k)+(Math.abs(x)>1?-.75:0);if(q<m&&!this.taken(s)){m=q;b=s}}if(b!==null)return{t:Math.abs(spot(b,this.coach)[0])>1?'Sit by the window':'Sit down',f:()=>this.sit(b)}}
   return null}
  for(const [d,x,h]of this.L().bench)if(Math.hypot(d-this.d,x-this.x)<1.25&&!this.folk.sitting(this.i,d,x))return{t:'Sit on the bench',f:()=>{this.bench=[d,x,h];this.want=PI/2;this.turn=1}};
  return null}
 stand(){this.turn=0;if(this.bench){const [d,x]=this.bench;this.bench=null;for(let k=0;k<30;k++){const a=x+.55+k*.05;if(this.freeOut(d,a)){this.d=d;this.x=a;return}}this.x=-4.6;return}const z=clamp(this.sz+.30*(this.sw||1),-8.7,8.7);this.leaveSeat();this.x=lane(this.coach)+Math.sign(this.sx-lane(this.coach))*.12;this.z=z}
 async next(n,e){if(this.busy)return;this.busy=1;$('fade').classList.add('on');await new Promise(r=>setTimeout(r,420));this.enter(n);this.x=0;this.z=-e*10.6;$('fade').classList.remove('on');this.busy=0}
 use(){if(this.act&&!this.busy)this.act.f()}
 // ---- one step
 step(dt){if(!this.on)return;const st=this.stops,K=this.keys;let f=(K.has('KeyW')||K.has('ArrowUp')?1:0)-(K.has('KeyS')||K.has('ArrowDown')?1:0)-this.pad[1],r=(K.has('KeyD')||K.has('ArrowRight')?1:0)-(K.has('KeyA')||K.has('ArrowLeft')?1:0)+this.pad[0];const n=Math.hypot(f,r);if(n>1){f/=n;r/=n}
  if(this.turn){this.th+=ang(this.th,this.want)*Math.min(1,dt*3.2);this.ph+=(-.05-this.ph)*Math.min(1,dt*3)}
  if(this.trade?.shop)f=r=0;const sitting=this.seat!==null||this.bench;if(sitting&&n>.5&&(this.up=(this.up||0)+dt)>.35){this.up=0;this.stand();this.turn=0}if(n<.1)this.up=0;
  const sp=sitting||this.busy?0:(K.has('ShiftLeft')||K.has('ShiftRight')?2.7:1.45)*(this.inside&&Math.abs(this.z)<9.4?.82:1),cs=Math.cos(this.th),sn=Math.sin(this.th),k=1-Math.exp(-dt*9);
  this.vx+=((cs*f-sn*r)*sp-this.vx)*k;this.vz+=((sn*f+cs*r)*sp-this.vz)*k;            // along the line, and to the right
  let a=this.vx*dt,b=this.vz*dt;const steps=Math.max(1,Math.ceil(Math.hypot(a,b)/.06));a/=steps;b/=steps;let went=0;
  for(let q=0;q<steps;q++){if(this.inside){let z=this.z-a,x=this.x+b;
     const x0=this.x,z0=this.z;if(this.freeIn(x,z)){this.x=x;this.z=z}else if(this.freeIn(this.x,z))this.z=z;else if(this.freeIn(x,this.z))this.x=x;
     // ease into the aisle or the doorway when you are nearly lined up
     const m=Math.abs(this.z),q=1-Math.abs(this.z-z0)/Math.max(Math.abs(a),1e-6),u=1-Math.abs(this.x-x0)/Math.max(Math.abs(b),1e-6);
     if(q>.5&&Math.abs(a)>.004&&m>=9.3&&Math.sign(a)===Math.sign(this.z)&&m<10.4){const g=lane(this.coach)-this.x;this.x+=Math.sign(g)*Math.min(Math.abs(g),Math.abs(a)*.9)}
     else if(u>.5&&b<-.004&&this.x<-.9&&Math.abs(m-DZ)<.75&&st.doors>.8&&st.standing){const g=Math.sign(this.z)*DZ-this.z;this.z+=Math.sign(g)*Math.min(Math.abs(g),Math.abs(b)*.9)}
     went+=Math.hypot(this.x-x0,this.z-z0);
     if(this.x<-1.74&&st.standing){this.inside=false;this.i=st.i;this.d=MARK-this.C-this.z}}
    else{const d=this.d+a,x=this.x+b,x0=this.x,d0=this.d;if(this.freeOut(d,x)){this.d=d;this.x=x}else if(this.freeOut(d,this.x))this.d=d;else if(this.freeOut(this.d,x))this.x=x;
     if(b>.004&&this.x-x0<b*.5&&this.x>-2.5&&st.doors>.8&&st.standing)for(const c of[1,2,3,4,5,6])for(const e of[-1,1]){const g=MARK-this.train.cons[c].c-e*DZ-this.d;if(Math.abs(g)<.8)this.d+=Math.sign(g)*Math.min(Math.abs(g),b*.9)}
     went+=Math.hypot(this.d-d0,this.x-x0);
     if(this.x>-1.62){const w=this.doorAt(this.d);if(w){this.inside=true;this.enter(w[0]);this.z=MARK-this.C-this.d}}}}
  // people are solid enough to push you gently aside
  if(!this.inside&&!this.bench){const T=this.folk.sets.get(this.i);if(T)for(const p of T.P){if(p.state==='gone'||p.state==='away')continue;const u=this.d-p.d,w=this.x-p.x,l=Math.hypot(u,w);if(l<.5&&l>1e-3){const g=(.5-l)*Math.min(1,dt*10),d=this.d+u/l*g,x=this.x+w/l*g;if(this.freeOut(d,x)){this.d=d;this.x=x}}}
   // the doors shut, or the train pulls in, while you stand too close to the edge
   if(this.x>-3.05&&!this.freeOut(this.d,this.x))this.x-=dt*1.6}
  this.v+=(went/Math.max(dt,1e-3)-this.v)*Math.min(1,dt*8);this.bob+=went*4.3;
  const floor=this.inside?F:this.x>-2.2?mix(PH,F,ss(-2.2,-1.6,this.x)):PH,h=this.seat!==null?1.29:this.bench?1.18:EYE+(this.calm?0:Math.sin(this.bob)*.016*clamp(this.v));this.y+=(floor+h-this.y)*Math.min(1,dt*9);
  if(this.seat!==null){this.x+=(this.sx*(Math.abs(this.sx)>1?.97:1)-this.x)*Math.min(1,dt*5);this.z+=(this.sz+.06*(this.sw||1)-this.z)*Math.min(1,dt*5)}
  if(this.bench){this.d+=(this.bench[0]-this.d)*Math.min(1,dt*5);this.x+=(this.bench[1]+.1-this.x)*Math.min(1,dt*5)}
  this.act=this.find()}
 // left behind: the train has gone and you are still on the platform
 left(s){return this.on&&!this.inside&&s-STATIONS[this.i].s>330}
 get inDoor(){return this.on&&(this.inside?this.x<-1.15:this.x>-2.4)}
 // ---- for the camera
 view(o,S){const cs=Math.cos(this.th),sn=Math.sin(this.th),cp=Math.cos(this.ph),sp=Math.sin(this.ph),tall=innerHeight>innerWidth;o.fov=this.seat!==null?66:68;o.near=.1;o.far=70;o.min=0;o.fix=1;o.roll=0;
  if(this.inside){const c=S.s-this.C;o.in=1;o.eye=[this.x,this.y,this.z,this.x+sn*cp*3,this.y+sp*3,this.z-cs*cp*3];o.s=c-this.z;o.x=this.x;o.y=2.8;o.ts=c+6;o.tx=0;o.ty=2.5;o.sub=c+3;o.w={belt:c-300,stone:c-34,look:c,mirror:c+6,probe:c,splash:c-14,sun:c}}
  else if(this.third){// over the shoulder, closer wherever something stands behind
   let D=2.7;const at=k=>[this.d-cs*k-sn*.34,this.x-sn*k+cs*.34],ok=k=>{const [d,x]=at(k);return x<-2.0&&x>-13.8&&Math.abs(d)<this.L().end&&this.L().O.every(([a,b,h,w])=>Math.abs(d-a)>h+.1||Math.abs(x-b)>w+.1)};while(D>.7&&!ok(D))D-=.2;this.bk=(this.bk??D)+(D-(this.bk??D))*.12;this.behind=this.bk>1.0;const K=this.behind?this.bk:0,[d,x]=K?at(K):[this.d,this.x],q=STATIONS[this.i].s+d;
   o.in=0;o.s=q;o.x=x;o.y=this.y+(K?.28-sp*K*.5:0);o.ts=q+cs*cp*6;o.tx=x+sn*cp*6;o.ty=o.y+sp*6-(K?.35:0);o.sub=q+cs*6;o.w={belt:q-300,stone:q-12,look:q+cs*14,mirror:q,probe:clamp(q,S.s-150,S.s-8),splash:q+cs*12,sun:q+cs*24}}
  else{this.behind=false;const q=STATIONS[this.i].s+this.d;o.in=0;o.s=q;o.x=this.x;o.y=this.y;o.ts=q+cs*cp*6;o.tx=this.x+sn*cp*6;o.ty=this.y+sp*6;o.sub=q+cs*8;o.w={belt:q-300,stone:q-12,look:q+cs*14,mirror:q,probe:clamp(q,S.s-150,S.s-8),splash:q+cs*12,sun:q+cs*24}}
  return o}}

// ---- keys, mouse, touch pad and the small on-screen parts
export function buildWalkUI(W,canvas,{toggle,film}){const touch=matchMedia('(pointer:coarse)').matches,ui=$('walkui');
 const live=()=>W.on;addEventListener('keydown',e=>{if(e.code==='KeyC'&&!e.ctrlKey&&!e.metaKey&&!/SELECT|INPUT/.test(e.target.tagName)){toggle();return}if(!live()||/SELECT|INPUT/.test(e.target.tagName))return;if(/^(Key[WASD]|Arrow|Shift)/.test(e.code)){W.keys.add(e.code);if(/Arrow/.test(e.code))e.preventDefault();hint(0)}if(e.code==='KeyE'&&!e.repeat)W.use();if(e.code==='KeyV'&&!e.repeat)behind()});
 const behind=()=>{W.third=!W.third;W.bk=undefined;const b=$('wback');b.setAttribute('aria-pressed',W.third);b.textContent=W.third?'First person':'Third person'};$('wback').onclick=()=>{behind();$('wback').blur()};
 addEventListener('keyup',e=>W.keys.delete(e.code));addEventListener('blur',()=>W.keys.clear());
 let down=null;canvas.addEventListener('pointerdown',e=>{if(live()&&e.pointerType==='mouse')down=[e.clientX,e.clientY]});
 canvas.addEventListener('pointerup',e=>{if(live()&&down&&e.pointerType==='mouse'&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<4&&!document.pointerLockElement)try{const p=canvas.requestPointerLock?.();p?.catch?.(()=>{})}catch{}down=null});
 document.addEventListener('mousemove',e=>{if(live()&&document.pointerLockElement===canvas)W.look(e.movementX,e.movementY)});
 $('act').onclick=()=>{W.use();$('act').blur()};$('wfilm').onclick=film;$('wmore').onclick=e=>{const f=document.body.classList.toggle('full');e.currentTarget.textContent=f?'Hide controls':'Controls';e.currentTarget.setAttribute('aria-expanded',f)};
 const pad=$('pad'),nub=pad.firstElementChild;let id=null;const mv=e=>{const b=pad.getBoundingClientRect(),R=b.width/2;let x=(e.clientX-b.left-R)/(R*.72),y=(e.clientY-b.top-R)/(R*.72);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}W.pad=l<.16?[0,0]:[x,y];nub.style.transform=`translate(${x*R*.55}px,${y*R*.55}px)`;hint(0)};
 pad.addEventListener('pointerdown',e=>{id=e.pointerId;pad.setPointerCapture(id);mv(e)});pad.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});for(const n of['pointerup','pointercancel'])pad.addEventListener(n,()=>{id=null;W.pad=[0,0];nub.style.transform=''});
 if(touch)document.body.classList.add('touch');
 let shown='',t=0;const hint=v=>{if(v){$('whint').textContent=v;$('whint').hidden=false;clearTimeout(t);t=setTimeout(()=>hint(0),9000)}else if(!$('whint').hidden&&(W.off=(W.off||0)+1)>20)$('whint').hidden=true};
 return{hint,say(v){W.off=-1e9;$('whint').textContent=v;$('whint').hidden=false;clearTimeout(t);t=setTimeout(()=>{$('whint').hidden=true;W.off=0},7000)},
  start(){W.off=0;hint(document.body.classList.contains('touch')?'Use the pad to walk and drag to look around':'W A S D to walk, drag or click to look around, E to sit or act, V to see yourself, C for the film')},
  sync(){const a=W.on&&W.act&&!W.trade?.shop?W.act.t:'';if(a===shown)return;shown=a;const b=$('act');b.hidden=!a;b.lastElementChild.textContent=a}}}
