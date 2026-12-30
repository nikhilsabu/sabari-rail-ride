// Where people sit and walk in each coach. Coaches 1 and 2 (A1, B1) are air-conditioned: nine bays of facing berths on one
// side, berths along the other wall, and the aisle between them, right of the middle. The rest have 20 rows of 2 + 2.
import {ss} from './route.js';
export const PITCH=1.98,BAY0=-7.99,isAC=k=>k===1||k===2,cap=k=>isAC(k)?72:80;
const AISLE=.605;
export const bay=i=>BAY0+i*PITCH;
// middle of the way through, at a given place along the coach; the lobbies at both ends are the same in every coach
export const lane=(k,z=0)=>isAC(k)?AISLE*ss(10.35,9.45,Math.abs(z)):0;
// seat number to [x, z, way it faces: 1 to the rear, -1 to the front]
export function spot(s,k){if(!isAC(k))return[[-1.20,-.64,.64,1.20][s&3],-8.45+(s>>2)*.8975,1];const c=bay(s>>3),j=s&7;return j<6?[[-1.20,-.65,-.10][j%3],c+(j<3?-.70:.70),j<3?1:-1]:[1.235,c+(j===6?-.66:.66),j===6?1:-1]}
// the outside windows show 20 x 4 places in every coach
export function pane(s,k){if(!isAC(k))return s;const [x,z]=spot(s,k),r=Math.max(0,Math.min(19,Math.round((z+8.45)/.8975)));return r*4+(x<-.9?0:x<0?1:x<.9?2:3)}
