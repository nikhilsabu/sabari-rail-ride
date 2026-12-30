// The film crew. Each shot is described in track coordinates (distance along the line, metres to the right,
// height above rail), so a moving camera follows every bend. Near shots are joined by a crane move, far ones by a dissolve.
import * as THREE from 'three';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {place,at,curv,clamp,mix,ss,BR,TN,inTunnel,DS,N,START,END,STATIONS} from './route.js';
import {things} from './plans.js';
import {lane,isAC,bay} from './seats.js';
const V=()=>new THREE.Vector3(),smoother=u=>u*u*u*(u*(6*u-15)+10);
// critically damped follow: no overshoot, no snap
const damp=(o,k,goal,time,dt)=>{const w=2/time,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x);const v=o[k+'V']||0,d=o[k]-goal,t=(v+w*d)*dt;o[k+'V']=(v-w*t)*e;return o[k]=goal+(d+t)*e};
export const SHOTS={rear:'Rear following',front:'Low front',quarter:'Front three-quarter',side:'Through the trees',wheels:'Wheels and rails',static:'Trackside',aerial:'Aerial',inside:'Inside the coach',window:'Window seat',platform:'On the platform',doors:'At the doors',walk:'Walk around',cab:"Driver's cab",vendor:'At the tea stall'};
const PLAN=[['rear',11],['front',9],['platform',17],['quarter',10],['side',12],['wheels',9],['static',18],['inside',13],['aerial',13],['window',12]];

export class Rig{constructor(train,heightAt,len,calm){Object.assign(this,{train,heightAt,len,calm});this.mode='auto';this.name='rear';this.old=null;this.u=1;this.time=0;this.i=0;this.cutNow=false;this.pend=null;this.post=0;this.l={};this.P=V();this.T=V();this.a=V();this.b=V();this.out={}}
 // ---- the set-ups; inside and window ride in the coach itself, so the page places them from the coach's own matrix
 shot(n,S,o){o.in=0;const s=S.s,tail=s-this.len,t=S.t,k=this.calm?0:1,v=clamp(S.v/26,0,1.3),n1=Math.sin(t*.13)*k,n2=Math.sin(t*.087+1.3)*k,n3=Math.sin(t*.21+4)*k,age=n===this.name?this.time:20,creep=smoother(clamp(age/12))*k;o.roll=0;o.min=1.4;
  if(n==='rear'){o.s=tail-19-v*3-n2*1.6;o.x=4.9+n1*1.2;o.y=7.1+n2*.8;o.ts=tail+46;o.tx=.2;o.ty=2.2+.4*n2;o.fov=45+v*4;o.near=.5;o.far=64;o.sub=tail;o.w={belt:tail-62,stone:tail-22,look:tail+30,mirror:tail+10,probe:tail+16,splash:tail-10,sun:tail+58}}
  else if(n==='front'){o.s=s+9.6+n1*1.1-creep*1.5;o.x=4.2+n2*.4;o.y=.42+.12*n3;o.ts=s-4;o.tx=.1;o.ty=2.75;o.fov=46;o.near=.45;o.far=52;o.sub=s;o.min=.38;o.roll=.006*n1;o.w={belt:s-545,stone:s-46,look:s-14,mirror:s+4,probe:s-22,splash:s-14,sun:s-42}}
  else if(n==='quarter'){o.s=s+25-creep*7+n1;o.x=11.0-creep*2.2+n2*.5;o.y=2.7+n3*.35;o.ts=s-13;o.tx=0;o.ty=2.35;o.fov=33;o.near=.5;o.far=60;o.sub=s-3;o.w={belt:s-540,stone:s-40,look:s-14,mirror:s+2,probe:s-24,splash:s-8,sun:s-42}}
  else if(n==='side'){const c=s-52+n1*9;o.s=c-7+n2*3;o.x=12.9;o.y=2.9+n3*.3;o.ts=c+7;o.tx=0;o.ty=2.35;o.fov=43;o.near=.72;o.far=62;o.sub=c;o.min=1.5;o.w={belt:s-370,stone:s-86,look:c,mirror:c+2,probe:c,splash:c-14,sun:c}}
  else if(n==='wheels'){const b=this.train.dyn.x[2]+7.45;o.s=b-1.75+n1*.25;o.x=3.15+n2*.06;o.y=.47+n3*.03;o.ts=b+.95;o.tx=.80;o.ty=.47;o.fov=43;o.near=.4;o.far=7;o.sub=b;o.min=0;o.w={belt:b-90,stone:b-14,look:b,mirror:b+4,probe:b+4,splash:b-6,sun:b+6}}
  else if(n==='platform'){const st=this.stop(S),d=S.s-st.s,len=this.len;const near=d<70;o.s=st.s+67.5+n1*.4;o.x=-4.95+n2*.25;o.y=.86+1.62+n3*.03;const calls=S.stop&&S.stop.calls;const goal=calls&&d<len+34?clamp(d-6,-60,20):near?Math.max(d-6,-60):Math.max(d-len*.55,67.5+26);if(this.l.pf!==st.s){this.l.pf=st.s;this.l.look=goal;this.l.lookV=0}else damp(this.l,'look',goal,1.4,S.dt||.016);const a=ss(46,94,this.l.look);o.ts=st.s+this.l.look;o.tx=mix(-1.4,.2,a);o.ty=2.5;const D=Math.abs(this.l.look-67.5);if(D<16)o.x=mix(-7.2,o.x,D/16);o.fov=mix(62,50,ss(20,120,D));o.near=.05;o.far=160;o.sub=o.ts;o.min=0;o.fix=1;o.w={belt:st.s-330,stone:st.s+40,look:st.s+30,mirror:st.s+40,probe:clamp(st.s+30,S.s-len+8,S.s-8),splash:st.s+44,sun:st.s+22}}
  else if(n==='doors'){const st=this.stop(S),q=st.s+15.3;o.s=q+3.9-creep*.5+n1*.08;o.x=-4.55+n2*.08;o.y=2.60+n3*.02;o.ts=q-.55;o.tx=-1.3;o.ty=2.16;o.fov=52;o.near=.25;o.far=60;o.sub=q;o.min=0;o.fix=1;o.w={belt:st.s-330,stone:st.s+20,look:st.s+10,mirror:q,probe:clamp(q,S.s-this.len+8,S.s-8),splash:q-6,sun:q}}
  else if(n==='cab'){o.s=s+.25;o.x=-.62;o.y=2.86;o.ts=s+60;o.tx=-.35;o.ty=1.35;o.fov=62;o.near=.05;o.far=400;o.sub=s+22;o.min=0;o.fix=1;o.w={belt:s-60,stone:s-6,look:s+30,mirror:s+26,probe:s-20,splash:s+6,sun:s+38}}
  else if(n==='vendor'){const st=this.stop(S),k=things(st.plan).stalls.find(q=>q[1]==='tea');if(!k)return this.shot('doors',S,o);const q=st.s+k[0];o.s=q+3.0-creep*.7+n1*.06;o.x=-6.75+n2*.06;o.y=2.42+n3*.02;o.ts=q-.2;o.tx=-10.0;o.ty=2.0;o.fov=50;o.near=.3;o.far=40;o.sub=q;o.min=0;o.fix=1;o.w={belt:st.s-330,stone:st.s+20,look:st.s-10,mirror:q,probe:clamp(q,S.s-this.len+8,S.s-8),splash:q-6,sun:q}}
  else if(n==='static'){const c=this.spot??(this.spot=this.pick(S));o.s=c;o.x=6.3;o.y=1.25;const aim=Math.max(tail+4,Math.min(s-4,c+9));if(this.l.aimAt!==c){this.l.aimAt=c;this.l.aim=aim;this.l.aimV=S.v}else damp(this.l,'aim',aim,.85,S.dt||.016);o.ts=this.l.aim;o.tx=0;o.ty=2.3;const D=Math.abs(this.l.aim-c);o.fov=mix(50,27,ss(14,130,D));o.near=.45;o.far=70;o.sub=this.l.aim;o.min=1.0;o.fix=1;o.w={belt:s<c+20?c-330:c-260,stone:c-34,look:this.l.aim,mirror:mix(c,this.l.aim,.35),probe:clamp(c+6,tail+8,s-8),splash:c-14,sun:clamp(this.l.aim,c-70,c+70)}}
  else if(n==='walk')return S.walk.view(o,S);
  else if(n==='inside'||n==='window'){const w=n==='window',c=s-this.car.c,A=lane(this.ci||4);o.in=w?2:1;o.eye=A?[A+n2*.04,2.80+n3*.02,7.9-creep*3.4,A-.42-creep*.25,2.50,creep*1.2-1]:w?[.34+n2*.02,2.60+n3*.01,.0+n1*.03,1.60,2.40,-.66]:[n2*.05,2.74+n3*.03,7.3-creep*3.1,n2*.03,2.60,-6];o.s=c;o.x=0;o.y=2.8;o.ts=c+6;o.tx=0;o.ty=2.5;o.fov=w?64:62;o.near=.1;o.far=60;o.sub=c+3;o.min=0;o.fix=1;o.w={belt:c-300,stone:c-34,look:c,mirror:c+6,probe:c,splash:c-14,sun:c}}
  else{const h=1-ss(6,24,S.v);o.s=s-205+creep*46+n1*12;o.x=74-creep*22+n2*8;o.y=46-creep*9+n3*3;o.ts=s+62;o.tx=-14;o.ty=13;o.fov=46;o.near=.15;o.far=420;o.sub=s-60;o.min=9;o.w={belt:s-330,stone:s-30,look:s-20,mirror:s-70,probe:s-26,splash:s-150,sun:s-70}}
  return o}
 // the station this train is at or coming to
 stop(S){let b=STATIONS[0],m=1e9;for(const t of STATIONS){const d=S.s-t.s,k=d<this.len+140?Math.abs(d):1e8+d;if(k<m){m=k;b=t}}return b}
 pick(S){let c=S.s+clamp(S.v*6.2,70,165);for(let k=0;k<60;k++){const i=clamp(Math.round(c/DS),0,N-1);if(!TN[i]&&!TN[Math.max(0,i-30)]&&!BR[i]&&!BR[Math.max(0,i-4)]&&!BR[Math.min(N-1,i+4)])break;c+=6}return Math.min(c,END+30)}
 ask(n,force){if(n===this.name&&!force)return;if(n==='static')this.next=null;this.pend=n;this.armed=false}
 pfOk(S){const d=S.s-this.stop(S).s;return d>-330&&d<-20}
 // platform cameras only make sense beside a station; elsewhere the view follows the train until the next one
 here(S){const d=S.s-this.stop(S).s;return d>-420&&d<this.len+150}
 // the film's own cuts for a station stop
 film(S){const p=S.stop;if(!p||!p.calls)return null;const st=p.state,long=p.dwell>20;if(/BRAKING|ALIGN/.test(st))return p.d<330?'platform':null;if(/STOPPED|OPENING|EXITING/.test(st))return'doors';if(p.open)return long&&p.left>4?(p.left>p.dwell*.43&&st!=='STATION_DWELL'?'platform':p.i%2&&this.stop(S).plan.size?'vendor':'quarter'):'doors';if(st==='DOORS_CLOSING')return'doors';if(/SIGNAL/.test(st))return'platform';if(st==='ACCELERATING'||p.i>0&&p.state==='CRUISING'){const d=S.s-this.stop(S).s;return d>0&&d<this.len+95?'platform':null}return null}
 set(mode){this.mode=mode;if(mode==='auto'){this.time=Math.max(this.time,4);return}this.ask(mode)}
 jumped(){this.spot=null;this.pend=null;this.old=null;this.u=1;this.post=0;this.l={};this.cutNow=true}
 start(n,dis){this.old=dis?null:this.name;this.oldSpot=this.spot;this.name=n;this.time=0;this.u=dis?1:0;if(n==='static')this.spot=null;if(dis){this.post=1;this.cutNow=true;this.l.lift=undefined}}
 update(S,dt){S.dt=dt;const tail=S.s-this.len;this.time+=dt;this.capture=false;this.cutNow=false;this.post=Math.max(0,this.post-dt/1.25);
  // a trackside camera is re-set further on once the train has gone by
  const gone=this.name==='static'&&this.spot!=null&&(tail>this.spot+75||S.s<this.spot-260);
  const cut=this.mode==='auto'&&S.idle>3?this.film(S):null;if(cut){if(!this.pend&&this.u>=1&&this.name!==cut)this.ask(cut)}
  else if(/^(platform|doors|vendor)$/.test(this.mode)&&!this.pend){const w=this.here(S)?this.mode:'rear';if(this.name!==w)this.ask(w)}
  if(!cut&&this.mode==='auto'&&!(S.stop&&S.stop.calls)&&!this.pend&&this.u>=1&&S.idle>3){const T0=this.stop(S);if(T0.plan.size===2&&this.seen!==T0&&S.s-T0.s>-240&&S.s-T0.s<-60&&this.name!=='platform'){this.seen=T0;this.i=PLAN.findIndex(p=>p[0]==='platform');this.ask('platform')}}
  if(cut);else if(this.mode==='auto'&&!this.pend&&this.u>=1&&S.idle>3){const [n,d]=PLAN[this.i%PLAN.length];if((n==='inside'||n==='window')&&!this.ready||n==='platform'&&!this.pfOk(S))this.i=(this.i+1)%PLAN.length;else if(this.name!==n){const k=PLAN.findIndex(p=>p[0]===this.name);if(k<0){this.i=0;this.ask('rear')}else this.i=k}else if(n==='static'?(gone||this.time>d+(S.v<4?0:14)):this.time>d){this.i=(this.i+1)%PLAN.length;while(!this.ready&&/inside|window/.test(PLAN[this.i][0])||PLAN[this.i][0]==='platform'&&!this.pfOk(S))this.i=(this.i+1)%PLAN.length;this.ask(PLAN[this.i][0])}}
  else if(gone&&!this.pend)this.ask('static',true);
  if(this.pend){const A=this.shot(this.name,S,{}),keep=this.spot;if(this.pend==='static')this.spot=null;const B=this.shot(this.pend,S,{});this.spot=keep;if(this.pend==='static')this.l.aimAt=null;
   const far=Math.hypot(A.s-B.s,A.x-B.x,A.y-B.y)>92||A.fix||B.fix||this.calm;
   if(!far){this.span=clamp(2.6+Math.hypot(A.s-B.s,A.x-B.x)*.032,2.8,5.4);this.start(this.pend,false);this.pend=null}
   else if(!this.armed){this.armed=true;this.capture=true}               // film one last frame of the old shot, then dissolve from it
   else{this.start(this.pend,true);this.pend=null;this.armed=false}}
  const o=this.shot(this.name,S,this.out);
  if(this.u<1){this.u=Math.min(1,this.u+dt/(this.span||3.4));const A=this.shot(this.old,S,{}),e=smoother(this.u),arc=4*e*(1-e);for(const k of['s','x','y','ts','tx','ty','fov','near','far','sub','min','roll'])o[k]=mix(A[k],o[k],e);o.x+=arc*Math.max(0,5.2-o.x)*.9;o.y+=arc*.8;for(const k in o.w)o.w[k]=mix(A.w[k],o.w[k],e)}
  // in a tunnel the camera has to come inside too
  const tu=o.in||this.name==='aerial'||this.name==='platform'||this.name==='doors'||this.name==='vendor'||this.name==='cab'||this.name==='walk'?0:Math.max(inTunnel(o.s),inTunnel(o.s+18)*.999);if(tu>0){o.x=mix(o.x,Math.sign(o.x||1)*Math.min(Math.abs(o.x),2.35),tu);o.y=mix(o.y,Math.min(o.y,4.9),tu)}
  // stay clear of the ground and of any bank between camera and train, easing up and down instead of bumping along
  let need=0;for(const [ds,f,c]of[[0,1,o.min],[7,1,o.min],[15,1,o.min],[0,.6,.7]]){if(o.min<=0)break;place(o.s+(o.fix?0:ds),o.x*f,0,this.a);const y=o.y*(f<1?.75:1);need=Math.max(need,this.heightAt(this.a.x,this.a.z)+c-this.a.y-y)}
  need*=1-tu;if(this.l.lift===undefined)this.l.lift=need;else damp(this.l,'lift',need,.55,dt);
  place(o.s,o.x,o.y+Math.max(0,this.l.lift),this.P);place(o.ts,o.tx,o.ty,this.T);place(o.sub,0,2,this.a);const D=this.a.distanceTo(this.P);o.fn=D*o.near;o.ff=D+o.far;if(o.far>300){o.fn=30;o.ff=460}
  return o}}

// dissolve between two shots, on the finished picture
export class DissolvePass extends Pass{constructor(){super();this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});this.u={a:{value:null},b:{value:this.rt.texture},m:{value:0}};
  this.q=new FullScreenQuad(new THREE.ShaderMaterial({uniforms:this.u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D a,b;uniform float m;void main(){vec3 x=texture2D(a,u).rgb,y=texture2D(b,u).rgb;float w=m*m*(3.-2.*m);gl_FragColor=vec4(sqrt(mix(x*x,y*y,w)),1.);}'}));this.capture=false;this.enabled=false}
 setSize(w,h){this.rt.setSize(w,h)}
 set(capture,m){this.capture=capture;this.u.m.value=m;this.enabled=capture||m>0}
 render(r,write,read){this.u.a.value=read.texture;const m=this.u.m.value;if(this.capture){this.u.m.value=0;this.u.b.value=read.texture;r.setRenderTarget(this.rt);this.q.render(r);this.u.b.value=this.rt.texture;this.u.m.value=m}
  if(this.capture)this.u.m.value=0;r.setRenderTarget(write);this.q.render(r);this.u.m.value=m}}
