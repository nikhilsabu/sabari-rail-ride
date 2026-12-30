// The train that comes the other way. The line is a single track, so two trains can only pass where a station has a
// second line: Angamaly, Kalady, Muvattupuzha and Erumeli. Positions are metres from the middle of the station (p = its
// front; it runs towards smaller numbers, and its coaches stand behind it at larger ones).
import * as THREE from 'three';
import {STATIONS,clamp,rail,cant} from './route.js';
import {loopOff} from './town.js';
import {MARK} from './stops.js';
import {TRAIN} from './train.js';
// stand: waits at platform 2 all the time. wait: stands there until our train is in, then leaves down the line we came
// from. through: runs past without stopping while we stand at platform 1.
const KIND={0:'stand',1:'through',5:'wait',13:'wait'},REST=-100,HOME=262,RUN=13.9,OPEN=22;
export class Other{constructor(train,stops){this.train=train;this.stops=stops;this.twin=train.twin();this.i=-1;this.on=false;this.p=REST;this.v=0;this.t=0;this.state='gone';this.horn=null;this.last=null;stops.clear=()=>this.clear}
 get st(){return STATIONS[this.i]}
 // may our train be sent out? Not while the other one still needs the single line ahead
 get clear(){return!(this.kind==='through'&&(this.state==='far'||this.state==='run')&&this.p>-60)}
 get here(){return this.stops.standing&&this.stops.i===this.i}
 set(state){this.state=state;this.t=0}
 begin(i,S){this.i=i;this.v=0;this.p=REST;this.horn=null;const left=STATIONS[i].s+MARK-S.s;this.kind=KIND[i];if(this.kind==='through'&&!this.stops.calls)this.kind='wait';
  if(this.kind==='stand')this.set('stand');else if(left<-6)this.set('gone');else this.set(this.kind==='wait'?'stand':'far')}
 step(dt,S){let i=-1,m=1900;for(const k in KIND){const d=Math.abs(STATIONS[k].s-S.s);if(d<m){m=d;i=+k}}
  if(i<0){this.i=-1;this.state='gone';this.last=S.s;return}
  if(i!==this.i||this.last===null||Math.abs(S.s-this.last)>60)this.begin(i,S);this.last=S.s;this.t+=dt;const st=this.st,left=st.s+MARK-S.s;
  if(this.kind==='through'&&!this.stops.calls&&this.p>100&&/far|run/.test(this.state)){this.kind='wait';this.p=REST;this.v=0;this.set(left>500?'stand':'gone')}
  let want=0;
  if(this.state==='far'){if(left<1100){this.p=240+RUN*(left/17+12);this.v=RUN;this.set('run')}else return}
  if(this.state==='stand'&&this.kind==='wait'){const tail=S.s-TRAIN-st.s;if(!(tail>-100&&left>-1e4&&(this.here||!this.stops.calls)))this.t=0;if(this.t>(this.i===13?11:7)){this.horn=[.5,1.1];this.set('run')}}
  if(this.state==='run'){want=this.p<-250?OPEN:RUN;if(this.kind==='through'&&this.p>HOME&&!this.here)want=Math.min(want,Math.sqrt(2*.45*Math.max(0,this.p-HOME-3)))}
  const old=this.p;this.v+=clamp(want-this.v,-.6*dt,.32*dt);if(this.v<.03&&want<.05)this.v=0;this.p-=this.v*dt;
  if(this.kind==='through'&&old>300&&this.p<=300&&this.here)this.horn=[1.7];
  // the push of air as its front goes by each of our coaches
  const D=this.train.dyn;for(let k=0;k<D.n;k++){const d=D.x[k]-st.s;if(old>d&&this.p<=d&&this.v>3){const f=.016*this.v/RUN,B=D.body[k];B.vl[0]-=f;B.vl[1]-=f*.8;B.vr-=f*.4}}
  if(this.p<-1600)this.set('gone')}
 // a point on its track
 at(d,y,v,x=0){return rail(this.st.s+d,loopOff(d)+x,y,v)}
 draw(cam){let on=this.state!=='gone'&&this.state!=='far'&&this.i>=0;if(on){this._v??=new THREE.Vector3();const d=clamp(0,this.p,this.p+TRAIN);on=[this.p,this.p+TRAIN/2,this.p+TRAIN].some(q=>this.at(q,1,this._v).distanceTo(cam)<900)}this.on=on;this.twin.show(on);if(on)this.twin.place(this)}
 get text(){if(this.state==='gone'||this.state==='far')return'Empty';if(this.kind==='stand')return'A train is standing there';if(this.state==='stand')return'A train is waiting there for us to arrive';if(this.p>90)return'A train is coming the other way';if(this.p>-133)return this.kind==='through'?'A train is running through':'A train is leaving';return'Empty'}}
