/* 進場 3D 場景：X 光晶片大門。用 three.js r128（和網站共用同一份）。
   XGate.create(canvas) → {D, layout, frame, look, tap, code, busy, wrong, enter, lose}
   流程：推鏡靠近 → 每輸入一碼亮一角 → 門開、七層晶片板從地面升起 → 穿過七層 → 網頁滿版 */
(()=>{
const T=THREE,PI=Math.PI,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
const FOV=38,TAN=Math.tan(FOV*PI/360),D=3.55,LAYERS=['營收','結構','產品','獲利','客戶','估值','風險'],DW=3.3,DH=4.6,PH=4,PY=2.35,ZE=-22;          // 門寬、門高、網頁平面高、中心高、深度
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

/* 穿過大門時視角拉寬，速度感來自這裡；到網頁前收回 */
const kick=k=>24*ss(.36,.66,k)*(1-ss(.7,.99,k));

async function create(canvas){
 const R=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;R.setClearColor(0,0);
 const S=new T.Scene(),cam=new T.PerspectiveCamera(FOV,1,.1,120),U={uT:{value:0},uScan:{value:2},uOn:{value:0},uTap:{value:0},uBad:{value:0},uIn:{value:0},uN:{value:0},uL:{value:0},uSp:{value:0}};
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
 const steel=new T.MeshStandardMaterial({color:C(0x36454e),metalness:.95,roughness:.3,envMapIntensity:.85}),gold=new T.MeshStandardMaterial({color:C(0xf0c069),metalness:1,roughness:.25,envMapIntensity:1.25}),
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
 const tex=doorTexture(),dm=new T.MeshStandardMaterial({color:C(0x263a45),metalness:.93,roughness:.34,envMapIntensity:.8,emissive:0xffffff,emissiveIntensity:1});
 dm.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uM:{value:tex}});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 dUv;varying vec2 vD;varying float vF,vX;').replace('#include <begin_vertex>','#include <begin_vertex>\nvD=dUv;vF=step(.5,normal.z);vX=(modelMatrix*vec4(position,1.)).x;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec2 vD;varying float vF,vX;uniform sampler2D uM;uniform float uT,uScan,uOn,uTap,uBad,uIn,uN;`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nif(abs(vX)>${(DW/2+.4).toFixed(2)})discard;vec3 mk=texture2D(uM,vD).rgb*vF;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.87,.53,.14),mk.r*.95);roughnessFactor=mix(roughnessFactor,.2,mk.r);`)
  .replace('#include <emissivemap_fragment>',`float yy=vD.y*${DH.toFixed(1)},db=yy-uScan,bn=exp(-db*db*2.2),ln=exp(-db*db*900.)+.4*exp(-abs(db)*22.);
   float qd=vD.y>.5?(vD.x<.5?0.:1.):(vD.x>.5?2.:3.),lit=smoothstep(0.,1.,uN-qd);
   float rd=length((vD-.5)*vec2(${DW.toFixed(1)},${DH.toFixed(1)})),pu=exp(-pow(rd-fract(uT*.34)*4.2,2.)*7.);vec3 xr=mix(vec3(1.,.80,.45),vec3(.80,.94,1.),smoothstep(.15,.9,mk.g));
   totalEmissiveRadiance=vF*(xr*mk.g*(bn*1.25+uOn*.55)+vec3(1.,.93,.78)*ln*.9+vec3(1.,.72,.30)*mk.r*((.13+pu*.85)*uIn+uTap*.35+uOn*1.4+lit*(.95+.25*sin(uT*5.-rd*3.)))+vec3(1.,.88,.6)*mk.b*((.5+pu)*uIn+lit*1.2));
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
   fragmentShader:`${NOISE}varying vec3 vL,vS,vW,vN;varying float vZ,vI;uniform float uT,uScan,uOn,uIn;void main(){vec3 e=(.5-abs(vL))*vS;float lo=min(min(e.x,e.y),e.z),hi=max(max(e.x,e.y),e.z),md=e.x+e.y+e.z-lo-hi,w=fwidth(md)*.8+.008;
   float ed=1.-smoothstep(w,w*2.,md);vec3 g=mix(vec3(.85,.62,.28),vec3(.62,.80,.86),step(.76,vI));vec3 c=vec3(.030,.046,.055)*(1.+.9*abs(vN.x)+.6*vN.y);
   float ly=fract(vL.y*vS.y*3.4),st=smoothstep(.0,.05,ly)*(1.-smoothstep(.13,.18,ly))*step(abs(vN.y),.5);c+=g*st*(.10+.16*h1(vec2(floor(vL.y*vS.y*3.4),vI*9.)));
   c+=g*(ed*.62+.10*exp(-md*7.));float sc=vW.y-uScan;c+=g*exp(-sc*sc*14.)*.22;c+=g*uOn*.35*ed;float iw=smoothstep(0.,.35,uIn*1.35-(6.-vW.z)/36.);c*=mix(.10,1.,iw);c+=g*ed*iw*(1.-iw)*3.;gl_FragColor=vec4(mix(c,vec3(.050,.082,.098),smoothstep(9.,38.,vZ)),1.);}`});
  const q=inst(W,g,m,a);g.setAttribute('aS',new T.InstancedBufferAttribute(sz,3))}

 S.add(W);
 /* 門後的七層晶片板：開門時從地面升起，中間的開口對準網頁，鏡頭會一層一層穿過去 */
 const pt=tex.clone();pt.wrapS=pt.wrapT=T.RepeatWrapping;pt.needsUpdate=true;
 const tint=[0x27424f,0x6a4420,0x1c5244,0x46525a,0x73551f,0x28456a,0x353b42],plates=[];
 const label=i=>{const c=document.createElement('canvas');c.width=512;c.height=160;const g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';g.shadowColor='rgba(255,200,110,.9)';g.shadowBlur=22;g.fillStyle='#fff0cc';g.font='900 104px "Noto Serif TC","Songti TC","PMingLiU",serif';g.fillText([...LAYERS[i]].join('\u2009'),256,84);
  g.shadowBlur=0;g.fillStyle='#e0b562';g.fillRect(24,82,96,4);g.fillRect(392,82,96,4);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t};
 const PV='varying vec3 vW,vN;varying float vZ;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vec4 q=viewMatrix*w;vZ=-q.z;gl_Position=projectionMatrix*q;}';
 for(let i=0;i<7;i++){const g=new T.Group(),u={uM:{value:pt},uC:{value:C(tint[i])},uH:{value:new T.Vector2(1,1)},uY:{value:0},uI:{value:i}};
  const m=new T.ShaderMaterial({uniforms:{...U,...u},vertexShader:PV,fragmentShader:`varying vec3 vW,vN;varying float vZ;uniform sampler2D uM;uniform vec3 uC;uniform vec2 uH;uniform float uY,uI,uT,uL,uOn;
   void main(){vec2 p=vW.xy-vec2(0.,${PY.toFixed(2)}+uY);float d=max(abs(p.x)-uH.x,abs(p.y)-uH.y);vec3 gd=vec3(1.,.74,.36);vec3 c;
    if(vN.z>.5){vec3 mk=texture2D(uM,p*vec2(.17,.122)+vec2(uI*.23,uI*.37)).rgb;float pu=d-fract(uT*.7-uI*.13)*4.;
     c=uC*(.34+.5*mk.g)+gd*mk.r*(.26+.9*exp(-pu*pu*9.))+vec3(1.,.9,.65)*mk.b*.35;
     c*=.45+.75*exp(-d*.55);c+=gd*(exp(-d*34.)*1.5+exp(-abs(d-.16)*70.)*.7+exp(-d*2.6)*(.12+.5*uL));}
    else c=mix(gd,vec3(1.,.9,.66),.5)*(.55+.5*uL);
    c=mix(c,vec3(.66,.49,.24)*(.35+uL),smoothstep(6.,34.,vZ)*.55*step(d,3.));
    gl_FragColor=vec4(c,1.);}`});
  for(let k=0;k<4;k++)g.add(new T.Mesh(new T.BoxGeometry(1,1,1),m));
  const lb=new T.Mesh(new T.PlaneGeometry(1.7,.53),new T.MeshBasicMaterial({map:label(i),transparent:true,depthWrite:false,fog:false,toneMapped:false}));g.add(lb);
  g.position.set(0,PY,ZE+.03+(6-i)*3.05);g.visible=false;g.userData={u,i,lb};S.add(g);plates.push(g)}
 /* 往前飛的光線：貼著開口邊緣，越快拉得越長 */
 const rays=new T.Group();rays.position.set(0,PY,0);rays.visible=false;S.add(rays);
 {const n=110,a=[];for(let i=0;i<n;i++){const t=rnd()*2*PI,q=1/Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t))),r=.72+rnd()*.34;a.push([Math.cos(t)*q*r,Math.sin(t)*q*r,-.5-rnd()*20,.006+rnd()*.006,.006,.5+rnd()*1.1])}
  const m=new T.ShaderMaterial({...ADD,uniforms:U,vertexShader:'uniform float uSp;varying float vZ,vE;void main(){vec3 p=position;vE=p.z+.5;p.z*=1.+uSp*3.;vec4 q=viewMatrix*modelMatrix*instanceMatrix*vec4(p,1.);vZ=-q.z;gl_Position=projectionMatrix*q;}',fragmentShader:'uniform float uSp;varying float vZ,vE;void main(){gl_FragColor=vec4(vec3(1.,.80,.44)*uSp*smoothstep(.3,2.5,vZ)*exp(-vZ*.05)*vE*1.3,1.);}'});inst(rays,new T.BoxGeometry(1,1,1),m,a)}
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
 /* 盡頭的光：網頁先是一片亮光，越近越清楚 */
 const veil=add(1,1,'uniform float uV;void main(){vec2 p=(v-.5)*2.;float d=length(p*vec2(.8,.7));gl_FragColor=vec4(vec3(1.,.90,.70)*uV*(1.25-d*.45),1.);}',{uV:{value:0}});veil.position.set(0,PY,ZE+.02);veil.visible=false;S.add(veil);
 

 const find=n=>[W,M].flatMap(g=>{const a=[];g.traverse(o=>o.name===n&&a.push(o));return a});
 const leaves=find('leaf'),seals=find('seal'),r0=find('ring0'),r1=find('ring1');
 let vw=1,vh=1,dist=12,rc=0,cy=2.0,aspect=1,spin=0,on=null,tap=0,bad=-9,busy=0,now=0,lx=0,ly=0,mx=0,my=0,dead=false;
 let born=-1,n=0,nTo=0,slow=0,cnt=0,q=1;
 const fit=()=>{const hw=PH*aspect/2,hh=PH/2,O=2.6,TH=.3;plates.forEach((g,i)=>{const f=i<6?1+(6-i)*.085:.992,w=hw*f,h=hh*f;g.userData.u.uH.value.set(w,h);const c=g.children,set=(m,sx,sy,x,y)=>{m.scale.set(sx,sy,TH);m.position.set(x,y,TH/2)};
   set(c[0],2*(w+O),O,0,h+O/2);set(c[1],2*(w+O),O,0,-h-O/2);set(c[2],O,2*h,-w-O/2,0);set(c[3],O,2*h,w+O/2,0);g.userData.lb.position.set(0,h+.52,TH+.02);g.userData.lb.scale.setScalar(Math.min(1.15,Math.max(.95,w*.75)))});
  hole.scale.set(PH*aspect,PH,1);veil.scale.set(PH*aspect,PH,1);rays.scale.set(hw,hh,1)};
 const size=()=>{const pr=Math.max(1,Math.min(devicePixelRatio||1,2)*q);R.setPixelRatio(pr);R.setSize(vw,vh,false);dust.material.uniforms.uP.value=pr*vh/700};
 return {
  D,
  layout(w,h,r){if(w!==vw||h!==vh){vw=w;vh=h;aspect=w/h;size();cam.aspect=aspect;bg.material.uniforms.uA.value=aspect;fit()}
   if(!on){const rh=Math.max(r.height,140);dist=Math.max((DH+1.25)/(2*TAN)*(vh/rh),(DW+2)/(2*TAN*aspect));rc=r.top+r.height/2}},
  look(x,y){lx=x;ly=y},tap(){tap=1},code(k){nTo=k},busy(b){busy=b},wrong(){bad=now},
  /* 進場：掃描加速、徽章轉開、門滑開、穿過七層，網頁放大到滿版 */
  enter(t,cb){on={t,...cb};nTo=4;hole.visible=veil.visible=rays.visible=true;plates.forEach(g=>g.visible=true)},
  frame(t,dt){if(dead)return;if(born<0)born=t;now=t;U.uT.value=t;tap*=Math.exp(-dt*4);U.uTap.value=tap;const be=t-bad;U.uBad.value=be<.7?(1-be/.7):0;
   // 裝置跑不動就降低解析度，寧可少一點細節也要順
   if(!on&&t-born>.6){slow+=dt;if(++cnt===30){if(slow/30>.023&&q>.5){q*=.78;size()}slow=cnt=0}}
   mx+=(lx-mx)*Math.min(1,dt*3);my+=(ly-my)*Math.min(1,dt*3);n+=(nTo-n)*Math.min(1,dt*9);U.uN.value=be<.7?n*(1-U.uBad.value):n;
   const it=cl((t-born)/2.1),arr=Math.pow(1-it,3);U.uIn.value=ss(.05,.95,(t-born)/2.0);
   const e=on?t-on.t:-1,go=on?ss(.05,.6,e):0,op=on?ss(.55,1.5,e):0,k=on?cl((e-.3)/(D-.3)):0,fly=1-Math.pow(1-Math.pow(k,1.95),1.45),
    pull=on?Math.sin(PI*cl(e/.95))*.55:0,sp=ss(.38,.62,k)*(1-ss(.74,.95,k));
   U.uOn.value=go*(1-ss(1.6,2.3,e))*1.1+(busy&&!on?.18+.12*Math.sin(t*12):0);U.uSp.value=sp;U.uL.value=on?ss(.6,1.5,e)*(1-.6*ss(.7,1,k)):0;
   const sc=on?mix(U.uScan.value,DH*(e*1.9%1),.35):DH*(.5-.5*Math.cos((t-born)*(busy?3.4:.95)));U.uScan.value=sc;beam.position.y=sheet.position.y=sc;const bv=1-ss(.7,1.1,e);beam.scale.set(1,1+go,1);beam.visible=sheet.visible=bv>.01;
   spin+=dt*(.22+busy*3+go*(1-op)*12);const shake=be<.5?Math.sin(be*46)*.05*(1-be/.5):0;
   r0.forEach(g=>g.rotation.z=spin+shake*4);r1.forEach(g=>g.rotation.z=-spin*1.6);
   const sk=ss(.45,.95,e);seals.forEach(s=>{s.scale.setScalar(1+tap*.05+sk*.5);s.position.z=.36+sk*.6;s.position.x=shake;s.visible=sk<.6});
   leaves.forEach(m=>m.position.x=m.userData.s*(DW/4+op*(DW/2+.06)));
   plates.forEach((g,i)=>{const a=on?cl((e-.5-i*.085)/.75):0,y=-(PH+6)*Math.pow(1-a,3);g.position.y=PY+y;g.userData.u.uY.value=y});
   seam.value=on?.12+.75*ss(.3,1,e)*(1-ss(1.2,2.1,e)):.12+.05*Math.sin(t*2);flare.material.uniforms.uS.value=on?ss(.35,.65,e)*(1-ss(.7,1.2,e))*1.2:0;
   veil.material.uniforms.uV.value=on?1.05*(1-ss(.52,.9,k)):0;dust.visible=!on||e<1.6;
   const fov=FOV+kick(k)+arr*8,tn=Math.tan(fov*PI/360);cam.fov=fov;
   const z0=dist+.5,z1=ZE+PH/(2*TAN),z=mix(z0,z1,fly)+pull+arr*11,cc=mix(cy,PY,ss(0,.55,fly))+arr*2.6,sw=1-ss(0,.4,fly);
   const sway=Math.sin(PI*2*ss(.42,.97,k))*.34*Math.min(1,aspect),roll=-Math.sin(PI*2*ss(.36,.96,k))*.085;
   cam.position.set((mx*.55+Math.sin(t*.35)*.12)*sw+sway,cc-my*.18*sw,z);cam.rotation.set(0,0,roll);if(sw>0)cam.rotation.y=Math.atan2(cam.position.x-sway,z0)*.8*sw;
   const py=vh/2-(DH/2+.3-mix(cy,PY,ss(0,.55,fly)))/((z0-.5)*TAN)*vh/2,oy=(py-rc)*(1-ss(0,.5,fly));cam.setViewOffset(vw,vh,0,oy,vw,vh);cam.updateMatrixWorld();
   bg.material.uniforms.uC.value.set(0,(vh/2-(on?mix(rc,vh/2,fly):rc))/(vh/2));
   R.render(S,cam);
   if(on){const d=cam.position.z-ZE,s=PH/(2*tn*d),px=vh/(2*tn*d),X=-cam.position.x*px,Y=(cam.position.y-PY)*px,c=Math.cos(roll),h=Math.sin(roll);on.place(s,X*c-Y*h,X*h+Y*c-oy,roll);if(k>=1){const f=on.done;on.done=null;f&&f()}}},
  lose(){if(dead)return;dead=true;R.dispose();R.forceContextLoss()}
 }}
window.XGate={create};
})();
