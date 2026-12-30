/* 進場 3D 場景：精品店門面。用 three.js r128（和網站共用同一份）。
   XGate.create(canvas) → {D, layout, frame, look, code, enter, lose}
   流程：燈光漸亮 → 輸入驗證碼 → 兩扇木門往內打開 → 平穩走過七道門拱 → 盡頭的網頁滿版
   鏡頭只有一個往前的動作，不傾斜、不甩動。 */
(()=>{
const T=THREE,PI=Math.PI,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
const FOV=46,TAN=Math.tan(FOV*PI/360),D=4.7,DW=2.7,DH=4.1,PY=2.3,ZE=-15,RY=4.75,SY=4.92,VY=6.1,PZ=[1.7,4.3,6.9,9.5,12.1];      // 門寬、門高、網頁平面高與中心高、盡頭深度、室內天花板、招牌高度
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(20261230);
const C=h=>new T.Color(h).convertSRGBToLinear();
const NOISE=`float h1(vec2 p){return fract(sin(dot(p,vec2(41.7,289.3)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*9.1)*.08;}
float rg(vec2 p,float k){return pow(1.-min(1.,abs(fb(p)-.5)*2.4),k);}
float vein(vec2 p){vec2 q=p+vec2(fb(p*1.1),fb(p*1.1+9.))*1.7;float m=smoothstep(.42,.66,fb(p*.7+21.));return rg(q*.8,70.)*(.35+.65*m)+rg(q*2.1+5.,46.)*.34*m+rg(q*.8,9.)*.07;}
vec3 dith(vec3 c){return c+(h1(gl_FragCoord.xy)-.5)*.012;}`;
const VW='varying vec3 vW,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
/* 室內：香檳色灰泥牆，每一跨的天花板有藏燈。地面用同一套算式算倒影 */
const ROOM=`uniform float uHW,uIn,uN;
float deep(float z){float i=floor((-z+.02)/${(-ZE/7).toFixed(4)});return mix(mix(.46,.20,clamp(i/6.,0.,1.)),1.,smoothstep(0.,1.,uN*8.-i));}
vec3 tone(float d){return pow(vec3(1.,.84,.60),vec3((1.-d)*1.3))*d*vec3(1.03,.985,.925);}
vec3 wall(vec3 p,vec3 n){float bay=${(-ZE/7).toFixed(4)},b=fract(-p.z/bay),e=min(b,1.-b)*bay;
 float up=exp(-(${RY.toFixed(2)}-p.y)*.62),lo=exp(-p.y*2.2),sd=exp(-(uHW-abs(p.x))*2.4);
 float L=.36+.54*up*(1.-exp(-e*3.4))+.10*(1.-exp(-e*5.));
 if(n.y<-.5)L=.70+.30*exp(-pow((uHW-abs(p.x))*1.5,2.))*(1.-exp(-e*3.));
 if(abs(n.z)>.5)L=.60+.22*up;
 L-=lo*.18+sd*.05*step(abs(n.x),.5);L+=.10*smoothstep(-2.,${ZE.toFixed(1)},p.z);
 L=pow(clamp(L,0.,1.),1.22);return mix(vec3(.36,.26,.16),vec3(1.,.945,.83),L)*tone(deep(p.z));}`;

/* 門板：深色胡桃木，細黃銅鑲線，中央是七層標記。回傳顏色、粗糙度與金屬度、凹凸三張圖 */
function doorMaps(){
 const K=1.5,W=1024,H=Math.round(1024*DH/DW),mk=()=>{const c=document.createElement('canvas');c.width=W*K;c.height=H*K;const g=c.getContext('2d');g.scale(K,K);return g},a=mk(),m=mk(),b=mk(),cx=W/2,cy=H/2;
 a.fillStyle='#46301f';a.fillRect(0,0,W,H);m.fillStyle='rgb(0,96,0)';m.fillRect(0,0,W,H);b.fillStyle='#808080';b.fillRect(0,0,W,H);
 // 木皮：四片對花，門邊直紋、門心山形紋
 const grain=(x0,y0,w,h,mir,n,arch)=>{a.save();a.beginPath();a.rect(x0,y0,w,h);a.clip();
  for(let i=0;i<9;i++){const x=x0+rnd()*w,q=20+rnd()*46,g=a.createLinearGradient(x-q,0,x+q,0),d=rnd()>.45?'20,10,5':'150,100,62';g.addColorStop(0,`rgba(${d},0)`);g.addColorStop(.5,`rgba(${d},.13)`);g.addColorStop(1,`rgba(${d},0)`);a.fillStyle=g;a.fillRect(x-q,y0,q*2,h)}
  for(let i=0;i<n;i++){const u=rnd(),X=mir?x0+w-u*w:x0+u*w,k=rnd(),f=(mir?-1:1)*(3+rnd()*4),q=rnd()*6;a.strokeStyle=k>.42?`rgba(18,9,4,${.05+rnd()*.15})`:`rgba(168,116,74,${.03+rnd()*.08})`;a.lineWidth=.35+rnd()*rnd()*1.8;a.beginPath();
   for(let y=y0-20;y<=y0+h+20;y+=40){const t=(y-y0)/h-.5,z=X+Math.sin(y*.0042+u*5)*f+Math.sin(y*.013+q)*.7+(mir?1:-1)*arch*(1-u)*Math.exp(-t*t*9)*u*2.2;y<y0?a.moveTo(z,y):a.lineTo(z,y)}a.stroke()}
  for(let i=0;i<n*5;i++){const x=x0+rnd()*w,y=y0+rnd()*h;a.fillStyle=`rgba(12,6,3,${.08+rnd()*.2})`;a.fillRect(x,y,.7,4+rnd()*13)}a.restore()};
 grain(0,0,cx,H,true,330,0);grain(cx,0,cx,H,false,330,0);
 const brass=(f,w=3)=>{for(const [g,c] of [[a,'#cfa963'],[m,'rgb(0,66,255)'],[b,'#a8a8a8']]){g.strokeStyle=g.fillStyle=c;g.lineWidth=w;f(g)}};
 const PI_=62,PO=132,PT=74,PB=150;                                    // 門心板留邊：外、內（把手的位置）、上、下
 for(const s of [0,1]){const x=s?cx+PO:PI_,w=cx-PI_-PO,h=H-PT-PB;
  grain(x+20,PT+20,w-40,h-40,!s,260,60);
  // 線板：外圈斜面、凹槽、內圈斜面，光從上方來
  const bev=(o,t,up)=>{for(const [k,q] of [['t',up?1:-1],['b',up?-1:1],['l',.25],['r',-.35]]){const X=x+o,Y=PT+o,ww=w-o*2,hh=h-o*2;a.fillStyle=q>0?`rgba(214,160,108,${.34*q})`:`rgba(6,3,1,${.62*-q})`;a.beginPath();
    k==='t'?(a.moveTo(X,Y),a.lineTo(X+ww,Y),a.lineTo(X+ww-t,Y+t),a.lineTo(X+t,Y+t)):k==='b'?(a.moveTo(X,Y+hh),a.lineTo(X+ww,Y+hh),a.lineTo(X+ww-t,Y+hh-t),a.lineTo(X+t,Y+hh-t)):k==='l'?(a.moveTo(X,Y),a.lineTo(X+t,Y+t),a.lineTo(X+t,Y+hh-t),a.lineTo(X,Y+hh)):(a.moveTo(X+ww,Y),a.lineTo(X+ww-t,Y+t),a.lineTo(X+ww-t,Y+hh-t),a.lineTo(X+ww,Y+hh));a.closePath();a.fill()}};
  bev(0,7,false);bev(7,4,false);bev(15,6,true);
  a.strokeStyle='rgba(5,2,1,.8)';a.lineWidth=3;a.strokeRect(x+12.5,PT+12.5,w-25,h-25);b.strokeStyle='#484848';b.lineWidth=6;b.strokeRect(x+12,PT+12,w-24,h-24);
  brass(g=>g.strokeRect(x+34,PT+34,w-68,h-68),2.2);
  brass(g=>g.fillRect(s?cx+10:12,H-84,cx-22,66),1)}                    // 門腳黃銅護板
 // 門縫、門楣陰影、徽章落影
 a.fillStyle='rgba(4,2,1,.95)';a.fillRect(cx-1.6,0,3.2,H);
 let g=a.createLinearGradient(0,0,0,90);g.addColorStop(0,'rgba(0,0,0,.72)');g.addColorStop(1,'rgba(0,0,0,0)');a.fillStyle=g;a.fillRect(0,0,W,90);
 for(const x of [0,W]){g=a.createLinearGradient(x,0,x?W-46:46,0);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');a.fillStyle=g;a.fillRect(x?W-46:0,0,46,H)}
 g=a.createRadialGradient(cx,cy+16,190,cx,cy+16,262);g.addColorStop(0,'rgba(0,0,0,.7)');g.addColorStop(1,'rgba(0,0,0,0)');a.fillStyle=g;a.fillRect(cx-270,cy-250,540,540);
 return [a,m,b].map((g,i)=>{const t=new T.CanvasTexture(g.canvas);t.anisotropy=8;if(!i)t.encoding=T.sRGBEncoding;return t})}

/* 招牌：立體黃銅字，字背打光 */
function signMaps(){
 const W=2048,H=640,mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c.getContext('2d')};
 const put=g=>{g.textAlign='center';g.textBaseline='middle';const sp=(s,x,y,gap)=>{const a=[...s],w=a.map(c=>g.measureText(c).width),t=w.reduce((p,c)=>p+c,0)+gap*(a.length-1);let q=x-t/2;a.forEach((c,i)=>{g.fillText(c,q+w[i]/2,y);q+=w[i]+gap})};
  g.font='600 270px "Noto Serif TC","Songti TC","PMingLiU",serif';sp('市值透視',W/2,235,100);g.font='500 86px "Cormorant Garamond",Georgia,serif';sp('MARKET X-RAY',W/2,490,34)};
 const a=mk();a.fillStyle='#fff';put(a);const h=mk();h.fillStyle='#fff';h.shadowColor='#fff';h.shadowOffsetX=4000;h.translate(-4000,0);h.shadowBlur=70;put(h);h.shadowBlur=26;h.globalAlpha=.6;put(h);
 return [a,h].map(g=>{const t=new T.CanvasTexture(g.canvas);t.anisotropy=8;return t})}

async function create(canvas){
 const R=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1;R.setClearColor(0,0);
 const S=new T.Scene(),cam=new T.PerspectiveCamera(FOV,1,.05,80),U={uOp:{value:0},uIn:{value:0},uLit:{value:0},uHW:{value:3},uGap:{value:0},uN:{value:0},uHV:{value:3.4},uX:{value:0},uXC:{value:new T.Vector2(0,DH/2)},uSpin:{value:0},uOsc:{value:0},uSh:{value:0},uW:{value:0},uFilm:{value:.8}};
 /* 反射用的環境：暗室裡幾片柔光布 */
 {const e=new T.Scene();e.add(new T.Mesh(new T.SphereGeometry(20,24,12),new T.MeshBasicMaterial({color:0x15100b,side:T.BackSide})));
  const lamp=(x,y,z,w,h,c,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
  lamp(0,10,7,9,3,0xffe9c8,5);lamp(-10,3,8,1.6,11,0xffd9a6,4.5);lamp(10,3,8,1.6,11,0xffd9a6,4.5);lamp(0,-8,6,12,5,0x5a3f25,1.2);
  const p=new T.PMREMGenerator(R);S.environment=p.fromScene(e,.04).texture;p.dispose()}
 const amb=new T.AmbientLight(0xffe2bd,.22),spot=new T.SpotLight(0xffdfb0,1,16,.52,.9,1.4);spot.position.set(0,7.4,4.6);spot.target.position.set(0,1.7,0);S.add(amb,spot,spot.target);
 const brass=new T.MeshStandardMaterial({color:C(0xc9a25f),metalness:1,roughness:.3}),dark=new T.MeshStandardMaterial({color:C(0x1c1612),metalness:.2,roughness:.55});
 const lin=new T.MeshBasicMaterial({color:C(0xffe2b0),toneMapped:false});
 const box=(p,m,w,h,d,x,y,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);p.add(b);return b};
 const satinW=new T.MeshStandardMaterial({color:C(0x9d7840),metalness:1,roughness:.45}),glass=new T.MeshBasicMaterial({color:C(0xffe6bd),toneMapped:false});
 const W=new T.Group(),J=.34,OW=DW/2+J;

 /* 門面牆：近門是整片深色石材，兩側是直條溝槽，由下往上打光 */
 const face=new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:VW,fragmentShader:`${NOISE}varying vec3 vW,vN;uniform float uLit,uOp,uHV,uN;
  void main(){float y=abs(vW.y),ax=abs(vW.x),fg=mix(.35,1.,uLit);vec3 c;vec3 wood=vec3(.80,.585,.355);
   float bz=(fract((vW.z-1.7)/2.6)-.5)*2.6;                                             // 每兩根立柱之間為一跨
   if(abs(vN.x)>.5){float f=fract(vW.z/.13),n=cos(f*3.14159),wash=exp(-bz*bz*1.5/(.30+y*.34))*exp(-y*.27)*1.25+exp(-bz*bz*1.2/(.3+(6.1-y)*.4))*exp(-(6.1-y)*.55)*.55;
     float cr=smoothstep(0.,.17,f)*smoothstep(0.,.17,1.-f),sh=.5-.42*n*sign(bz+.001);
     c=vec3(.078,.060,.046)*(.55+.5*cr)+wood*wash*uLit*(.30+.70*sh)*(.30+.70*cr);
     c*=1.-.45*exp(-(1.3-abs(bz))*7.);}
   else if(vN.y<-.5||vN.y>.5){float e=uHV-ax;c=vec3(.070,.055,.043);c+=wood*exp(-e*2.2)*.55*uLit;float r=length(vec2(ax-uHV*.45,bz));c+=vec3(1.,.90,.70)*smoothstep(.075,.06,r)*uLit+wood*exp(-r*r*9.)*.25*uLit;c*=1.-.4*exp(-(1.3-abs(bz))*6.);}
   else{vec2 p=vec2(ax,y);float v=vein(p*vec2(.62,.40)+vec2(4.,2.3));c=mix(vec3(.112,.087,.067),vec3(.155,.121,.092),fb(p*1.7));c+=vec3(.56,.43,.27)*v*.42*(1.-.85*smoothstep(1.9,1.3,ax)*smoothstep(4.2,4.4,y)*smoothstep(5.7,5.4,y));
     float jy=fract(y/2.05)*2.05;c*=1.-.5*(1.-smoothstep(.003,.012,min(jy,2.05-jy)));
     float d=length((p-vec2(0.,${SY.toFixed(2)}))*vec2(.55,1.25)),sx=(1.69+uHV)*.5;c*=.60+1.35*exp(-d*d*1.5)*uLit;
     vec2 q=vec2(ax-sx,y-2.55);c+=vec3(.62,.44,.25)*exp(-q.x*q.x*11.)*(exp(-abs(q.y)*1.5)*.9+.25*exp(-q.y*q.y*8.))*uLit*.62;
     c+=wood*exp(-(6.1-y)*2.6)*.30*uLit;c*=1.-.5*exp(-(uHV-ax)*9.);}
   c*=(abs(vN.y)>.5?1.:.55+.45*smoothstep(0.,.35,y))*fg;c+=vec3(.9,.68,.42)*uOp*.10*exp(-vW.z*.8);
   c*=mix(1.,.42,smoothstep(3.,11.,vW.z));                                               // 近處較暗，視線自然落在盡頭的門
   gl_FragColor=vec4(dith(c),1.);}`});
 const back=new T.Mesh(new T.BufferGeometry(),face),sL=new T.Mesh(new T.PlaneGeometry(24,VY),face),sR=new T.Mesh(sL.geometry,face),cl_=new T.Mesh(new T.PlaneGeometry(1,24),face),piers=[];
 sL.name='sL';sR.name='sR';cl_.name='cl';back.name='bk';sL.rotation.y=PI/2;sR.rotation.y=-PI/2;cl_.rotation.x=PI/2;W.add(back,sL,sR,cl_);
 /* 立柱：一對一對往門口排過去，加上橫梁，遠近才讀得出來 */
 const pier=new T.ShaderMaterial({uniforms:U,vertexShader:VW,fragmentShader:`${NOISE}varying vec3 vW,vN;uniform float uLit,uHV,uOp;void main(){float y=abs(vW.y);vec2 p=abs(vN.x)>.5?vec2(vW.z,y):vec2(vW.x,y);if(abs(vN.y)>.5)p=vW.xz;
   vec3 c=mix(vec3(.125,.098,.076),vec3(.175,.138,.106),fb(p*1.6+vW.z));c+=vec3(.56,.43,.27)*vein(p*vec2(.8,.45)+vW.z*3.1)*.40;
   float L=abs(vN.x)>.5?.95:(vN.z>.5?.62:.4);L+=.8*exp(-y*.9)*step(.5,abs(vN.x))+.35*exp(-(6.1-y)*1.2);c*=L*mix(.35,1.,uLit);c*=.6+.4*smoothstep(0.,.3,y);c+=vec3(.9,.68,.42)*uOp*.07*exp(-vW.z*.4);
   c*=mix(1.,.40,smoothstep(3.,11.,vW.z));gl_FragColor=vec4(dith(c),1.);}`});
 PZ.forEach(z=>{const g=new T.Group();g.name='pier';g.position.z=z;for(let i=0;i<3;i++)box(g,pier,1,1,.34,0,0,0);for(let i=0;i<3;i++)box(g,brass,1,1,.02,0,0,.172);W.add(g)});
 /* 門框：深色石材外框加黃銅收邊 */
 for(const s of [-1,1]){box(W,dark,J,DH+J,.30,s*(DW/2+J/2),(DH+J)/2,.05);box(W,brass,.035,DH+.035,.34,s*(DW/2+.0175),(DH+.035)/2,.05);box(W,brass,.022,DH+J,.02,s*(OW-.05),(DH+J)/2,.205)}
 box(W,dark,DW,J,.30,0,DH+J/2,.05);box(W,brass,DW+.07,.035,.34,0,DH+.0175,.05);box(W,brass,OW*2-.08,.022,.02,0,DH+J-.05,.205);

 for(const s of [-1,1]){const L=new T.Group();L.name='lamp';L.userData.s=s;L.position.set(s*2.06,2.55,.09);W.add(L);const c=(r,h,m,y)=>{const q=new T.Mesh(new T.CylinderGeometry(r,r,h,28),m);q.position.y=y;L.add(q);return q};box(L,satinW,.09,.30,.03,0,0,-.075);c(.036,.52,glass,0);for(const k of [-1,1]){c(.043,.07,brass,k*.29);c(.047,.01,satinW,k*.255)}c(.045,.05,brass,0)}
 box(W,brass,DW+.07,.012,.30,0,.006,.05);

 /* 招牌 */
 const [sa,sh]=signMaps(),SW=3.0,SH=SW*640/2048,sign=new T.Group();sign.position.set(0,SY,0);W.add(sign);
 const halo=new T.Mesh(new T.PlaneGeometry(SW,SH),new T.MeshBasicMaterial({map:sh,alphaMap:null,color:C(0xffc67c),transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,opacity:0}));halo.position.z=.012;sign.add(halo);
 const signU={uS:{value:sa},uLit:U.uLit,uF:{value:0}};
 for(let i=0;i<8;i++){const f=i===7,m=new T.Mesh(new T.PlaneGeometry(SW,SH),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...signU,uF:{value:f?1:0},uD:{value:i/7}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`${NOISE}varying vec2 v;uniform sampler2D uS;uniform float uLit,uF,uD;void main(){float a=texture2D(uS,v).a;if(a<.02)discard;float y=smoothstep(.40,.86,v.y);
   float up=texture2D(uS,v+vec2(0.,.0055)).a,dn=texture2D(uS,v-vec2(0.,.0055)).a;vec3 c=mix(vec3(.70,.50,.26),vec3(.97,.83,.58),v.y>.36?y:.45);
   c+=vec3(.26,.22,.15)*(1.-up)*a-vec3(.24,.20,.14)*(1.-dn)*a;c*=.965+.07*ns(vec2(v.x*30.,v.y*900.));if(uF<.5)c=mix(vec3(.20,.13,.06),vec3(.46,.31,.15),uD);gl_FragColor=vec4(dith(c*mix(.18,1.,uLit)),a);}`}));m.position.z=.03+i*.007;m.renderOrder=i+1;sign.add(m)}

 /* 兩扇門：往內開 */
 const [da,dm,db]=doorMaps(),wood=new T.MeshStandardMaterial({map:da,metalnessMap:dm,roughnessMap:dm,bumpMap:db,bumpScale:.012,metalness:1,roughness:1,envMapIntensity:.95});
 const lac=new T.MeshStandardMaterial({color:C(0x1f140d),metalness:.1,roughness:.32}),satin=new T.MeshStandardMaterial({color:C(0xb98f4f),metalness:1,roughness:.42});
 /* 茶色玻璃：看得到門後一層層的門拱 */
 const glassM=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:U,vertexShader:VW,fragmentShader:`${NOISE}varying vec3 vW,vN;uniform float uLit,uOp,uX;uniform vec2 uXC;void main(){float gm=1.-(uX<.01?0.:smoothstep(uX+.012,uX-.05,length(vec2(vW.x,abs(vW.y))-uXC)));vec3 V=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(V,normalize(vN))),4.);float y=abs(vW.y);
   float st=smoothstep(.0,.5,sin(vW.x*1.7+y*.8+cameraPosition.x*.5+.6))*.035;vec3 c=vec3(.17,.092,.036)+vec3(.9,.72,.5)*(st+.03*smoothstep(2.6,4.1,y)+f*.5)*uLit;gl_FragColor=vec4(dith(c),(mix(.36,.14,uOp)+f*.4)*gm);}`});
 box(W,dark,DW,.09,.05,0,DH-.045,-.105);
 const kick=new T.MeshStandardMaterial({color:C(0xb98f4f),metalness:.9,roughness:.45,emissive:C(0x7a5526),emissiveIntensity:.24});
 const mark=new T.MeshStandardMaterial({color:C(0xd8b06a),metalness:.9,roughness:.36,emissive:C(0x9a6f36),emissiveIntensity:.75});
 const XM=`uniform float uX;uniform vec2 uXC;float xm(vec3 w){return uX<.01?0.:smoothstep(uX+.012,uX-.05,length(vec2(w.x,abs(w.y))-uXC));}`;
 const ghost=(m,keep)=>{const q=m.clone();q.transparent=true;q.onBeforeCompile=h=>{h.uniforms.uX=U.uX;h.uniforms.uXC=U.uXC;h.vertexShader=h.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGW=(modelMatrix*vec4(position,1.)).xyz;');
  h.fragmentShader=h.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGW;'+XM).replace('#include <color_fragment>',`#include <color_fragment>\ndiffuseColor.a*=mix(1.,${keep.toFixed(2)},xm(vGW));if(diffuseColor.a<.01)discard;`)};q.customProgramCacheKey=()=>'g'+keep;return q};
 /* 門內的機芯，用 X 光片的畫法：正對的面淡、轉折的邊亮 */
 const xray=(o={})=>new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:o.line?T.FrontSide:T.DoubleSide,uniforms:{uX:U.uX,uXC:U.uXC,uSpin:U.uSpin,uLit:U.uLit,uR:{value:o.r||0},uP:{value:o.p||0},uCl:{value:o.cl||0},uK:{value:o.k||1}},
  vertexShader:`uniform float uSpin,uR,uP;varying vec3 vW,vN,vL;void main(){float a=uSpin*uR+uP,c=cos(a),s=sin(a);mat2 r=mat2(c,s,-s,c);vec3 p=position,n=${o.line?'vec3(0.,0.,1.)':'normal'};p.xy=r*p.xy;n.xy=r*n.xy;vL=p;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(viewMatrix*modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`${XM}varying vec3 vW,vN,vL;uniform float uLit,uCl,uK;void main(){if(uCl*vL.x<-.001)discard;float m=xm(vW);if(m<.01)discard;float I=${o.line?'.85':'.13+.80*pow(1.-abs(normalize(vN).z),1.2)'};vec3 c=mix(vec3(.80,.56,.29),vec3(1.,.93,.79),I);gl_FragColor=vec4(c,I*m*uK*mix(.2,1.,uLit));}`});
 /* 門內的機芯：精錶的畫法。拉絲平面、拋光倒角、紅寶石軸眼，隔著門面的圓窗往裡看，所以視角一動前後層會錯開 */
 const METAL=(o={})=>new T.ShaderMaterial({transparent:true,side:o.ds?T.DoubleSide:T.FrontSide,uniforms:{uX:U.uX,uXC:U.uXC,uSpin:U.uSpin,uOsc:U.uOsc,uLit:U.uLit,uR:{value:o.r||0},uP:{value:o.p||0},uO:{value:o.o||0},uC:{value:C(o.c||0xc99a55)},uG:{value:o.g===undefined?1:o.g},uE:{value:o.e||0},uQ:{value:o.q||0},uSh:U.uSh,uZ:{value:o.z||0}},
  vertexShader:`uniform float uSpin,uOsc,uR,uP,uO;varying vec3 vW,vN,vL;void main(){float a=uSpin*uR+uP+uOsc*uO,c=cos(a),s=sin(a);mat2 r=mat2(c,s,-s,c);vec3 p=position,n=normal;p.xy=r*p.xy;n.xy=r*n.xy;vL=p;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`${NOISE}${XM}varying vec3 vW,vN,vL;uniform float uLit,uG,uE,uQ,uSh,uZ;uniform vec3 uC;
  float box(vec3 r){float a=smoothstep(.34,.56,abs(r.x))*smoothstep(1.,.80,abs(r.x))*smoothstep(-.5,.1,r.y+.3);return 1.7*a*smoothstep(-.35,.25,r.z)+1.5*smoothstep(.40,.80,r.y)+.22*smoothstep(-.3,-.8,r.y);}
  float ring(vec3 p,vec3 L,vec2 c,float a,float b,float z){float h=z-p.z;if(h<.02)return 1.;float d=length(p.xy+L.xy/L.z*h*.9-c),u=.012+h*.22;return 1.-.62*smoothstep(a+u,a-u,d)*(b>0.?smoothstep(b-u,b+u,d):1.);}
  void main(){vec3 V=normalize(vW-cameraPosition),q=cameraPosition+(vW-cameraPosition)*((.066-cameraPosition.z)/(vW.z-cameraPosition.z));float m=xm(q);if(m<.01)discard;
   vec3 n=normalize(vN);if(dot(n,V)>0.)n=-n;float fl=smoothstep(.93,.99,n.z),rr=length(vL.xy),an=atan(vL.y,vL.x);
   vec3 p=vec3(vW.x,abs(vW.y)-uXC.y,vW.z),Vf=vec3(V.x,V.y*sign(vW.y),V.z),nf=vec3(n.x,n.y*sign(vW.y),n.z);an=atan(vL.y,vL.x);
   vec3 A=vec3(-2.3+uSh*1.5,2.6,3.0)-p,B=vec3(2.9+uSh*1.1,.7,2.3)-p,L=normalize(A),L2=normalize(B),H=normalize(L-Vf),H2=normalize(L2-Vf);
   float sh=1.;if(vW.y>0.){sh*=ring(p,L,vec2(0.0000,0.0000),0.5600,0.4536,-0.2240);sh*=ring(p,L,vec2(0.0000,0.0000),0.3920,0.0000,-0.0336);sh*=ring(p,L,vec2(0.5399,0.6435),0.2800,0.1960,-0.2240);sh*=ring(p,L,vec2(-0.8677,0.2325),0.3383,0.2368,-0.2240);sh*=ring(p,L,vec2(0.7345,-0.2673),0.2217,0.1552,-0.2240);sh*=ring(p,L,vec2(-0.5692,-0.5692),0.2450,0.1715,-0.2240);sh*=ring(p,L,vec2(-0.2307,0.7101),0.1867,0.1307,-0.2240);sh*=ring(p,L,vec2(0.0781,-0.8926),0.2934,0.2520,-0.1680);}                                         // 倒影不算影子，手機少算一半
   if(p.z<-.10)sh*=.45+.55*smoothstep(1.17,.98,length(p.xy+L.xy/L.z*(-.06-p.z)));
   vec3 tg=vec3(-sin(an),cos(an),0.);float gr=.80+.40*h1(vec2(floor(rr*520.),3.)),a1=dot(tg,H),a2=dot(tg,H2);
   float bow=pow(max(0.,1.-a1*a1),70.)*1.15+pow(max(0.,1.-a2*a2),110.)*.55+pow(max(0.,1.-a1*a1),9.)*.16;
   float w=fract((p.x*.82+p.y*.57)*9.),cg=(.10+.34*w*w*smoothstep(1.,.90,w));                         // 日內瓦波紋
   float sat=mix(cg+.10*smoothstep(-1.2,1.2,p.y-p.x*.5),(.115+.95*bow)*gr,uG);
   if(uQ>.5){float g=sin(an*36.+rr*46.)*sin(an*36.-rr*46.);sat=(.16+.85*bow)*(.70+.30*smoothstep(-.5,.5,g))+.14*exp(-rr*rr*22.);}
   if(uZ>0.){float e=1.8/420.;sat*=1.-.55*(smoothstep(e,0.,abs(rr-uZ*.925))+smoothstep(e,0.,abs(rr-uZ*.865)));}
   vec3 R=reflect(Vf,nf);float bl=max(dot(nf,H),0.),sp=pow(bl,90.)*2.4+pow(max(dot(nf,H2),0.),60.)*1.1;
   float I=mix(.07+box(R)*.95,sat,fl);float f=pow(1.-abs(dot(n,V)),3.),k=min(1.,dot(uC,vec3(1.))*1.6);
   vec3 hot=mix(uC,vec3(1.,.93,.80),.62);
   vec3 c=uC*I*1.65*sh+hot*((max(I-.75,0.)*.75+sp*(1.-fl*.93))*k*sh+f*.35*min(1.,.25+k))+uC*uE;
   c+=vec3(.95,.52,.20)*uC*(1.-fl)*smoothstep(.1,-.9,p.z)*exp(-dot(p.xy,p.xy)*1.1)*.9;                  // 背後暖光勾出側緣
   float d=clamp(-vW.z/1.7,0.,1.);c=mix(c,vec3(.075,.050,.031),1.-exp(-d*2.3));
   gl_FragColor=vec4(dith(pow(max(c,0.)*mix(.25,1.,uLit),vec3(1./2.2))),m);}`});
 /* 同材質的零件併成一個網格，手機少畫很多次 */
 const melt=(p,ok)=>{const by=new Map();p.children.filter(o=>o.isMesh&&!o.children.length&&ok(o)).forEach(o=>by.has(o.material)?by.get(o.material).push(o):by.set(o.material,[o]));
  by.forEach((l,mat)=>{if(l.length<2)return;l.sort((a,b)=>a.position.z-b.position.z);const o=l[0],one=l.every(c=>c.position.x===o.position.x&&c.position.y===o.position.y),bx=one?o.position.x:0,by_=one?o.position.y:0,P=[],N=[];
   for(const c of l){c.updateMatrix();const g=(c.geometry.index?c.geometry.toNonIndexed():c.geometry.clone()).applyMatrix4(c.matrix),a=g.attributes.position.array,b=g.attributes.normal.array;for(let i=0;i<a.length;i+=3){P.push(a[i]-bx,a[i+1]-by_,a[i+2]);N.push(b[i],b[i+1],b[i+2])}p.remove(c)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));const m=new T.Mesh(g,mat);m.position.set(bx,by_,0);m.name=o.name;m.renderOrder=o.renderOrder;if(o.name==='mm'){m.frustumCulled=false;m.onBeforeRender=near;m.onAfterRender=far}p.add(m)})};
 const near=r=>r.getContext().depthRange(0,.08),far=r=>r.getContext().depthRange(0,1);
 const put=(geo,mat,p,x,y,z)=>{const c=new T.Mesh(geo,mat);c.name='mm';c.position.set(x,y,z);c.renderOrder=8;c.frustumCulled=false;c.onBeforeRender=near;c.onAfterRender=far;p.add(c);return c};
 const gearGeo=(R0,N,sp,hub,rk=.80,dp=.028)=>{const sh=new T.Shape(),ad=R0*2/N*.92;let first=true;for(let i=0;i<N;i++){const w=2*PI/N,a=i*w;for(const [r,o] of [[R0-ad*1.1,-.30],[R0,-.225],[R0+ad*.8,-.10],[R0+ad*.8,.10],[R0,.225],[R0-ad*1.1,.30]]){const x=Math.cos(a+o*w)*r,y=Math.sin(a+o*w)*r;first?sh.moveTo(x,y):sh.lineTo(x,y);first=false}}sh.closePath();
  const rim=R0*rk,b=hub*1.7,t=.013+R0*.018;for(let i=0;i<sp;i++){const a0=i/sp*2*PI,a1=(i+1)/sp*2*PI,g1=t/rim,g2=t/b,h=new T.Path();h.absarc(0,0,rim,a0+g1,a1-g1,false);h.absarc(0,0,b,a1-g2,a0+g2,true);h.closePath();sh.holes.push(h)}
  return new T.ExtrudeGeometry(sh,{depth:dp,bevelEnabled:true,bevelThickness:.0055,bevelSize:.0034,bevelSegments:1,curveSegments:28})};
 const ringGeo=(r1,r0,dp)=>{const s=new T.Shape();s.absarc(0,0,r1,0,2*PI,false);const h=new T.Path();h.absarc(0,0,r0,0,2*PI,true);s.holes.push(h);return new T.ExtrudeGeometry(s,{depth:dp,bevelEnabled:true,bevelThickness:.007,bevelSize:.006,bevelSegments:2,curveSegments:72})};
 const GOLD=0xc4934f,ROSE=0xa97b50,STEEL=0x8d8069,RUTH=0x6a5a49,bolts=[],mv=new T.Group();mv.name='mv';mv.position.set(0,DH/2,0);W.add(mv);
 {const tick=METAL({c:0xd9ae66,e:.42,g:0}),disc=(r,h)=>{const g=new T.CylinderGeometry(r,r,h,40);g.rotateX(PI/2);return g},gold=METAL({c:GOLD}),steel=METAL({c:STEEL}),ruth=METAL({c:RUTH,g:0}),ruby=METAL({c:0xc01733,g:0,e:.22}),lacq=METAL({c:0x35200f,q:1}),lacq0=METAL({c:0x0c0806,g:0}),rh=METAL({c:0x1f1710,g:0,ds:1});
  for(let i=0;i<7;i++)put(ringGeo(1.125,1.125-(i?.016:.022),.02),gold,mv,0,0,i?-.20-i*.27:-.055).userData.ring=1;
  {const g=new T.CylinderGeometry(1.122,1.022,.12,120,1,true);g.rotateX(PI/2);put(g,rh,mv,0,0,-.11);put(ringGeo(1.030,1.016,.012),gold,mv,0,0,-.178);                 // 內圈斜面，40 格刻度
   for(let i=0;i<40;i++){const a=i/40*2*PI,b=i%10===0,t=new T.BoxGeometry(b?.092:.058,b?.016:.0065,.008);t.rotateY(-.876);t.rotateZ(a);put(t,tick,mv,Math.cos(a)*(b?1.068:1.078),Math.sin(a)*(b?1.068:1.078),b?-.112:-.100)}}                       // 七層圓環往門後退
  const glow=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uX:U.uX,uXC:U.uXC,uLit:U.uLit},vertexShader:VW,fragmentShader:`${NOISE}${XM}varying vec3 vW,vN;uniform float uLit;void main(){vec3 q=cameraPosition+(vW-cameraPosition)*((.066-cameraPosition.z)/(vW.z-cameraPosition.z));float d=length(vec2(vW.x,abs(vW.y)-uXC.y)),a=smoothstep(1.26,1.18,d);gl_FragColor=vec4(dith(mix(vec3(.16,.095,.050),vec3(.98,.66,.34),exp(-d*d*2.1))*mix(.2,1.,uLit)),a*xm(q));}`});
  put(new T.PlaneGeometry(2.4,2.4),glow,mv,0,0,-1.95);                                        // 機芯背後的暖光，把齒輪輪廓襯出來
  const NB=96,RB=.50,MD=RB/NB,zB=-.20;put(gearGeo(RB,NB,6,.12,.86),METAL({c:GOLD,r:1,z:RB}),mv,0,0,zB);
  const train=[[50,48,5,GOLD,74],[165,58,5,ROSE,64],[-20,38,4,STEEL,0],[225,42,4,GOLD,60],[108,32,4,STEEL,0]];
  const blue=METAL({c:0x2f57a8,g:0,e:.10});
  const arm=(x,y,r0)=>{const a=Math.atan2(y,x),d=Math.hypot(x,y),L=1.045-d,s=new T.Shape(),w=.058,t=.62,R=1.045,fx=o=>[Math.cos(o)*R-d,Math.sin(o)*R],o=.115,A=fx(o),B=fx(-o);
   s.absarc(0,0,w,PI/2,PI*1.5,false);s.bezierCurveTo(L*.45,-w*.62,L*t,-w*.45,B[0],B[1]);s.absarc(-d,0,R,-o,o,false);s.bezierCurveTo(L*t,w*.45,L*.45,w*.62,0,w);
   const g=new T.ExtrudeGeometry(s,{depth:.026,bevelEnabled:true,bevelThickness:.013,bevelSize:.011,bevelSegments:3,curveSegments:24});g.rotateZ(a);put(g,ruth,mv,x,y,-.120);
   for(const k of L>.16?[-1,1]:[0]){const q=a+k*.062,sx=Math.cos(q)*1.008,sy=Math.sin(q)*1.008;put(ringGeo(.023,.017,.004),gold,mv,sx,sy,-.080);put(disc(.0165,.014),blue,mv,sx,sy,-.074);const b=new T.BoxGeometry(.030,.0045,.004);b.rotateZ(q*3+k);put(b,lacq0,mv,sx,sy,-.0665)}
   put(ringGeo(.040,.025,.010),gold,mv,x,y,-.076);put(new T.SphereGeometry(.0245,24,16).scale(1,1,.55),ruby,mv,x,y,-.068)};
  for(const [deg,N,sp,c,N2] of train){const f=deg*PI/180,r=MD*N,d=RB+r,x=Math.cos(f)*d,y=Math.sin(f)*d,u=f*NB/(2*PI),aa=u-Math.floor(u),p=f+PI-(.5-aa)*2*PI/N;
   put(gearGeo(r,N,sp,r*.17,.80),METAL({c,r:-NB/N,p,z:r}),mv,x,y,zB);put(disc(.016,.62),steel,mv,x,y,-.38);
   if(N2)put(gearGeo(MD*N2,N2,6,.045,.86),METAL({c:c===GOLD?ROSE:GOLD,r:-NB/N}),mv,x*.93,y*.93,-.72);arm(x,y,r)}
  const bx=Math.cos(-85*PI/180)*.80,by=Math.sin(-85*PI/180)*.80,bal=METAL({c:GOLD,o:1});                                  // 擺輪與游絲
  const bw=ringGeo(.262,.232,.03);put(bw,bal,mv,bx,by,-.15);{const g=new T.BoxGeometry(.48,.022,.018);put(g,bal,mv,bx,by,-.135);const g2=g.clone();g2.rotateZ(PI/2);put(g2,bal,mv,bx,by,-.135)}
  for(let i=0;i<8;i++){const g=disc(.013,.03);g.rotateZ(0);g.translate(Math.cos((i+.5)*PI/4)*.272,Math.sin((i+.5)*PI/4)*.272,.015);put(g,bal,mv,bx,by,-.15)}
  const sp=[];for(let i=0;i<=260;i++){const t=i/260,a=t*PI*2*6.5,r=.035+t*.135;sp.push(new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,0))}put(new T.TubeGeometry(new T.CatmullRomCurve3(sp),420,.0042,6),METAL({c:0x6f86a8,o:.35,e:.25}),mv,bx,by,-.105);arm(bx,by,.26);
  put(disc(.335,.03),lacq,mv,0,0,-.03);put(ringGeo(.352,.332,.03),gold,mv,0,0,-.035);                                     // 中央徽章
  const mk=METAL({c:0xe0b469,e:.55,g:0}),A=.205,B=.103,y0=.120,bar=(x0,y1,x1,y2)=>{const g=new T.BoxGeometry(Math.hypot(x1-x0,y2-y1)+.006,.0125,.012);g.rotateZ(Math.atan2(y2-y1,x1-x0));put(g,mk,mv,(x0+x1)/2,(y1+y2)/2,-.008)};
  for(const s of [-1,1]){bar(0,y0+B,A*s,y0);for(let i=0;i<7;i++)bar(0,y0-B-i*.040,A*s,y0-i*.040)}
  melt(mv,o=>!o.userData.ring);mv.scale.setScalar(1.12);mv.children.forEach(o=>{o.userData.z=o.position.z;if(o.material===mk||o.material===lacq)o.userData.fix=1})}
 const wK=ghost(kick,.14),wW=ghost(wood,.05),wB=ghost(brass,.03),wS=ghost(satin,.03),wL=ghost(lac,0);
 const leaf=s=>{const w=DW/2-.004,u=DW/1024,hy=(DH-.02)/2,sh=new T.Shape(),ho=new T.Path();sh.moveTo(-w/2,-hy);sh.lineTo(w/2,-hy);sh.lineTo(w/2,hy);sh.lineTo(-w/2,hy);sh.closePath();
  const out=s*(DW/4-(62+24)*u),inn=-s*(DW/4-(132+24)*u),gx0=Math.min(out,inn),gx1=Math.max(out,inn),gy1=DH/2-(74+24)*u,gy0=-DH/2+(150+24)*u,gw=gx1-gx0,gh=gy1-gy0,gx=(gx0+gx1)/2,gy=(gy0+gy1)/2;
  ho.moveTo(gx0,gy0);ho.lineTo(gx1,gy0);ho.lineTo(gx1,gy1);ho.lineTo(gx0,gy1);ho.closePath();sh.holes.push(ho);
  const g=new T.ExtrudeGeometry(sh,{depth:.09,bevelEnabled:false});g.translate(0,0,-.045);const uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+s*DW/4+DW/2)/DW,p.getY(i)/DH+.5);
  const q=new T.Group();q.name='leaf';q.userData.s=s;q.position.set(s*DW/2,0,-.02);const m=new T.Mesh(g,wW);m.position.set(-s*DW/4,DH/2,0);q.add(m);
  for(const z of [.04,-.04]){box(m,wB,gw,.014,.014,gx,gy1-.007,z);box(m,wB,gw,.014,.014,gx,gy0+.007,z);box(m,wB,.014,gh,.014,gx0+.007,gy,z);box(m,wB,.014,gh,.014,gx1-.007,gy,z)}
  const gl=new T.Mesh(new T.PlaneGeometry(gw,gh),glassM);gl.position.set(gx,gy,0);gl.renderOrder=5;m.add(gl);box(m,wK,w-.10,.17,.012,0,-DH/2+.135,.05);box(m,wS,.012,DH-.02,.092,-s*(w/2-.006),0,0);
  const X=-s*DW/2,hx=X+s*.175,cyl=(r,h,mt,x,y,z,rx=0)=>{const c=new T.Mesh(new T.CylinderGeometry(r,r,h,24),mt);c.position.set(x,y,z);c.rotation.x=rx;q.add(c);return c};
  for(const [y,h] of [[DH/2+1.12,.86],[DH/2-1.12,.86]]){cyl(.0225,h,wB,hx,y,.175);for(const k of [-1,1]){cyl(.0285,.05,wS,hx,y+k*(h/2-.005),.175);cyl(.0265,.012,wB,hx,y+k*(h/2-.045),.175);cyl(.013,.13,wS,hx,y+k*(h/2-.13),.11,PI/2);cyl(.034,.012,wB,hx,y+k*(h/2-.13),.05,PI/2)}
   for(let i=0;i<9;i++)cyl(.0245,.006,wS,hx,y-.08+i*.02,.175)}                      // 握把中段的滾花
  // 徽章：每扇門各半，黃銅外環加七層標記
  const d=new T.Group();d.position.set(X,DH/2,.045);q.add(d);const a0=s>0?-PI/2:PI/2;                // s=1 是右扇
  const half=(r,z,t,mt)=>{const c=new T.Mesh(new T.CylinderGeometry(r,r,t,72,1,false,s>0?0:PI,PI),mt);c.rotation.x=PI/2;c.position.z=z;d.add(c)};
  const arc=(r,t,z,mt)=>{const c=new T.Mesh(new T.TorusGeometry(r,t,14,72,PI),mt);c.rotation.z=a0;c.position.z=z;d.add(c)};
  half(.53,.02,.04,wS);half(.50,.045,.012,wL);arc(.515,.022,.042,wB);arc(.462,.0055,.052,wB);
  const bar=(x0,y0,x1,y1)=>{const L=Math.hypot(x1-x0,y1-y0),c=new T.Mesh(new T.BoxGeometry(L,.0135,.016),mark);c.position.set((x0+x1)/2*s,(y0+y1)/2,.058);c.rotation.z=Math.atan2(y1-y0,x1-x0)*s;d.add(c)};
  const A=.285,B=.143,y0=.165;bar(0,y0+B,A,y0);for(let i=0;i<7;i++)bar(0,y0-B-i*.056,A,y0-i*.056);

  const xm_=METAL({c:0x745430,g:0}),xh=xray({k:.28}),xl=xray({line:1,k:.20}),part=(geo,x,y,z,rz=0,p=q)=>{const c=put(geo,xm_,p,x,y,z);c.rotation.z=rz;return c},rod=(r,h)=>new T.CylinderGeometry(r,r,h,20,1);
  for(const k of [-1,1]){const hg=new T.Mesh(rod(.0225,.86),xh);hg.position.set(hx,DH/2+k*1.12,.175);hg.renderOrder=10;q.add(hg);                                                                              // 上下天地栓、彈簧、橫向鎖栓、鉸鏈
   const vx=X+s*.394,B=new T.Group();B.userData={k,s,y:1};q.add(B);bolts.push(B);part(rod(.024,.72),vx,DH/2+k*1.61,-.03,0,B);part(rod(.040,.16),vx,DH/2+k*1.93,-.03,0,B);
   const pts=[];for(let i=0;i<=150;i++){const t=i/150;pts.push(new T.Vector3(Math.cos(t*PI*2*9)*.050,(t-.5)*.40,Math.sin(t*PI*2*9)*.050))}part(new T.TubeGeometry(new T.CatmullRomCurve3(pts),220,.0065,6),vx,DH/2+k*1.55,-.03);
   for(const o of [-.24,.24])part(new T.TorusGeometry(.058,.012,10,28),vx,DH/2+k*1.55+o,-.03).rotation.x=PI/2;
   if(s>0){const H=new T.Group();H.userData={k,s,x:1};q.add(H);bolts.push(H);part(rod(.036,.62),X+.10,DH/2+k*1.42,-.01,PI/2,H);part(rod(.052,.05),X+.38,DH/2+k*1.42,-.01,PI/2,H)}
   const cs=new T.BoxGeometry(.30,.17,.05);part(cs,X+s*.19,DH/2+k*1.42,-.03);const ce=new T.LineSegments(new T.EdgesGeometry(cs),xl);ce.position.set(X+s*.19,DH/2+k*1.42,-.03);ce.renderOrder=9;q.add(ce);
   for(const y of [1.66,1.02]){part(rod(.034,.30),-s*.045,DH/2+k*y,.0);const pl=new T.BoxGeometry(.17,.26,.012);part(pl,-s*.14,DH/2+k*y,-.02);const e=new T.LineSegments(new T.EdgesGeometry(pl),xl);e.position.set(-s*.14,DH/2+k*y,-.02);e.renderOrder=9;q.add(e);for(const u of [-.08,.08])part(new T.TorusGeometry(.016,.005,8,18),-s*.16,DH/2+k*(y+u),.0)}}
  const fr=new T.EdgesGeometry(new T.BoxGeometry(DW/2-.10,DH-.12,.06)),fe=new T.LineSegments(fr,xl);fe.position.set(-s*DW/4,DH/2,0);fe.renderOrder=9;q.add(fe);
  melt(q,o=>o.name==="mm"||o.material===wB||o.material===wS);W.add(q)};leaf(-1);leaf(1);

const film=new T.Mesh(new T.PlaneGeometry(DW,DH),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:U,vertexShader:VW,fragmentShader:`${NOISE}varying vec3 vW,vN;uniform float uX,uFilm,uLit;uniform vec2 uXC;void main(){if(uX<.01)discard;float d=length(vec2(vW.x,abs(vW.y))-uXC),m=smoothstep(uX+.012,uX-.05,d),aa=fwidth(d);
  float ring=1.-smoothstep(.004,.004+aa*1.3,abs(d-uX)),gl=exp(-abs(d-uX)*16.)*.20+step(uX,d)*exp((uX-d)*4.2)*.11;vec3 c=mix(vec3(.040,.027,.018),vec3(.135,.088,.052),exp(-d*d*1.1)*.75);c=mix(c,vec3(1.,.88,.66),max(ring*.85,gl)*step(.01,uX));gl_FragColor=vec4(dith(c),max(m*uFilm,(ring*.85+gl)*uLit*smoothstep(0.,.3,uFilm)));}`}));film.position.set(0,DH/2,.066);film.renderOrder=6;W.add(film);
 const pool=new T.Mesh(new T.PlaneGeometry(6,4),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:U,vertexShader:VW,fragmentShader:`${NOISE}varying vec3 vW,vN;uniform float uX,uLit,uW;void main(){float z=vW.z-.1,wd=uW*.5*(1.+z*.42),e=.03+z*.10,bm=smoothstep(wd+e,wd-e*.6,abs(vW.x))*smoothstep(0.,.06,uW)*exp(-z*.42)*smoothstep(3.95,2.2,z)*smoothstep(3.,2.4,abs(vW.x)),a=exp(-vW.x*vW.x*.95/(1.+z*.35))*exp(-z*.85)*smoothstep(0.,.25,z)*smoothstep(4.,2.5,z)*smoothstep(3.,2.,abs(vW.x));gl_FragColor=vec4(dith(vec3(1.,.60,.28)*a*.34*smoothstep(0.,1.3,uX)*uLit+vec3(1.,.80,.54)*bm*.62),1.);}`}));pool.rotation.x=-PI/2;pool.position.set(0,.006,2.1);pool.renderOrder=4;S.add(pool);
 S.add(W);const M=W.clone();M.scale.y=-1;{const c=new Map();M.traverse(o=>{if(o.name==='mm'){let m=c.get(o.material);if(!m){m=o.material.clone();m.uniforms=o.material.uniforms;m.depthTest=m.depthWrite=false;m.side=T.FrontSide;c.set(o.material,m)}o.material=m}})}M.traverse(o=>{if(o.material&&!Array.isArray(o.material)&&o.material.transparent)o.renderOrder-=60});S.add(M);{const q=new T.Mesh(new T.PlaneGeometry(DW,DH),new T.ShaderMaterial({uniforms:U,vertexShader:VW,fragmentShader:'varying vec3 vW,vN;uniform float uN,uOp;void main(){gl_FragColor=vec4(vec3(.80,.62,.40)*(.12+.5*uN+.35*uOp)*exp(vW.y*.12),1.);}',side:T.DoubleSide}));q.position.set(0,-DH/2,-.35);q.name='mb';S.add(q);S.userData.mb=q}
 const all=n=>[W,M].flatMap(g=>g.children.filter(o=>o.name===n)),mvs=all('mv'),leaves=[W,M].flatMap(g=>g.children.filter(o=>o.name==='leaf'));

 /* 門外地面：深色拋光石材，倒映門面；門開後透出暖光 */
 const fl=new T.Mesh(new T.PlaneGeometry(34,16),new T.ShaderMaterial({transparent:true,uniforms:U,vertexShader:VW,fragmentShader:`${NOISE}varying vec3 vW,vN;uniform float uLit,uOp,uGap,uHV,uN;
  void main(){vec2 p=vW.xz;vec3 V=normalize(cameraPosition-vW);float fr=pow(1.-max(V.y,0.),3.);
   vec2 g=abs(fract(p/vec2(1.8,1.8)+vec2(.5,.0))-.5)*1.8,aa=fwidth(p);float j=1.-smoothstep(.004,.004+max(aa.x,aa.y)*1.2,min(.9-g.x,.9-g.y));
   vec2 id=floor(p/1.8+vec2(.5,0.));vec2 q=p*.55+h1(id)*17.;vec3 c=mix(vec3(.066,.052,.041),vec3(.105,.082,.063),fb(q*1.6));c+=vec3(.50,.38,.24)*vein(q)*.34;
   c*=mix(.35,1.,uLit);c*=1.-.45*j;float w=${(DW/2).toFixed(2)}+max(p.y,0.)*.36,sp=smoothstep(w+.15+p.y*.25,w-.25-p.y*.12,abs(p.x))*exp(-p.y*.30);
   c+=vec3(.95,.74,.47)*sp*uOp*.85;c+=vec3(.95,.72,.44)*(.05+.17*uN)*(1.-uOp)*uLit*smoothstep(1.25,.5,abs(p.x))*exp(-p.y*.55);c+=vec3(1.,.78,.48)*uGap*exp(-abs(p.x)*(9.-min(p.y,2.)*2.2))*exp(-p.y*1.1)*.35;
   {float bz=(fract((p.y-1.7)/2.6)-.5)*2.6;vec2 q=vec2(uHV-.17-abs(p.x),bz);c+=vec3(.80,.56,.32)*exp(-dot(q,q)*1.7)*.34*uLit;c+=vec3(1.,.86,.62)*(1.-smoothstep(.035,.05,length(q)))*uLit;}
   float ln=1.-smoothstep(.006,.006+aa.x*1.3,abs(abs(p.x)-1.69));{float bz=(fract((p.y-1.7)/2.6+.5)-.5)*2.6;ln=max(ln,(1.-smoothstep(.006,.006+aa.y*1.3,abs(bz)))*.8);}c=mix(c,vec3(.62,.45,.24)*mix(.3,1.,uLit),ln*.8*exp(-p.y*.12));
   c*=.62+.38*smoothstep(0.,.55,p.y);c*=smoothstep(12.,2.5,p.y)*.6+.4;
   gl_FragColor=vec4(dith(c),min(.95,mix(.90,.56,clamp(fr*1.5,0.,1.))+p.y*.02));}`}));fl.rotation.x=-PI/2;fl.position.z=8.0;fl.renderOrder=-20;S.add(fl);

 /* 室內 */
 const I=new T.Group();S.add(I);const RM=body=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:VW,fragmentShader:`${NOISE}varying vec3 vW,vN;${ROOM}${body}`});
 const plaster=RM(`void main(){vec3 c=wall(vW,vN);c*=.985+.03*fb(vW.zy*3.+vW.x);
  if(abs(vN.x)>.5){float bay=${(-ZE/7).toFixed(4)},b=fract((-vW.z-.35)/bay)*bay;vec2 h=vec2(bay*.5-.28,1.62),q=abs(vec2(b-bay*.5,vW.y-2.36))-h;float d=max(q.x,q.y),aa=fwidth(d);float s1=smoothstep(.030+aa,.030,abs(d)),s2=smoothstep(.006+aa,.006,abs(d+.075));
   float lt=(q.y>q.x?sign(vW.y-2.36):.3);c*=1.+s1*.16*lt*sign(-d)-s2*.10;c=mix(c,vec3(.80,.62,.37),smoothstep(.004+aa,.004,abs(vW.y-.24))*.8);c*=1.-.14*step(vW.y,.24);}
  if(vN.y<-.5){float bay=${(-ZE/7).toFixed(4)},b=(fract((-vW.z-.35)/bay)-.5)*bay;float X=max(uHW-1.1,.62);vec2 q=vec2(abs(vW.x)-X,b);float r=length(q);c=mix(c,vec3(1.,.97,.88),smoothstep(.052,.04,r));c=mix(c,vec3(.72,.55,.32),smoothstep(.008,.004,abs(r-.058)));}
  gl_FragColor=vec4(dith(c),1.);}`);
 const rib=RM(`void main(){vec3 V=normalize(cameraPosition-vW);float L=abs(vN.z)>.5?.66:.93;L+=.10*exp(-(${RY.toFixed(2)}-vW.y)*.8)-.16*exp(-vW.y*2.5);gl_FragColor=vec4(dith(mix(vec3(.38,.29,.19),vec3(.985,.93,.815),pow(max(L,0.),1.35))*tone(deep(vW.z))),1.);}`);
 const gilt=RM('void main(){float g=.55+.45*sin(vW.y*1.3+vW.x*.7+vW.z*.9);gl_FragColor=vec4(dith(mix(vec3(.56,.40,.20),vec3(.90,.73,.45),g)),1.);}');
 const stone=RM(`void main(){vec3 V=normalize(vW-cameraPosition),r=vec3(V.x,-V.y,V.z);vec3 q=vW;float sx=r.x<0.?-1.:1.,tx=(sx*uHW-q.x)/(abs(r.x)<1e-4?sx*1e-4:r.x),ty=(${RY.toFixed(2)}-q.y)/max(r.y,1e-4),tz=(${ZE.toFixed(1)}-q.z)/min(r.z,-1e-4);
   vec3 n=vec3(-sx,0.,0.);float t=tx;if(ty<t){t=ty;n=vec3(0.,-1.,0.);}if(tz<t){t=tz;n=vec3(0.,0.,1.);}vec3 rc=wall(q+r*t,n);{vec3 e=q+r*t;if(n.z>.5)rc=mix(rc,vec3(1.,.96,.87),smoothstep(.5,-.3,max(abs(e.x)-uHW*.8,abs(e.y-2.3)-1.8)));}
   vec2 p=vW.xz;vec3 c=mix(vec3(.74,.62,.46),vec3(.84,.73,.56),fb(p*1.4));c=mix(c,vec3(.60,.46,.30),vein(p*.6+3.)*.35);
   float bay=${(-ZE/7).toFixed(4)},b=fract(-p.y/bay),e=min(b,1.-b)*bay;c*=1.-.25*(1.-smoothstep(.004,.02,e));c*=.80+.20*(1.-exp(-(uHW-abs(p.x))*2.5));
   float X=uHW-.42,aa=fwidth(p.x);c=mix(c,vec3(.66,.48,.26),(1.-smoothstep(.007,.007+aa*1.3,abs(abs(p.x)-X)))*.85);{float bz=(fract((-p.y-.35)/bay)-.5)*bay;vec2 w=vec2(abs(p.x)-max(uHW-1.1,.62),bz);c+=vec3(.16,.14,.10)*exp(-dot(w,w)*2.6);}
   float fr=.22+.55*pow(1.-abs(V.y),3.);gl_FragColor=vec4(dith(mix(c,rc,fr)*tone(deep(vW.z))),1.);}`);
 const mesh=(m)=>{const q=new T.Mesh(new T.PlaneGeometry(1,1),m);I.add(q);return q};
 const rf=mesh(stone),rc=mesh(plaster),rl=mesh(plaster),rr=mesh(plaster);rf.rotation.x=-PI/2;rc.rotation.x=PI/2;rl.rotation.y=PI/2;rr.rotation.y=-PI/2;
 const ends=[0,1,2,3].map(()=>mesh(plaster)),trims=[0,1,2,3].map(()=>box(I,gilt,1,1,.05,0,0,0)),ribs=[];
 for(let i=0;i<7;i++){const g=new T.Group();g.position.z=-1.75+(ZE+1.75)/7*i;for(let k=0;k<3;k++)box(g,rib,1,1,.2,0,0,0);for(let k=0;k<3;k++)box(g,gilt,1,1,.016,0,0,.104);for(let k=0;k<1;k++)box(g,lin,1,.012,.02,0,0,-.13);I.add(g);ribs.push(g)}
 /* 盡頭的洞：挖成透明，露出後面正在放大的網頁 */
 const hole=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0,opacity:0,transparent:true,blending:T.NoBlending,fog:false,toneMapped:false}));hole.position.set(0,PY,ZE+.01);hole.renderOrder=-50;S.add(hole);
 const veil=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uV:{value:1},uG:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float uV,uG;void main(){float d=length(v*vec2(1.5,1.7));gl_FragColor=vec4(mix(vec3(1.,.965,.88),vec3(.86,.73,.53),smoothstep(.05,1.05,d))*uG,uV);}'}));veil.material.premultipliedAlpha=false;veil.position.set(0,PY,ZE+.02);S.add(veil);

 let PH=4,vw=1,vh=1,aspect=1,dist=12,rcy=0,on=null,mx=0,lx=0,my=0,ly=0,spin=0,born=-1,n=0,nTo=0,slow=0,cnt=0,q=1,dead=false;
 const CY=2.74;                                                                     // 門面構圖的中心高
 const hall=()=>{const HV=cl(1.15+aspect*1.35,2.12,3.5);U.uHV.value=HV;const sh=new T.Shape(),h=new T.Path();sh.moveTo(-HV,0);sh.lineTo(HV,0);sh.lineTo(HV,VY);sh.lineTo(-HV,VY);sh.closePath();h.moveTo(-DW/2,0);h.lineTo(DW/2,0);h.lineTo(DW/2,DH);h.lineTo(-DW/2,DH);h.closePath();sh.holes.push(h);const g=new T.ShapeGeometry(sh);all('bk').forEach(m=>{m.geometry=g});
  all('sL').forEach(m=>m.position.set(-HV,VY/2,12));all('sR').forEach(m=>m.position.set(HV,VY/2,12));all('cl').forEach(m=>{m.scale.x=HV*2;m.position.set(0,VY,12)});all('lamp').forEach(m=>m.position.x=m.userData.s*(OW+HV)/2);
  const J=Math.min(.34,(HV-OW)*.62),K=.42;all('pier').forEach(p=>{const c=p.children,G=(m,w,h,x,y)=>{m.scale.set(w,h,1);m.position.x=x;m.position.y=y};G(c[0],J,VY,-HV+J/2,VY/2);G(c[1],J,VY,HV-J/2,VY/2);G(c[2],HV*2,K,0,VY-K/2);const e=.018;G(c[3],e,VY-K,-HV+J-e/2,(VY-K)/2);G(c[4],e,VY-K,HV-J+e/2,(VY-K)/2);G(c[5],(HV-J)*2,e,0,VY-K+e/2)})};
 const fit=()=>{hall();PH=Math.min(4,3.4/aspect);const hw=PH*aspect/2,hh=PH/2,HW=Math.max(hw+.45,1.8);U.uHW.value=HW;const L=-ZE-.08;
  rf.scale.set(HW*2,L,1);rf.position.set(0,.001,-ZE*-.5-.04);rc.scale.set(HW*2,L,1);rc.position.set(0,RY,ZE/2-.04);rl.scale.set(L,RY,1);rl.position.set(-HW,RY/2,ZE/2-.04);rr.scale.set(L,RY,1);rr.position.set(HW,RY/2,ZE/2-.04);
  const top=PY+hh,bot=PY-hh,E=(m,w,h,x,y)=>{m.scale.set(w,h,1);m.position.set(x,y,ZE)};E(ends[0],HW*2,RY-top,0,(RY+top)/2);E(ends[1],HW*2,bot,0,bot/2);E(ends[2],HW-hw,PH,-(HW+hw)/2,PY);E(ends[3],HW-hw,PH,(HW+hw)/2,PY);
  const t=.022,F=(m,w,h,x,y)=>{m.scale.set(w,h,1);m.position.set(x,y,ZE+.03)};F(trims[0],hw*2+t*2,t,0,top+t/2);F(trims[1],hw*2+t*2,t,0,bot-t/2);F(trims[2],t,PH,-hw-t/2,PY);F(trims[3],t,PH,hw+t/2,PY);
  const J=Math.min(.24,(HW-hw)*.5),K=RY-(top+.12);ribs.forEach(g=>{const c=g.children,G=(m,w,h,x,y)=>{m.scale.set(w,h,1);m.position.x=x;m.position.y=y};G(c[0],J,RY,-HW+J/2,RY/2);G(c[1],J,RY,HW-J/2,RY/2);G(c[2],HW*2,K,0,RY-K/2);
   const e=.013;G(c[3],e,RY-K,-HW+J-e/2,(RY-K)/2);G(c[4],e,RY-K,HW-J+e/2,(RY-K)/2);G(c[5],(HW-J)*2,e,0,RY-K+e/2);G(c[6],(HW-J)*2,1,0,RY-.02)});
  hole.scale.set(PH*aspect,PH,1);veil.scale.set(PH*aspect,PH,1)};
 const size=()=>{R.setPixelRatio(Math.max(1,Math.min(devicePixelRatio||1,2)*q));R.setSize(vw,vh,false)};
 return {
  D,
  layout(w,h,r){if(w!==vw||h!==vh){vw=w;vh=h;aspect=w/h;size();cam.aspect=aspect;fit()}
   if(!on){const rh=Math.max(r.height,140);dist=Math.max(5.60/(2*TAN)*(vh/rh),OW*2*1.38/(2*TAN*aspect));rcy=r.top+r.height/2}},
  look(x,y){lx=x;ly=-y},code(k){nTo=k/4},
  enter(t,cb){on={t,...cb};nTo=1},
  frame(t,dt){if(dead)return;if(born<0)born=t;
   if(!on&&t-born>.8){slow+=dt;if(++cnt===30){if(slow/30>.023&&q>.5){q*=.8;size()}slow=cnt=0}}           // 裝置跑不動就降低解析度
   mx+=(lx-mx)*Math.min(1,dt*2);my+=(ly-my)*Math.min(1,dt*2);n+=(nTo-n)*Math.min(1,dt*5);
   const a=t-born,lit=ss(.1,1.9,a),arr=Math.pow(1-cl(a/3.2),3),e=on?t-on.t:-1,op=on?.05*ss(.98,1.42,e)+.95*ss(1.27,2.85,e):0,k=on?cl((e-1.15)/(D-1.15)):0,un=on?ss(.05,.65,e):0,go=k*k*k*(k*(k*6-15)+10);
   U.uLit.value=lit;U.uOp.value=op;U.uIn.value=1;const lamp=on?cl((e-.95)/2.3):0;U.uN.value=mix(.22*n,1.,lamp*(2-lamp));U.uW.value=(1-Math.cos(op*1.62))*DW*(1-ss(.35,.6,go));{const base=ss(1.3,3.3,a),R=1.30*base+n*1.40;U.uX.value=on?(e<.55?Math.max(U.uX.value,mix(R,2.75,ss(0,.4,e))):e<1.12?mix(2.75,.525,ss(.55,1.12,e)):0):R;const f=(1-ss(.0,.6,n))*(on?0:1);U.uXC.value.set(0*f,DH/2+0*f);U.uFilm.value=.86}
   spin+=dt*(.085+n*.10+(on?1.5*ss(0,.4,e)*(1-ss(.8,1.7,e)):0));U.uSpin.value=spin;U.uOsc.value=Math.sin(t*3.1)*1.5;U.uSh.value=mx*1.1+Math.sin(t*.35)*.45;mvs.forEach(g=>{g.visible=U.uX.value>.02;g.children.forEach((o,i)=>{const z=o.userData.z,j=o.userData.ring?i*.10:.55+(i%6)*.11,s=o.userData.fix?(o.scale.setScalar(1+.24*(on?ss(.6,1.1,e):0)),0):1-cl((a-1.0-j)/1.5),h=s*s*s;o.position.z=z*(o.userData.ring?1+n*.30:1)-h*2.2})});bolts.forEach(b=>{const u=b.userData;u.x?b.position.x=un*.30*u.s:b.position.y=-un*.14*u.k});
   U.uGap.value=(.35+.65*n)*lit*(1-op);
   halo.material.opacity=lit*.6;spot.intensity=lit*(2.6+n*.5);amb.intensity=.08+.16*lit;
   const vis=on&&go>.55;fl.visible=M.visible=!vis;S.userData.mb.visible=!vis;hole.visible=!!on;
   leaves.forEach(m=>m.rotation.y=m.userData.s*op*-1.62);
   veil.material.uniforms.uV.value=1-ss(.28,.72,k);veil.material.uniforms.uG.value=on?mix(.50,1.,ss(.95,2.1,e)):.22+.28*n;
   const z0=dist+.2,z=mix(z0,ZE+PH/(2*TAN),go)+arr*2.4,y=mix(1.7,PY,ss(0,.6,go)),sw=1-ss(0,.35,go);
   cam.position.set((mx*.9+Math.sin(t*.4)*.16)*sw,y,z);cam.rotation.set(0,Math.atan2(cam.position.x,z0)*.7*sw,0);
   const py=vh/2-(CY-y)/((z0-.2)*TAN)*vh/2,oy=(py-rcy)*(1-ss(0,.6,go));cam.setViewOffset(vw,vh,0,oy,vw,vh);cam.updateMatrixWorld();
   R.render(S,cam);
   if(on){const d=cam.position.z-ZE,s=PH/(2*TAN*d),px=vh/(2*TAN*d);on.place(s,-cam.position.x*px,(cam.position.y-PY)*px-oy);if(k>=1){const f=on.done;on.done=null;f&&f()}}},
  lose(){if(dead)return;dead=true;R.dispose();R.forceContextLoss()}
 }}
window.XGate={create};
})();
