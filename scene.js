/* 進場 3D 場景：X 光晶片大門。用 three.js r128（和網站共用同一份）。
   XGate.create(canvas) → {layout, frame, look, tap, busy, wrong, enter, lose} */
(()=>{
const T=THREE,PI=Math.PI,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
const FOV=38,TAN=Math.tan(FOV*PI/360),DW=3.3,DH=4.6,PH=4,PY=2.35,ZE=-22;          // 門寬、門高、網頁平面高、中心高、深度
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(20261224);
const C=h=>new T.Color(h).convertSRGBToLinear();
// 發光材質：只加亮、不改透明度，後面的網頁才透得出來
const ADD={transparent:true,depthWrite:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
const NOISE='float h1(vec2 p){return fract(sin(dot(p,vec2(41.7,289.3)))*43758.5);}';

/* 門板圖：紅色頻道是表面刻線，綠色頻道是 X 光照到才看得見的內部，藍色頻道是節點 */
function doorTexture(){
 const W=1024,H=1428,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),cx=W/2,cy=H/2;
 g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';g.lineJoin='round';
 // 內部：中央晶粒、兩側記憶體、外圍電路
 const blk=(x,y,w,h,v)=>{g.fillStyle=`rgb(0,${v},0)`;g.fillRect(x,y,w,h)};
 for(let y=26;y<H-26;y+=21)for(let x=26;x<W-26;x+=21){const d=Math.max(Math.abs(x-cx)/300,Math.abs(y-cy)/440);if(d>1&&rnd()>.35)blk(x,y,rnd()>.5?16:7,rnd()>.5?16:7,28+rnd()*70)}
 blk(cx-290,cy-420,580,840,34);
 for(let j=0;j<24;j++)for(let i=0;i<14;i++)blk(cx-272+i*39,cy-402+j*34,33,28,50+rnd()*rnd()*205);
 for(const s of [-1,1])for(let k=0;k<4;k++){const x=cx+s*395-62,y=cy-420+k*216;blk(x,y,124,190,60);for(let q=0;q<9;q++)blk(x+8,y+10+q*20,108,11,120)}
 g.strokeStyle='rgb(0,150,0)';g.lineWidth=3;for(let k=0;k<7;k++)g.strokeRect(60+k*9,60+k*9,W-120-k*18,H-120-k*18);
 // 表面刻線：從中央往外的走線，尾端是接點
 g.strokeStyle='#f00';g.lineCap='round';
 const dot=(x,y,r)=>{g.fillStyle='#f0f';g.beginPath();g.arc(x,y,r,0,7);g.fill()};
 for(const sx of [-1,1])for(const sy of [-1,1])for(let i=0;i<9;i++){
  const a=40+i*30,o=250+i*11,ex=440-(i%3)*42,ey=150+i*62;g.lineWidth=i%3?4:7;
  g.beginPath();g.moveTo(cx+sx*a,cy+sy*o*.98);const y1=o+40+i*24;g.lineTo(cx+sx*a,cy+sy*y1);const k=Math.min(ex-a,150);g.lineTo(cx+sx*(a+k),cy+sy*(y1+k*.8));g.lineTo(cx+sx*(a+k),cy+sy*Math.min(660,y1+k*.8+ey*.25));g.stroke();dot(cx+sx*(a+k),cy+sy*Math.min(660,y1+k*.8+ey*.25),9)}
 for(const s of [-1,1])for(let i=-5;i<=5;i++){const y=cy+i*34;g.lineWidth=i%2?4:7;g.beginPath();g.moveTo(cx+s*(262-Math.abs(i)*5),y);g.lineTo(cx+s*330,y);g.lineTo(cx+s*(372+Math.abs(i)*8),y+i*9);g.lineTo(cx+s*(455-Math.abs(i)*6),y+i*9);g.stroke();dot(cx+s*(455-Math.abs(i)*6),y+i*9,8)}
 g.lineCap='butt';g.lineWidth=10;g.strokeRect(24,24,W-48,H-48);g.lineWidth=3;g.strokeRect(44,44,W-88,H-88);
 g.lineWidth=12;for(const s of [-1,1]){g.beginPath();g.moveTo(cx+s*9,0);g.lineTo(cx+s*9,H);g.stroke()}
 const t=new T.CanvasTexture(c);t.anisotropy=8;return t}
/* 中央徽章：七層疊片 */
function sealTexture(){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
 const r=g.createRadialGradient(256,200,20,256,256,256);r.addColorStop(0,'#33454f');r.addColorStop(.7,'#141f26');r.addColorStop(1,'#0a1014');g.fillStyle=r;g.beginPath();g.arc(256,256,254,0,7);g.fill();
 for(let i=0;i<7;i++){const y=356-i*31,on=i===3;g.beginPath();g.moveTo(256,y-62);g.lineTo(378,y);g.lineTo(256,y+62);g.lineTo(134,y);g.closePath();g.fillStyle=on?'#ffe7a8':`rgba(24,36,43,.93)`;g.fill();g.lineWidth=on?3:5;g.strokeStyle=on?'#fff6dc':`rgb(${205+i*7},${165+i*9},${90+i*12})`;g.stroke()}
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t}

async function create(canvas){
 const R=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;R.setClearColor(0,0);
 const S=new T.Scene(),cam=new T.PerspectiveCamera(FOV,1,.1,120),U={uT:{value:0},uScan:{value:2},uOn:{value:0},uTap:{value:0},uBad:{value:0},uZ:{value:0}};
 S.fog=new T.Fog(C(0x3a4c55),14,60);

 /* 環境反射：幾條攝影棚燈 */
 {const e=new T.Scene();e.add(new T.Mesh(new T.SphereGeometry(20,24,12),new T.MeshBasicMaterial({color:0x10181d,side:T.BackSide})));
  const lamp=(x,y,z,w,h,c,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
  lamp(0,11,5,12,3,0xfff0d0,9);lamp(-11,3,6,2,12,0xffdf9e,7);lamp(11,3,6,2,12,0xffdf9e,7);lamp(0,1,14,7,1.2,0xcfeaf5,4);lamp(0,-9,4,14,4,0x6b4f22,1.6);
  const p=new T.PMREMGenerator(R);S.environment=p.fromScene(e,.03).texture;p.dispose()}
 S.add(new T.AmbientLight(0x8fa4ad,.25));const key=new T.DirectionalLight(0xffe6b8,1.1);key.position.set(-4,9,9);S.add(key);

 /* 背景 */
 const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{...U,uC:{value:new T.Vector2(0,0)},uA:{value:1}},vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`${NOISE}varying vec2 v;uniform vec2 uC;uniform float uA,uT;void main(){vec2 p=vec2((v.x-uC.x)*uA,v.y-uC.y);float d=length(p*vec2(1.,.85));vec3 c=mix(vec3(.018,.030,.038),vec3(.085,.145,.17),exp(-d*1.5));c+=vec3(.62,.44,.19)*exp(-d*2.9)*.42;
  float a=atan(p.x,p.y);c+=vec3(.75,.58,.30)*pow(max(0.,sin(a*13.+sin(a*5.)+uT*.12)),7.)*exp(-d*2.1)*.07;c+=(h1(gl_FragCoord.xy)-.5)*.012;gl_FragColor=vec4(c,1.);}`}));bg.frustumCulled=false;bg.renderOrder=-100;S.add(bg);

 const W=new T.Group(),anim=[];
 const steel=new T.MeshStandardMaterial({color:C(0x5d6f79),metalness:.95,roughness:.33,envMapIntensity:.9}),gold=new T.MeshStandardMaterial({color:C(0xf0c069),metalness:1,roughness:.25,envMapIntensity:1.25}),
  glow=new T.MeshBasicMaterial({color:C(0xffdf9c),fog:false,toneMapped:false}),dark=new T.MeshStandardMaterial({color:C(0x33424b),metalness:.8,roughness:.5});
 const box=(p,m,w,h,d,x,y,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);p.add(b);return b};
 const inst=(p,geo,m,list)=>{const q=new T.InstancedMesh(geo,m,list.length),o=new T.Object3D();list.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);o.scale.set(a[3],a[4],a[5]);o.rotation.set(0,0,a[6]||0);o.updateMatrix();q.setMatrixAt(i,o.matrix)});q.frustumCulled=false;p.add(q);return q};

 /* 門框：晶片封裝，四邊有金色接腳 */
 function gate(){const g=new T.Group(),J=.52,ow=DW/2+J;
  for(const s of [-1,1]){box(g,steel,J,DH+.5,1.05,s*(DW/2+J/2),(DH+.5)/2,0);box(g,gold,.05,DH,.06,s*(DW/2+.045),DH/2,.54);box(g,glow,.035,DH-.7,.03,s*(DW/2+J*.55),DH/2,.535);box(g,gold,.05,DH+.5,.06,s*(ow-.04),(DH+.5)/2,.54)}
  box(g,steel,ow*2,.62,1.05,0,DH+.31,0);box(g,gold,ow*2,.05,.06,0,DH+.6,.54);box(g,gold,DW,.05,.06,0,DH+.03,.54);box(g,dark,ow*2+.5,.12,1.7,0,.06,.1);box(g,gold,ow*2+.5,.025,.03,0,.105,.96);
  const pins=[],pads=[];for(const s of [-1,1])for(let i=0;i<15;i++){const y=.42+i*.315;pins.push([s*(ow+.12),y,.1,.26,.12,.34],[s*(ow+.25),y,-.06,.07,.12,.55])}
  for(let i=0;i<13;i++)pins.push([(i-6)*.315,DH+.72,.1,.12,.22,.34]);
  for(let i=0;i<9;i++)pads.push([(i-4)*.26,DH+.31,.54,i===4?.16:.1,i===4?.16:.1,.05]);
  inst(g,new T.BoxGeometry(1,1,1),gold,pins);inst(g,new T.BoxGeometry(1,1,1),glow,pads);return g}
 W.add(gate());

 /* 兩扇門 */
 const tex=doorTexture(),dm=new T.MeshStandardMaterial({color:C(0x46606c),metalness:.93,roughness:.36,envMapIntensity:.85,emissive:0xffffff,emissiveIntensity:1});
 dm.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uM:{value:tex}});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 dUv;varying vec2 vD;varying float vF,vX;').replace('#include <begin_vertex>','#include <begin_vertex>\nvD=dUv;vF=step(.5,normal.z);vX=(modelMatrix*vec4(position,1.)).x;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec2 vD;varying float vF,vX;uniform sampler2D uM;uniform float uT,uScan,uOn,uTap,uBad;`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nif(abs(vX)>${(DW/2+.4).toFixed(2)})discard;vec3 mk=texture2D(uM,vD).rgb*vF;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.87,.53,.14),mk.r*.95);roughnessFactor=mix(roughnessFactor,.2,mk.r);`)
  .replace('#include <emissivemap_fragment>',`float yy=vD.y*${DH.toFixed(1)},db=yy-uScan,bn=exp(-db*db*2.2),ln=exp(-db*db*900.)+.4*exp(-abs(db)*22.);
   float rd=length((vD-.5)*vec2(${DW.toFixed(1)},${DH.toFixed(1)})),pu=exp(-pow(rd-fract(uT*.34)*4.2,2.)*7.);vec3 xr=mix(vec3(1.,.80,.45),vec3(.80,.94,1.),smoothstep(.15,.9,mk.g));
   totalEmissiveRadiance=vF*(xr*mk.g*(bn*1.25+uOn*.9)+vec3(1.,.93,.78)*ln*.9+vec3(1.,.72,.30)*mk.r*(.13+pu*.85+uTap*.8+uOn*1.4)+vec3(1.,.88,.6)*mk.b*(.5+pu));
   totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(1.,.22,.12)*mk.r*vF*1.5,uBad);`)};
 const leaf=s=>{const w=DW/2,g=new T.BoxGeometry(w,DH,.24),p=g.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){u[i*2]=(p.getX(i)+s*w/2+DW/2)/DW;u[i*2+1]=p.getY(i)/DH+.5}g.setAttribute('dUv',new T.BufferAttribute(u,2));const m=new T.Mesh(g,dm);m.position.set(s*w/2,DH/2,.18);m.userData.s=s;W.add(m);return m};
 leaf(-1);leaf(1);W.children.slice(-2).forEach(m=>m.name='leaf');

 /* 徽章與三圈轉環 */
 const seal=new T.Group();seal.name='seal';seal.position.set(0,DH/2,.36);W.add(seal);
 {const d=new T.Mesh(new T.CylinderGeometry(.62,.66,.12,64),steel);d.rotation.x=PI/2;seal.add(d);
  const f=new T.Mesh(new T.CircleGeometry(.6,64),new T.MeshBasicMaterial({map:sealTexture(),fog:false,toneMapped:false}));f.position.z=.066;seal.add(f);
  const ring=(r,t,m)=>{const q=new T.Mesh(new T.TorusGeometry(r,t,10,90),m);q.position.z=.05;return q};seal.add(ring(.63,.03,gold));
  [[.77,10,.1,1],[.9,28,.035,-1]].forEach(([r,n,w,dir],k)=>{const g=new T.Group();g.name='ring'+k;g.userData.dir=dir;g.add(ring(r,k?.012:.02,gold));const a=[];for(let i=0;i<n;i++){const t=i/n*2*PI;if(!k||i%7)a.push([Math.cos(t)*r,Math.sin(t)*r,.06,k?.09:.07,w,.05,t])}inst(g,new T.BoxGeometry(1,1,1),k?glow:gold,a);seal.add(g)});}

 /* 兩側：堆疊晶片塔 */
 {const wide=Math.max(0,PH*innerWidth/innerHeight/2-2.9),n=74,a=[],sz=new Float32Array(n*3);let i=0;while(i<n){const s=i%2?1:-1,r=Math.floor(i/2),z=5.2-(r%19)*1.75-rnd()*.6,c=Math.floor(r/19),w=.75+rnd()*.55,h=1.1+rnd()*2.9+c*1.7+(z<-9?1.3:0),d=.75+rnd()*.5;a.push([s*(3.75+c*1.55+rnd()*.35+(z>1?.5:0)+(z<-4?wide:0)),h/2,z,w,h,d]);sz.set([w,h,d],i*3);i++}
  const g=new T.BoxGeometry(1,1,1),m=new T.ShaderMaterial({uniforms:U,vertexShader:`attribute vec3 aS;varying vec3 vL,vS,vW;varying vec3 vN;varying float vZ,vI;${NOISE}void main(){vL=position;vS=aS;vN=normal;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vI=h1(vec2(instanceMatrix[3][0],instanceMatrix[3][2]));vec4 q=viewMatrix*w;vZ=-q.z;gl_Position=projectionMatrix*q;}`,
   fragmentShader:`${NOISE}varying vec3 vL,vS,vW,vN;varying float vZ,vI;uniform float uT,uScan,uOn;void main(){vec3 e=(.5-abs(vL))*vS;float lo=min(min(e.x,e.y),e.z),hi=max(max(e.x,e.y),e.z),md=e.x+e.y+e.z-lo-hi,w=fwidth(md)*.8+.008;
   float ed=1.-smoothstep(w,w*2.,md);vec3 g=mix(vec3(.85,.62,.28),vec3(.62,.80,.86),step(.76,vI));vec3 c=vec3(.030,.046,.055)*(1.+.9*abs(vN.x)+.6*vN.y);
   float ly=fract(vL.y*vS.y*3.4),st=smoothstep(.0,.05,ly)*(1.-smoothstep(.13,.18,ly))*step(abs(vN.y),.5);c+=g*st*(.10+.16*h1(vec2(floor(vL.y*vS.y*3.4),vI*9.)));
   c+=g*(ed*.62+.10*exp(-md*7.));float sc=vW.y-uScan;c+=g*exp(-sc*sc*14.)*.22;c+=g*uOn*.35*ed;gl_FragColor=vec4(mix(c,vec3(.050,.082,.098),smoothstep(9.,38.,vZ)),1.);}`});
  const q=inst(W,g,m,a);g.setAttribute('aS',new T.InstancedBufferAttribute(sz,3))}

 /* 門後的七層框，鏡頭會一層一層穿過去 */
 const tun=new T.Group();tun.name='tun';W.add(tun);const frames=[];
 for(let i=0;i<7;i++){const m=new T.MeshBasicMaterial({color:C(0xffcf78),fog:false,toneMapped:false,transparent:true,opacity:.9}),g=new T.Group();g.position.set(0,PY,-1.6-i*2.75);g.userData={i};
  for(const[a,b,x,y]of[[1,.05,0,.5],[1,.05,0,-.5],[.05,1,.5,0],[.05,1,-.5,0]]){const q=new T.Mesh(new T.BoxGeometry(1,1,.12),m);q.userData={a,b,x,y};g.add(q)}
  g.userData.m=m;tun.add(g);frames.push(g)}
 /* 往前飛的光線 */
 {const a=[];for(let i=0;i<90;i++){const t=rnd()*2*PI,r=3.5+rnd()*2.8;a.push([Math.cos(t)*r,PY+Math.sin(t)*r*.9,-2-rnd()*22,.010+rnd()*.012,.012,1.2+rnd()*2.6])}const q=inst(tun,new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({...ADD,color:C(0xe0a850),fog:false,toneMapped:false}),a);q.name='rays'}
 S.add(W);
 /* 地面倒影 */
 const M=W.clone();M.scale.y=-1;S.add(M);
 const floor=new T.Mesh(new T.PlaneGeometry(70,70),new T.ShaderMaterial({transparent:true,uniforms:U,vertexShader:'varying vec3 vW;varying float vZ;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 q=viewMatrix*w;vZ=-q.z;gl_Position=projectionMatrix*q;}',
  fragmentShader:`${NOISE}varying vec3 vW;varying float vZ;uniform float uT,uOn,uTap;
  float seg(float x,float w,float a){return 1.-smoothstep(w,w+a,abs(x));}
  void main(){vec2 p=vW.xz;float r=length(p-vec2(0.,.5));vec3 c=mix(vec3(.022,.034,.041),vec3(.050,.082,.098),smoothstep(9.,38.,vZ));
   // 電路走線：往大門匯集，直線加 45 度轉折
   float bx=p.x,z=p.y;float L=floor(abs(bx)/.42+.5),k=h1(vec2(L,3.));float sh=clamp((z-2.-k*3.)*.5,0.,.42*floor(1.+k*2.))*sign(bx);float q=bx-sh;float l=floor(q/.42+.5),dx=q-l*.42,aa=fwidth(q);
   float on=step(.22,h1(vec2(l,7.))),ln=seg(dx,.012+.014*step(.7,h1(vec2(l,1.))),aa*1.3)*on;float fl=fract(z*.09+uT*(.16+.2*h1(vec2(l,5.)))+h1(vec2(l,9.)));float pl=pow(fl,18.);
   float fz=exp(-vZ*.055)*(1.-smoothstep(.12,.5,aa));c+=vec3(.80,.58,.26)*ln*(.34+uTap*.7+uOn*.8)*fz+vec3(1.,.86,.55)*ln*pl*1.5*fz;
   float rw=floor(z/1.9+.5),dz=z-rw*1.9,pd=length(vec2(dx,dz)),ph=step(.62,h1(vec2(l,rw)));c+=vec3(.95,.74,.38)*ph*(1.-smoothstep(.055,.055+aa*1.5,abs(pd-.035)))*.55*fz*on;
   c+=vec3(.95,.70,.33)*exp(-r*.62)*(.16+uOn*.7);float al=mix(.70,.97,smoothstep(2.,17.,vZ));gl_FragColor=vec4(c,al);}`}));
 floor.rotation.x=-PI/2;floor.renderOrder=-20;S.add(floor);

 const add=(w,h,frag,u={})=>new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({...ADD,side:T.DoubleSide,uniforms:{...U,...u},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform float uT,uOn;${frag}`}));
 /* X 光光束：一道水平光和往前鋪開的光面 */
 const beam=add(6.4,.5,'void main(){float y=abs(v.y-.5)*2.,x=1.-pow(abs(v.x-.5)*2.,3.);gl_FragColor=vec4((vec3(1.,.95,.82)*exp(-y*y*600.)*1.2+vec3(1.,.80,.46)*exp(-y*5.)*.42)*x,1.);}');beam.position.z=.62;S.add(beam);
 const sheet=add(5.4,3.6,'void main(){float x=1.-pow(abs(v.x-.5)*2.,2.);float g=v.y*v.y;float s=.75+.25*sin(v.x*160.);gl_FragColor=vec4(vec3(1.,.83,.52)*g*x*s*.20,1.);}');sheet.rotation.x=-PI/2;sheet.position.z=.6+1.8;S.add(sheet);
 /* 門縫透出來的光 */
 const seam={value:.12},burst=add(9,9,'uniform float uS;void main(){vec2 p=(v-.5)*vec2(2.,2.);float d=length(p*vec2(1.25,.9));gl_FragColor=vec4(vec3(1.,.86,.58)*(exp(-d*4.2)*uS),1.);}',{uS:seam});burst.position.set(0,DH/2,-.9);S.add(burst);
 const flare=add(7,7,'uniform float uS;void main(){vec2 p=(v-.5)*2.;float d=length(p);float a=atan(p.y,p.x);float r=pow(max(0.,sin(a*9.+uT*.6)*sin(a*5.-uT*.4)),2.);gl_FragColor=vec4(vec3(1.,.88,.62)*(exp(-d*5.)*.9+r*exp(-d*3.4)*.5)*uS*smoothstep(1.,.6,d),1.);}',{uS:{value:0}});flare.position.set(0,DH/2,.75);S.add(flare);
 /* 金色微塵 */
 const N=120,pg=new T.BufferGeometry(),pp=new Float32Array(N*3);for(let i=0;i<N;i++)pp.set([(rnd()-.5)*11,rnd()*6.5,2.5+rnd()*7-rnd()*8],i*3);pg.setAttribute('position',new T.BufferAttribute(pp,3));
 const dust=new T.Points(pg,new T.ShaderMaterial({...ADD,uniforms:{...U,uP:{value:1}},vertexShader:'uniform float uT,uP;varying float vA;void main(){vec3 p=position;p.y=mod(p.y+uT*(.10+.12*fract(p.x*7.)),6.5);p.x+=sin(uT*.5+p.z*3.)*.15;vec4 q=viewMatrix*vec4(p,1.);vA=.35+.65*sin(uT*1.7+p.x*9.)*.5+.3;gl_PointSize=uP*26./-q.z;gl_Position=projectionMatrix*q;}',fragmentShader:'varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.84,.52)*vA*pow(max(0.,1.-d),2.)*.75,1.);}'}));dust.frustumCulled=false;S.add(dust);
 /* 門後的洞：把這一塊挖成透明，露出後面正在放大的網頁 */
 const hole=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0,opacity:0,transparent:true,blending:T.NoBlending,fog:false,toneMapped:false}));hole.position.set(0,PY,ZE);hole.renderOrder=-50;hole.visible=false;S.add(hole);
 

 const find=n=>[W,M].flatMap(g=>{const a=[];g.traverse(o=>o.name===n&&a.push(o));return a});
 const leaves=find('leaf'),seals=find('seal'),r0=find('ring0'),r1=find('ring1'),tuns=find('tun');
 let vw=1,vh=1,dist=12,rc=0,cy=2.0,aspect=1,spin=0,on=null,tap=0,bad=-9,busy=0,now=0,lx=0,ly=0,mx=0,my=0,dead=false;
 const fit=()=>{const w=Math.max(DW,PH*aspect)+.7,h=PH+.55;for(const t of tuns)t.children.forEach(g=>{if(g.userData.i===undefined)return;const f=1+(6-g.userData.i)*.035;g.children.forEach(q=>{const{a,b,x,y}=q.userData;q.scale.set(a===1?w*f+.05:.05,b===1?h*f:.05,1);q.position.set(x*w*f,y*h*f,0)})});hole.scale.set(PH*aspect,PH,1)};
 return {
  layout(w,h,r){if(w!==vw||h!==vh){vw=w;vh=h;aspect=w/h;const pr=Math.min(devicePixelRatio||1,2);R.setPixelRatio(pr);R.setSize(w,h,false);dust.material.uniforms.uP.value=pr*h/700;cam.aspect=aspect;bg.material.uniforms.uA.value=aspect;fit()}
   if(!on){const rh=Math.max(r.height,140);dist=Math.max((DH+1.25)/(2*TAN)*(vh/rh),(DW+2)/(2*TAN*aspect));rc=r.top+r.height/2}},
  look(x,y){lx=x;ly=y},tap(){tap=1},busy(b){busy=b},wrong(){bad=now},
  /* 進場：掃描加速、徽章轉開、門滑開、穿過七層，網頁放大到滿版 */
  enter(t,cb){on={t,...cb};hole.visible=true},
  frame(t,dt){if(dead)return;now=t;U.uT.value=t;tap*=Math.exp(-dt*4);U.uTap.value=tap;const be=t-bad;U.uBad.value=be<.7?(1-be/.7):0;
   mx+=(lx-mx)*Math.min(1,dt*3);my+=(ly-my)*Math.min(1,dt*3);
   const e=on?t-on.t:-1,go=on?ss(.15,.75,e):0,op=on?ss(.45,1.45,e):0,k=on?cl((e-.35)/2.55):0,fly=k<.5?4*k*k*k*.98+.02*k:1-Math.pow(-2*k+2,3)/2;
   U.uOn.value=go*(1-ss(1.4,2.2,e))*1.1+(busy&&!on?.18+.12*Math.sin(t*12):0);
   const sc=on?mix(U.uScan.value,DH*(e*1.9%1),.35):DH*(.5-.5*Math.cos(t*(busy?3.4:.95)));U.uScan.value=sc;beam.position.y=sheet.position.y=sc;const bv=1-ss(.7,1.1,e);beam.scale.set(1,1+go,1);beam.visible=sheet.visible=bv>.01;
   spin+=dt*(.22+busy*3+go*(1-op)*12);const shake=be<.5?Math.sin(be*46)*.05*(1-be/.5):0;
   r0.forEach(g=>g.rotation.z=spin+shake*4);r1.forEach(g=>g.rotation.z=-spin*1.6);
   const sk=ss(.5,.95,e);seals.forEach(s=>{s.scale.setScalar(1+sk*.5);s.position.z=.36+sk*.6;s.position.x=shake;s.visible=sk<.6});
   leaves.forEach(m=>m.position.x=m.userData.s*(DW/4+op*(DW/2+.06)+shake*0));
   seam.value=on?.12+1.5*ss(.3,1,e)*(1-ss(1.1,1.9,e)):.12+.05*Math.sin(t*2);flare.material.uniforms.uS.value=on?ss(.4,.7,e)*(1-ss(.75,1.25,e))*1.3:0;
   tuns.forEach(g=>{g.visible=!!on;g.children.forEach(f=>{if(f.userData.m){const d=cam.position.z-f.position.z;f.userData.m.opacity=.35+.65*ss(9,2,d)}})});
   dust.visible=!on||e<1.4;
   const z0=dist+.5,z1=ZE+PH/(2*TAN),z=mix(z0,z1,fly),cc=mix(cy,PY,ss(0,.55,fly)),sw=1-ss(0,.4,fly);
   cam.position.set((mx*.55+Math.sin(t*.35)*.12)*sw,cc-my*.18*sw,z);cam.rotation.set(0,0,0);if(sw>0)cam.rotation.y=Math.atan2(cam.position.x,z0)*.8*sw;
   const py=vh/2-(DH/2+.3-cam.position.y)/((z0-.5)*TAN)*vh/2,oy=(py-rc)*(1-ss(0,.5,fly));cam.setViewOffset(vw,vh,0,oy,vw,vh);cam.updateMatrixWorld();
   bg.material.uniforms.uC.value.set(0,(vh/2-(on?mix(rc,vh/2,fly):rc))/(vh/2));
   R.render(S,cam);
   if(on){const d=cam.position.z-ZE,s=PH/(2*TAN*d),px=vh/(2*TAN*d);on.place(s,-cam.position.x*px,(cam.position.y-PY)*px-oy);on.tick&&on.tick(e);if(k>=1){const f=on.done;on.done=null;f&&f()}}},
  lose(){if(dead)return;dead=true;R.dispose();R.forceContextLoss()}
 }}
window.XGate={create};
})();
