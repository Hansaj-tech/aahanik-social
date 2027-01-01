// The leaderboard podium, crown and star (public/leaderboard), as 3D scenes in the trophy's style. Needs `three`, `opentype.js`
// and Inter-SemiBold.ttf, which the app does not use: bundle with esbuild, open in Chrome, and save each picture in OUT.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js'
import { Font } from 'three/addons/loaders/FontLoader.js'
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js'
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import ttf from './Inter-SemiBold.ttf'
const font=new Font(new TTFLoader().parse(ttf.buffer.slice(ttf.byteOffset,ttf.byteOffset+ttf.byteLength)))
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.toneMapping=T.NoToneMapping;document.body.append(r.domElement)
// Each colour runs deep, middle, light, glare (linear values). `size` is the speck size in pixels, 0 for none.
const RAMP={orange:[[.66,.06,0],[1,.15,.004],[1,.31,.06],[1,.66,.36]],silver:[[.15,.16,.23],[.34,.36,.46],[.56,.58,.69],[1,1,1]],bronze:[[.17,.035,.014],[.45,.13,.055],[.70,.29,.15],[1,.72,.52]],gold:[[.8,.25,0],[1,.45,.005],[1,.66,.06],[1,.92,.55]],cream:[[.95,.42,.16],[1,.80,.58],[1,.95,.86],[1,1,1]],white:[[.45,.47,.58],[.86,.87,.92],[1,1,1],[1,1,1]],sand:[[.55,.2,.09],[1,.68,.46],[1,.86,.7],[1,1,1]]}
const mat=(name,size=0,amount=1)=>{const m=new T.MeshStandardMaterial({side:T.DoubleSide}),v=a=>`vec3(${a.map(x=>x.toFixed(3)).join(',')})`,[d,c,l,g]=RAMP[name].map(v)
m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;')
sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vP;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float specks(vec2 p,float size,float amount){vec2 g=p/size,i=floor(g);vec2 o=vec2(h1(i+3.1),h1(i+7.7))*.4+.3;float d=length(fract(g)-o);return step(h1(i+1.3),amount)*(1.-smoothstep(.18,.34,d));}`).replace('#include <opaque_fragment>',`
vec3 N=normalize(normal);vec2 F=gl_FragCoord.xy;
float front=clamp(dot(N,normalize(vec3(-.15,.35,1.))),0.,1.);
float band=pow(clamp(dot(N,normalize(vec3(-.72,-.08,.66))),0.,1.),8.);
float side=pow(clamp(dot(N,normalize(vec3(.72,.12,.68))),0.,1.),9.);
float top=pow(clamp(N.y,0.,1.),3.);
float flat_=smoothstep(.985,1.,N.z);
float sheen=flat_*BLOCK*(.2*smoothstep(.1,.5,vP.y/HALF)+.14*pow(abs(vP.x)*2.,4.)+.08*smoothstep(.2,-.5,vP.x));
float lit=clamp(.12+.38*front+.72*band+.34*side+.46*top+sheen-.35*pow(1.-abs(N.z),3.)*(1.-top),0.,1.);
vec3 col=mix(${d},${c},smoothstep(.08,.44,lit));col=mix(col,${l},smoothstep(.42,.7,lit));col=mix(col,${g},smoothstep(.68,1.,lit));
if(${size.toFixed(1)}>0.){float z=max(${size.toFixed(1)},.01);
float patchy=smoothstep(.42,.8,n1(F/(z*30.))*.7+n1(F/(z*12.))*.3);
float amt=clamp(smoothstep(.5,.95,lit)*.6+patchy*.34+.02,0.,.7)*${amount.toFixed(2)};
mat2 a1=mat2(.8,.6,-.6,.8),a2=mat2(.45,.893,-.893,.45);
float sp=max(max(specks(F,z,amt*.8),specks(a1*F+31.,z*1.3,amt*.7)),specks(a2*F+77.,z*1.8,amt*.3));
col=mix(col,${g}*.25+.75,sp*.85);}
outgoingLight=col;
#include <opaque_fragment>`).replaceAll('BLOCK',m.userData.half?'1.':'0.').replaceAll('HALF',(m.userData.half??1).toFixed(3))};m.customProgramCacheKey=()=>name+size+amount+(m.userData.half??0);return m}
const smooth=(g,a=.7)=>{g.deleteAttribute('uv');return toCreasedNormals(g,a)}
const V=p=>new T.Vector2(...p)
const OUT={}
const save=(name,x,y,w,h,outW)=>{let src=r.domElement,sw=w,sh=h,dw=w;while(dw>outW){dw=Math.max(outW,Math.round(dw/2));const c=document.createElement('canvas');c.width=dw;c.height=Math.round(dw*h/w);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,x,y,sw,sh,0,0,c.width,c.height);src=c;x=y=0;sw=c.width;sh=c.height}OUT[name]=[src.toDataURL('image/webp',.8),src.width,src.height]}
// --- podium: one camera for all three, looking straight ahead, so the fronts stay square and line up in the page
const U=780,ROWS=2.1,Z=8,EYE=3.5
r.setSize(3*U,Math.round(ROWS*U))
const cam=new T.PerspectiveCamera();cam.position.set(0,EYE,Z);cam.matrixAutoUpdate=true;cam.updateProjectionMatrix=()=>{};const n=1,k=n/Z;cam.projectionMatrix.makePerspective(-1.5*k,1.5*k,(ROWS-EYE)*k,-EYE*k,n,40);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
const D=.95
for(const [place,x,h,colour,num] of [[1,0,1.7,'orange','cream'],[2,-1,1.38,'silver','white'],[3,1,1.16,'bronze','sand']]){
 const s=new T.Scene(),m=mat(colour,6,.6);m.userData.half=h/2
 const box=new T.Mesh(new RoundedBoxGeometry(.985,h+.4,D,10,.05),m);m.userData.half=(h+.4)/2;box.position.set(x,(h-.4)/2,-D/2);s.add(box)
 const t=new TextGeometry(String(place),{font,size:.47,depth:.05,curveSegments:24,bevelEnabled:true,bevelThickness:.05,bevelSize:.028,bevelSegments:12});t.computeBoundingBox();const b=t.boundingBox;t.translate(-(b.min.x+b.max.x)/2,-(b.min.y+b.max.y)/2,0)
 const o=new T.Mesh(smooth(t,1.1),mat(num));o.position.set(x,h-.44,.02);s.add(o)
 r.setClearColor(0,0);r.render(s,cam)
 const topY=EYE-(EYE-h)*Z/(Z+D),px=Math.ceil((topY+.01)*U);save('podium-'+place,Math.round((x+1)*U),Math.round(ROWS*U)-px,U,px,390)}
// --- crown and star
const small=(name,build,out)=>{r.setSize(1024,1024);const s=new T.Scene(),c=new T.PerspectiveCamera(20,1,.1,50);c.position.set(0,1.1,9);c.lookAt(0,0,0);build(s);r.render(s,c);save(name,0,0,1024,1024,out)}
small('crown',s=>{const g=new T.Group(),m=mat('gold',7,.9),A=new T.Shape()
 // flat silhouette, puffed up
 A.moveTo(-.95,-.62);A.quadraticCurveTo(0,-.86,.95,-.62);A.lineTo(1.2,.42);A.quadraticCurveTo(1.18,.52,1.08,.45);A.lineTo(.58,.02);A.lineTo(.08,.78);A.quadraticCurveTo(0,.88,-.08,.78);A.lineTo(-.58,.02);A.lineTo(-1.08,.45);A.quadraticCurveTo(-1.18,.52,-1.2,.42);A.closePath()
 const e=new T.ExtrudeGeometry(A,{depth:.16,bevelEnabled:true,bevelThickness:.17,bevelSize:.12,bevelSegments:18,curveSegments:24});e.translate(0,0,-.08);g.add(new T.Mesh(smooth(e,.9),m))
 for(const [x,y,R] of [[-1.2,.62,.2],[0,1.02,.23],[1.2,.62,.2]]){const b=new T.Mesh(new T.SphereGeometry(R,48,32),m);b.position.set(x,y,0);g.add(b)}
 for(const [x,y,R] of [[-.56,-.4,.1],[0,-.44,.13],[.56,-.4,.1]]){const b=new T.Mesh(new T.SphereGeometry(R,40,24),mat('orange',0));b.position.set(x,y,.24);b.scale.z=.6;g.add(b)}
 g.rotation.set(.1,-.22,.0);g.position.y=-.1;s.add(g)},216)
small('star',s=>{const sh=new T.Shape(Array.from({length:160},(_,i)=>{const t=i/160*Math.PI*2,k=1.05*(.69+.38*Math.pow((1+Math.cos(4*t))/2,1.3));return V([k*Math.cos(t),k*Math.sin(t)])}));const e=new T.ExtrudeGeometry(sh,{depth:.28,bevelEnabled:true,bevelThickness:.26,bevelSize:.17,bevelSegments:16,curveSegments:1});const o=new T.Mesh(smooth(e,1.2),mat('gold',0));o.rotation.set(0,.28,.58);s.add(o)},96)
window.OUT=OUT;document.title='done'
