// Station stops. A small state machine: it tells the driver how fast to go, opens and closes the doors,
// and says when people may get on and off. Doors never move unless the train is standing still.
import {STATIONS,clamp} from './route.js';
export const MARK=82;                                              // the engine's front stands this far past the middle of the platform
export const DWELL={short:15,normal:30,long:60,none:0};            // seconds with the doors open; none = pass through
const BRAKE=.42,TIME={STOPPED:1.7,DOORS_OPENING:2.4,DOORS_CLOSING:2.4,DEPARTURE_SIGNAL:2.6};
export class Stops{constructor(mode='normal'){this.mode=mode;this.i=0;this.state='CRUISING';this.t=0;this.doors=0;this.left=0;this.d=1e9;this.error=null;this.log=[];this.hurry=false;this.over=0;this.busy=()=>0;this.guest=()=>false;this.clear=()=>true}
 get mark(){return STATIONS[this.i].s+MARK}
 get dwell(){return DWELL[this.mode]||DWELL.normal}
 // the last station always has a stop, even when the train passes the others
 get calls(){return this.mode!=='none'||this.i===13}
 get standing(){return/STOPPED|DOORS|PASSENGERS|DWELL|SIGNAL/.test(this.state)}
 get open(){return/PASSENGERS|DWELL/.test(this.state)}
 get waiting(){return this.open&&!this.hurry&&this.left<=5&&this.guest()}
 get exiting(){return this.state==='PASSENGERS_EXITING'} get boarding(){return this.state==='PASSENGERS_BOARDING'}
 // the platform whose starter signal is held at red
 get hold(){return this.calls&&this.d<1500&&!/SIGNAL|ACCEL/.test(this.state)?STATIONS[this.i].s:null}
 to(s){this.state=s;this.t=0;this.log.push(s);if(this.log.length>40)this.log.shift()}
 // after a jump: find the next stop; exactly on a mark means the train is already standing there
 reset(S){this.doors=0;this.left=0;let i=STATIONS.findIndex(t=>t.s+MARK>=S.s-.6);if(i<0)i=13;this.i=i;this.d=this.mark-S.s;this.to('CRUISING');if(Math.abs(this.d)<.6&&this.calls){S.v=0;this.doors=1;this.over=0;this.hurry=false;this.left=Math.min(this.dwell,14);this.to('STATION_DWELL')}}
 skip(){if(this.open){this.left=0;this.hurry=true;return true}return false}
 // returns the highest speed allowed now, in metres a second
 step(dt,S,cruise){if(this.standing&&!S.done&&Math.abs(this.mark-S.s)>2)this.reset(S);this.t+=dt;const d=this.d=this.mark-S.s,v=S.v,st=this.state,T=TIME[st];
  if(this.standing){const still=v<.002;
   if(st==='STOPPED'){if(still&&this.t>T)this.to('DOORS_OPENING')}
   else if(st==='DOORS_OPENING'){if(still)this.doors=clamp(this.t/T);if(this.doors===1){this.left=this.dwell;this.over=0;this.hurry=false;this.to('PASSENGERS_EXITING')}}
   else if(this.open){// the train waits while a visitor walks about outside, until told to leave
    this.left=Math.max(this.guest()&&!this.hurry?Math.min(5,this.left):0,this.left-dt);const f=1-this.left/this.dwell;if(this.left<=0){// nobody is shut in a door; those already queueing get a little longer, unless told to leave now
     this.over+=dt;const b=this.busy();if(this.clear()&&b<2&&(b<1||this.hurry||this.over>25))this.to('DOORS_CLOSING');else if(st!=='STATION_DWELL')this.to('STATION_DWELL')}else if(st==='PASSENGERS_EXITING'&&f>.35)this.to('PASSENGERS_BOARDING');else if(st==='PASSENGERS_BOARDING'&&f>.75)this.to('STATION_DWELL')}
   else if(st==='DOORS_CLOSING'){this.doors=clamp(1-this.t/T);if(this.doors===0){if(this.i===13){S.done=1;S.wait=0;this.to('STOPPED');this.t=-1e9}else this.to('DEPARTURE_SIGNAL')}}
   else if(st==='DEPARTURE_SIGNAL'&&this.t>T)this.to('ACCELERATING');
   return 0}
  if(st==='ACCELERATING'){if(d<-110||v>cruise*.93){if(this.i<13)this.i++;this.to('CRUISING')}return cruise}
  if(!this.calls){if(d<-60&&this.i<13)this.i++;if(st!=='CRUISING')this.to('CRUISING');return cruise}
  if(d<-3){if(this.i<13){this.i++;this.to('CRUISING')}return this.i<13?cruise:0}      // stops were switched on after the mark
  // braking curve: what is left after the brakes' own delay, then a slow crawl on to the mark
  const lim=Math.max(d>.16?.22:0,Math.sqrt(2*BRAKE*Math.max(0,d-.12-v*1.25)));
  if(d<.16&&v<.02){this.error=d;this.to('STOPPED');return 0}
  if(d<22){if(st!=='PLATFORM_ALIGNMENT')this.to('PLATFORM_ALIGNMENT')}else if(lim<v+.6){if(st!=='BRAKING')this.to('BRAKING')}else if(d<1000&&st==='CRUISING')this.to('APPROACHING_STATION');
  return Math.min(cruise,lim)}}
