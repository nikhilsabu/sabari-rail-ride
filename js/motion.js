// How the train moves. Seven separate vehicles, each with its own speed, joined by couplers that have
// a little slack; each one rides on soft springs over two bogies. Units: metres, seconds, coach masses.
import {curv,cant,noise,clamp} from './route.js';
const SLACK=.022,K=950,C=26,H=1/240,G=9.81;
// small unevenness of the rails, a function of place, so both ends of a coach meet the same bump in turn
const bump=s=>((noise(s/7.3,1.7)-.5)*.0105+(noise(s/2.6,8.2)-.5)*.0042);
const wander=s=>((noise(s/11,4.4)-.5)*.016+(noise(s/3.9,6.6)-.5)*.004);
export class Dynamics{constructor(cars){this.cars=cars;const n=cars.length;this.n=n;this.m=cars.map(c=>c.loco?2.3:1);this.M=this.m.reduce((a,b)=>a+b);this.gap=cars.map((c,i)=>i?c.c-cars[i-1].c:0);this.x=new Float64Array(n);this.v=new Float64Array(n);this.brk=new Float64Array(n);this.body=cars.map(()=>({y:[0,0],vy:[0,0],lat:[0,0],vl:[0,0],roll:0,vr:0}));this.a=0;this.drive=0;this.t=0;this.rest=0}
 get front(){return this.x[0]+this.cars[0].L/2}
 reset(front,v){this.cars.forEach((c,i)=>{this.x[i]=front-c.c;this.v[i]=v;this.brk[i]=0});this.a=this.drive=0;for(const b of this.body){b.y=[0,0];b.vy=[0,0];b.lat=[0,0];b.vl=[0,0];b.roll=b.vr=0}}
 // want = speed asked for. Only the locomotive pulls; every vehicle brakes, the rear ones a moment later
 step(dt,want){const n=this.n,steps=Math.max(1,Math.ceil(dt/H)),h=dt/steps,F=new Float64Array(n);
  for(let k=0;k<steps;k++){const v=this.v,x=this.x,v0=v[0];this.t+=h;const drag=u=>u>0?.012+.000026*u*u:0;
   // driver: limited pull (weaker as speed rises), service braking, and no sudden jerks
   const pull=Math.min(.72,15/Math.max(v0,1)),ask=clamp((want-v0)*.7,-1.05,pull);const rate=ask<this.a?1.1:.65;this.a+=clamp(ask-this.a,-rate*h,rate*h);
   const tr=Math.max(0,this.a),br=Math.max(0,-this.a);let D=0;for(let i=0;i<n;i++)D+=this.m[i]*drag(v[i]);F.fill(0);F[0]=tr*this.M+(want>.05?D*clamp(1+(want-v0)*.5,0,1.2):0);
   for(let i=0;i<n;i++){const lag=.18+i*.11;this.brk[i]+=(br-this.brk[i])*h/lag;F[i]-=this.m[i]*((v[i]>.001?this.brk[i]:0)+drag(v[i]))}
   for(let i=1;i<n;i++){const ext=(x[i-1]-x[i])-this.gap[i],e=Math.abs(ext)>SLACK?ext-Math.sign(ext)*SLACK:0,rel=v[i-1]-v[i];const f=K*e+(e?C:3.2)*rel;F[i-1]-=f;F[i]+=f}
   for(let i=0;i<n;i++){v[i]+=F[i]/this.m[i]*h;if(v[i]<0)v[i]=0}
   if(want<.03&&v[0]<.05){for(let i=0;i<n;i++)v[i]*=Math.max(0,1-6*h);if(v[0]<.004)v.fill(0)}
   for(let i=0;i<n;i++)x[i]+=v[i]*h;
   for(let i=0;i<n;i++)this.ride(i,h)}
  return this.front}
 ride(i,h){const c=this.cars[i],b=this.body[i],u=this.v[i],x=this.x[i],stiff=c.loco?1.45:1,w=2*Math.PI*1.25*stiff,z=.22,acc=(this.v[i]-(b.pv??u))/h;b.pv=u;b.acc=(b.acc||0)+(clamp(acc,-2,2)-(b.acc||0))*Math.min(1,h*7);
  const sp=clamp(u/9,0,1);
  for(let e=0;e<2;e++){const s=x+(e?-c.B:c.B),pitch=(e?-1:1)*b.acc*(c.loco?.0035:.0050);
   // vertical: spring follows the rail's bumps; nose lifts slightly when pulling and dips when braking
   const t=(bump(s)*sp+pitch)*1.0;b.vy[e]+=(w*w*(t-b.y[e])-2*z*w*b.vy[e])*h;b.y[e]=clamp(b.y[e]+b.vy[e]*h,-.022,.022);
   const wl=2*Math.PI*1.05*stiff,tl=wander(s)*sp;b.vl[e]+=(wl*wl*(tl-b.lat[e])-2*.28*wl*b.vl[e])*h;b.lat[e]=clamp(b.lat[e]+b.vl[e]*h,-.024,.024)}
  // roll: leans out of the curve by whatever the banking does not cancel
  const out=u*u*curv(x)-G*-cant(x),wr=2*Math.PI*.72*stiff,tr=clamp(out*.0105,-.026,.026)+(b.lat[0]+b.lat[1])*.16;b.vr+=(wr*wr*(tr-b.roll)-2*.30*wr*b.vr)*h;b.roll=clamp(b.roll+b.vr*h,-.032,.032)}}
