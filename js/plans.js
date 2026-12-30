// One plan for each of the 14 stations: size, shelter, building, yard and what the place is known for.
// The builder, the passengers, the walker and the sellers all read the same plan, so walls and people always agree.
// Beyond Kalady no station has been built: these are designs in the manner of Kerala, not drawings of real buildings.
// can: shelter [kind, from, to]; b: building [kind, length, wall tint]; two: loop line and second platform; yard: 2 town, 1 small, 0 lane
export const PLANS=[
 {size:2,two:1,can:['lattice',-66,74],fob:'#2f6b52',b:['modern',48,'#eef2f0'],yard:2,autos:9,bikes:22,shops:5,bus:2,extra:[],tag:'The junction with the main line'},
 {size:2,two:1,can:['lattice',-66,74],fob:'#2f62a6',b:['long',48,'#ffffff'],yard:2,autos:7,bikes:20,shops:5,bus:0,extra:[],tag:'On the bank of the Periyar'},
 {size:1,two:0,can:['tile',-46,46],b:['gable',24,'#f6dfb4'],yard:1,autos:4,bikes:12,shops:3,bus:0,extra:['timber'],tag:'Timber and plywood town'},
 {size:0,two:0,can:['tile',-17,15],b:['hut',9,'#dfe8d2'],yard:0,autos:2,bikes:0,shops:0,bus:0,extra:['lemongrass'],tag:'Home of a lemongrass research station'},
 {size:2,two:0,can:['wing',-66,74],b:['gable',48,'#fbf4e6'],yard:2,autos:6,bikes:16,shops:4,bus:1,extra:['jeeps','church'],tag:'The way up to Munnar'},
 {size:2,two:1,can:['lattice',-66,74],fob:'#a5482f',b:['court',48,'#f8e6c2'],yard:2,autos:8,bikes:20,shops:5,bus:2,extra:[],tag:'Where three rivers meet'},
 {size:0,two:0,can:['slab',-16,24],b:['hut',12,'#f7e3a6'],flat:1,band:'#2f6b52',yard:0,autos:2,bikes:0,shops:0,bus:0,extra:['pineapple'],tag:'The pineapple market'},
 {size:2,two:0,can:['wing',-66,74],b:['modern',48,'#e3ecef'],yard:2,autos:8,bikes:20,shops:5,bus:2,extra:['jeeps'],tag:'Gateway to the high ranges'},
 {size:0,two:0,can:['tile',-13,17],b:['hut',8,'#e9d3c4'],yard:0,autos:1,bikes:0,shops:0,bus:0,extra:['rubber'],tag:'A stop among rubber trees'},
 {size:1,two:0,can:['tile',-40,40],b:['court',24,'#fbeacb'],yard:1,autos:4,bikes:10,shops:2,bus:0,extra:['temple'],tag:'For the four Nalambalam temples'},
 {size:1,two:0,can:['slab',-44,44],band:'#3a5f8f',b:['gable',24,'#ffffff'],yard:1,autos:4,bikes:10,shops:2,bus:0,extra:['church'],tag:'For the shrine of St Alphonsa'},
 {size:0,two:0,can:['slab',-15,17],band:'#8c4a2f',b:['hut',10,'#d9a083'],yard:0,autos:1,bikes:0,shops:0,bus:0,extra:['chapel'],tag:'A small stop in the hills'},
 {size:1,two:0,can:['wing',-42,42],roof:'#6f927b',b:['long',24,'#e6efe0'],yard:1,autos:4,bikes:12,shops:3,bus:0,extra:['rubber','jeeps'],tag:'Rubber country'},
 {size:2,two:1,can:['lattice',-66,74],fob:'#8c2a22',b:['hall',48,'#fdeccb'],yard:2,autos:8,bikes:10,shops:4,bus:3,extra:['temple','mosque'],tag:'The end of the line, for Sabarimala pilgrims'}];
export const DEPTH=p=>p.size?-11.26:-8.6,END=p=>p.size?104:100,CX={lattice:-6.9,tile:-6.0,wing:-7.6,slab:-6.7},BAY={lattice:9.25,tile:9.8,wing:10,slab:8};
export const cols=p=>{const [k,a,b]=p.can,n=Math.round((b-a)/BAY[k]);return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)};
// furniture, in metres along and across; everything keeps out of the walking lane between -3.2 and -5.4
export const things=p=>p.size===2?{bench:[-66,-61,-42,-37,24,28.5,60,69],bx:-9.9,bins:[-70,-32,17,52],stalls:[[-20,'tea'],[46,'book']],water:33,trolley:-52}
 :p.size===1?{bench:[-40,-35,-26,20,25,38],bx:-9.9,bins:[-30,31],stalls:[[12.5,'tea']],water:-19,trolley:-46}:{bench:[-11,3.5,11],bx:-7.75,bins:[-3.5],stalls:[],water:null,trolley:null};
export const EXIT=p=>p.size===2?-3.6:p.size===1?-.9:-26,FRONT=p=>p.size?-14.4:-9.05;
export const midB=p=>p.size?-2:-26;                                // middle of the building
// what a platform looks like to somebody walking on it
export function layout(t){const p=t.plan,T=things(p),O=[],bench=[],box=(d,x,hd,hx)=>O.push([d,x,hd,hx]),k=p.can[0],cx=CX[k],half={lattice:.82,tile:.28,wing:.42,slab:.36}[k],E=END(p),dep=DEPTH(p),ex=EXIT(p);
 for(const d of cols(p))box(d,cx,half,half);for(const d of T.bins)box(d,p.size?-5.7:-7.6,.6,.28);for(const [d]of T.stalls)box(d,-9.6,2.15,1.35);
 for(const d of T.bench){box(d,T.bx-.05,1.2,.4);for(let q=0;q<4;q++)bench.push([d+.84-q*.56,T.bx+.06,.46])}
 if(T.trolley!==null)box(T.trolley,-8.2,1.2,.6);if(T.water!==null)box(T.water,-10.1,1.7,.5);for(const d of[-92,94])box(d,-6.2,.3,2.4);
 // lamp posts where the shelter does not reach
 const posts=lampPosts(p);for(const d of posts)box(d,p.size?-9.2:-7.4,.16,.16);
 if(!p.two)for(let q=Math.ceil((t.s-100)/48)*48;q<t.s+100;q+=48)box(q-t.s,-2.95,.38,.38);
 if(p.fob)box(-80,-9.6,8.2,1.15);
 const way=p.size?[[ex-.6,-5.4],[ex-.6,-10.6],[ex,-12.4],[ex+.05,-15.4]]:[[ex,-4.6],[ex,-7.6],[ex,-10.4]];
 const L=p.b[1],m=midB(p),vp=p.size?[...Array(L/4+1)].map((_,i)=>m-L/2+i*4):[];
 return{O,bench,way,cams:[...T.stalls.filter(q=>q[1]==='tea').map(([d])=>[d+2.7,-6.75,1.1]),[67.5,-4.95,2.4],[64.6,-4.9,2.2],[67.5,-7.2,1.0],[19,-4.55,1.3]],end:E-3,vp,keeper:T.stalls.find(q=>q[1]==='tea')?.[0]??null,
  back:d=>p.size?(Math.abs(d-m)<L/2+1?-14.05:dep+.3):dep+.3}}
export const lampPosts=p=>{const [,a,b]=p.can,o=[];for(const d of[-88,-70,-52,-34,-22,24,36,54,72,88])if(d<a-6||d>b+6)if(!(p.fob&&d<-68&&d>-94))o.push(d);return o};
