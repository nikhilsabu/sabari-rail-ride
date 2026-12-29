// The camera: scene buffer, depth of field, shutter blur, and the final film grade.
import * as THREE from 'three';
import {Q} from './quality.js';
import {IN} from './storm.js';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const quad=(uniforms,fragmentShader)=>new FullScreenQuad(new THREE.ShaderMaterial({uniforms,vertexShader:VS,fragmentShader,depthTest:false,depthWrite:false}));

// multisampled scene image with a depth texture of its own, so every later pass can trust the depth
export class ScenePass extends Pass{constructor(scene,camera){super();this.scene=scene;this.camera=camera;this.needsSwap=false;
  this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:Q.msaa,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)})}
 setSize(w,h){this.rt.setSize(w,h)}
 render(r){r.setRenderTarget(this.rt);r.clear();r.render(this.scene,this.camera)}}

export class LensPass extends Pass{constructor(src,camera,trk,small){super();this.src=src;this.camera=camera;this.last=new THREE.Matrix4();this.fresh=true;
  this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});
  this.d={tD:{value:null},tZ:{value:null},nf:{value:new THREE.Vector2()},px:{value:new THREE.Vector2()},focus:{value:new THREE.Vector2(12,60)},ap:{value:1}};
  // depth of field: thin-lens style blur with an in-focus zone that covers the train
  this.dof=quad(this.d,`varying vec2 u;uniform sampler2D tD,tZ;uniform vec2 nf,px,focus;uniform float ap;
float lz(vec2 p){float z=texture2D(tZ,p).x;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
float coc(float z){return z<focus.x?-ap*min((focus.x-z)/max(z,.6)*1.5,1.):ap*.62*smoothstep(0.,1.,(z-focus.y)/(z+focus.y*1.6));}
void main(){vec4 c=texture2D(tD,u);float z=lz(u),r0=coc(z);vec3 s=c.rgb;float w=1.;float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
 const int K=${small?12:26};for(int i=0;i<K;i++){float f=sqrt((float(i)+.5)/float(K)),t=float(i)*2.39996+a;vec2 o=u+vec2(cos(t),sin(t))*f*ap*px;float zs=lz(o),rs=coc(zs);float reach=f*ap;
  // near blur may spill over sharp things, far blur may not
  float k=rs<0.?smoothstep(reach-1.,reach+1.,-rs+.5):smoothstep(reach-1.,reach+1.,min(abs(rs),abs(r0))+.5);vec3 q=min(texture2D(tD,o).rgb,vec3(9.));float hl=1.+smoothstep(.8,3.,dot(q,vec3(.33)))*1.2;s+=q*k*hl;w+=k*hl;}
 gl_FragColor=vec4(s/w,1.);}`);
  this.m={...IN,tD:{value:null},tZ:{value:null},iV:{value:new THREE.Matrix4()},pV:{value:new THREE.Matrix4()},tTrk:{value:trk.t},box:{value:trk.box},uS:{value:0},uLen:{value:1},uMove:{value:new THREE.Vector3()},amt:{value:.5}};
  // shutter blur: the world streaks past, the train travels with the camera and stays sharp
  this.mb=quad(this.m,`varying vec2 u;uniform sampler2D tD,tZ,tTrk;uniform mat4 iV,pV;uniform vec4 box;uniform vec3 uMove;uniform float uS,uLen,amt,uIn;uniform mat4 uCar;
vec3 wp(vec2 p,float z){vec4 q=iV*vec4(p*2.-1.,z*2.-1.,1.);return q.xyz/q.w;}
float onTrain(vec3 p){vec4 k=texture2D(tTrk,(p.xz-box.xy)*box.zw);float al=uS-k.g;return step(.9,k.a)*step(abs(k.r),2.15)*step(-1.2,al)*step(al,uLen+1.)*step(1.35,p.y-k.b);}
void main(){float z=texture2D(tZ,u).x;vec3 p=wp(u,z);if(uIn>.5){vec3 q=abs((uCar*vec4(p,1.)).xyz);if(q.x<1.8&&q.z<12.&&q.y>1.1&&q.y<4.1){gl_FragColor=vec4(texture2D(tD,u).rgb,1.);return;}}float tr=onTrain(p);vec4 b=pV*vec4(p-uMove*tr,1.);vec2 v=(u-(b.xy/b.w*.5+.5))*amt;if(b.w<=0.)v=vec2(0.);float l=length(v);v*=min(1.,.020/max(l,1e-5));
 vec3 c=texture2D(tD,u).rgb;if(l<.0006){gl_FragColor=vec4(c,1.);return;}float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5,w=1.;
 const int K=${small?6:10};for(int i=0;i<K;i++){vec2 o=u+v*((float(i)+.5+j)/float(K)-.5);float zs=texture2D(tZ,o).x;float k=1.;if(tr<.5)k=1.-onTrain(wp(o,zs))*step(zs,z);c+=texture2D(tD,o).rgb*k;w+=k;}
 gl_FragColor=vec4(c/w,1.);}`)}
 setSize(w,h){this.rt.setSize(w,h);this.d.px.value.set(1/w,1/h);this.d.ap.value=h/1080*6.2}
 render(r,write,read){const c=this.camera,vp=new THREE.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);this.d.tZ.value=this.m.tZ.value=this.src.depthTexture;this.d.nf.value.set(c.near,c.far);this.d.tD.value=read.texture;
  const mv=this.m.amt.value>0&&!this.fresh;r.setRenderTarget(mv?this.rt:write);this.dof.render(r);
  if(mv){this.m.tD.value=this.rt.texture;this.m.iV.value.copy(vp).invert();this.m.pV.value.copy(this.last);r.setRenderTarget(write);this.mb.render(r)}this.last.copy(vp);this.fresh=false}}

// runs after ACES, on display values. Shadows lean blue-green, highlights lean gold, strong colours are held back.
export const GRADE={uniforms:{tDiffuse:{value:null},t:{value:0},sat:{value:1},px:{value:new THREE.Vector2(1,1)},grain:{value:1}},vertexShader:VS,fragmentShader:`uniform sampler2D tDiffuse;uniform float t,sat,grain;uniform vec2 px;varying vec2 u;
float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
float g1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 c=texture2D(tDiffuse,u).rgb;const vec3 Y=vec3(.2126,.7152,.0722);
 // a touch of lens softness recovery, well short of digital sharpening
 vec3 b=(texture2D(tDiffuse,u+vec2(px.x,0.)).rgb+texture2D(tDiffuse,u-vec2(px.x,0.)).rgb+texture2D(tDiffuse,u+vec2(0.,px.y)).rgb+texture2D(tDiffuse,u-vec2(0.,px.y)).rgb)*.25;c=max(c+(c-b)*.18,0.);
 float l=dot(c,Y);
 // film saturation: vivid colours are compressed first, greens a little more than the rest
 float ch=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));float gr=clamp((c.g-max(c.r,c.b))*5.,0.,1.);c=mix(vec3(l),c,sat*(.94-.26*ch-.13*gr));
 // split tone
 float sh=1.-smoothstep(.0,.42,l),hi=smoothstep(.42,.95,l);
 c+=(vec3(-.020,.006,.014)*sh*smoothstep(0.,.10,l)+vec3(.026,.010,-.026)*hi);c*=mix(vec3(1.),vec3(.93,1.012,1.045),sh*.75);c*=mix(vec3(1.),vec3(1.035,1.0,.925),hi*.8);
 // gentle film curve: soft toe, soft shoulder
 c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.26);c=c*(1.-.022)+vec3(.010,.013,.015);
 vec2 q=(u-.5)*vec2(1.05,.95);c*=1.-.40*smoothstep(.12,.62,dot(q,q)*1.35);
 float n=(g1(gl_FragCoord.xy*.72+h(vec2(t,1.3))*311.)+h(gl_FragCoord.xy*.013+t)*.6-.8);float a=.030*grain*(.35+.65*smoothstep(0.,.25,l))*(1.-.65*smoothstep(.55,1.,l));c+=n*a;
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`};
