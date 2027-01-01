// The leaderboard trophy (public/trophy.webp), as a 3D scene. Needs the `three` package, which the app does not use:
// bundle this with esbuild, open it in Chrome, and save the canvas at 264 x 264 as WebP.
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
const S=512,r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setPixelRatio(2);r.setSize(S,S);document.body.append(r.domElement)
r.toneMapping=T.NoToneMapping;r.shadowMap.enabled=false;r.shadowMap.type=T.PCFSoftShadowMap
const s=new T.Scene();s.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment(),.1).texture;s.environmentIntensity=.42
const c=new T.PerspectiveCamera(20,1,.1,50);c.position.set(0,1.9,12.4);c.lookAt(0,0,0)
const L=(col,i,...p)=>{const l=new T.DirectionalLight(col,i);l.position.set(...p);s.add(l);return l}
const key=L('#ffffff',2.1,-5,4,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=12;key.shadow.normalBias=.04;for(const k of['left','bottom'])key.shadow.camera[k]=-3;for(const k of['right','top'])key.shadow.camera[k]=3
L('#ffffff',.35,4,-2,6);L('#ffffff',1.5,6,3,-1)
// The glitter: small round specks, thickest where the light falls and in soft drifting patches.
const glitter=m=>{m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float specks(vec2 p,float size,float amount){vec2 g=p/size,i=floor(g);vec2 o=vec2(h1(i+3.1),h1(i+7.7))*.4+.3;float d=length(fract(g)-o);return step(h1(i+1.3),amount)*(1.-smoothstep(.18,.34,d));}`).replace('#include <opaque_fragment>',`
vec3 N=normalize(normal);
// One colour, light to deep: a bright band on the left, a softer one on the right, deep between and at the edges.
float front=clamp(dot(N,normalize(vec3(-.15,.35,1.))),0.,1.);
float band=pow(clamp(dot(N,normalize(vec3(-.72,-.08,.66))),0.,1.),8.);
float side=pow(clamp(dot(N,normalize(vec3(.72,.12,.68))),0.,1.),9.);
float top=pow(clamp(N.y,0.,1.),3.);
float lit=clamp(.12+.38*front+.72*band+.34*side+.3*top-.35*pow(1.-abs(N.z),3.),0.,1.);
vec3 col=mix(vec3(.66,.06,.0),vec3(1.,.15,.004),smoothstep(.08,.44,lit));
col=mix(col,vec3(1.,.31,.06),smoothstep(.42,.7,lit));
col=mix(col,vec3(1.,.66,.36),smoothstep(.68,1.,lit));
float patchy=smoothstep(.45,.8,n1(gl_FragCoord.xy/110.)*.7+n1(gl_FragCoord.xy/45.)*.3);
float amt=clamp(smoothstep(.5,.95,lit)*.6+patchy*.3,0.,.7);
mat2 a1=mat2(.8,.6,-.6,.8),a2=mat2(.45,.893,-.893,.45);
float sp=max(max(specks(gl_FragCoord.xy,3.6,amt*.8),specks(a1*gl_FragCoord.xy+31.,4.6,amt*.7)),specks(a2*gl_FragCoord.xy+77.,6.4,amt*.3));
outgoingLight=mix(col,vec3(1.,.9,.74),sp*.85);
#include <opaque_fragment>`)};return m}
const body=glitter(new T.MeshPhysicalMaterial({color:'#9a9a9a',roughness:.42,side:T.DoubleSide}))
const star=new T.MeshPhysicalMaterial({color:'#999'});star.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <opaque_fragment>',`vec3 N=normalize(normal);float t=clamp(.5-gl_FragCoord.y*0.+(.5*vP.x+.87*vP.y)*.95/RR*.5,0.,1.);
vec3 col=mix(vec3(1.,.36,.0),vec3(1.,.72,.05),smoothstep(.0,.95,t));
col=mix(col,vec3(1.,.86,.34),pow(clamp(dot(N,normalize(vec3(-.5,.75,.45))),0.,1.),5.)*.75);col=mix(col,vec3(.95,.3,.0),pow(clamp(dot(N,normalize(vec3(.4,-.8,.3))),0.,1.),3.)*.55);
outgoingLight=col;
#include <opaque_fragment>`.replace('RR','.5'))}
const g=new T.Group(),add=(geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
const V=p=>new T.Vector2(...p),arc=(cx,cy,R,a,b,n=12)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return new T.Vector2(cx+R*Math.cos(t),cy+R*Math.sin(t))})
// a disc with soft edges
const disc=(R,h,y,e=.05)=>add(new T.LatheGeometry([V([0,-h/2]),...arc(R-e,-h/2+e,e,-90,0),...arc(R-e,h/2-e,e,0,90),V([0,h/2])],128),body,0,y)
const wall=new T.SplineCurve([[.12,-.62],[.42,-.58],[.72,-.36],[.88,.0],[.95,.5],[1,1.06]].map(V)).getPoints(100),inside=new T.SplineCurve([[.87,1.06],[.83,.5],[.74,.05],[.5,-.3],[0,-.42]].map(V)).getPoints(80)
add(new T.LatheGeometry([...wall,...arc(.935,1.06,.065,0,180,16),...inside],160),body)
disc(.4,.17,-.68);disc(.31,.14,-.82)
add(new T.CylinderGeometry(.19,.23,.72,64),body,0,-1.2)
disc(.37,.16,-1.56);disc(.72,.4,-1.82,.09)
for(const d of[1,-1]){const p=new T.CatmullRomCurve3([[.9,.78],[1.16,.93],[1.48,.8],[1.53,.42],[1.3,.08],[1.02,-.12],[.78,-.14]].map(([x,y])=>new T.Vector3(d*x,y,0)),false,'centripetal');add(new T.TubeGeometry(p,160,.125,32),body)}
const puffy=(R,depth)=>{const sh=new T.Shape(Array.from({length:160},(_,i)=>{const t=i/160*Math.PI*2,k=R*(.69+.38*Math.pow((1+Math.cos(4*t))/2,1.3));return V([k*Math.cos(t),k*Math.sin(t)])}));let e=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:depth*.9,bevelSize:R*.16,bevelSegments:16,curveSegments:1,steps:1});e.deleteAttribute('uv');e.deleteAttribute('normal');e=mergeVertices(e,1e-4);e.computeVertexNormals();e.center();return e}
g.rotation.set(.2,-.3,.25,'ZYX');g.scale.setScalar(1.04);g.position.set(.06,.36,0);s.add(g)
const st=(R,d,x,y,z,rx,ry,rz)=>{const o=new T.Mesh(puffy(R,d),star);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;s.add(o)}
st(.5,.14,-.86,-.5,1.5,.0,.28,.58);st(.23,.07,1.38,1.2,1.1,0,-.25,.5)
r.render(s,c);document.title='done'
