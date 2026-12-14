/* Цифровая бәйге — 3D-сцена скачек (three.js). Автор игры: Сагидуллина Надежда Юрьевна.
   Модель коня: Horse.glb из примеров three.js (см. CREDITS.md). */
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';

var KZ=window.KZ;
var R3={ok:false,ready:false,failed:false,quality:'high'};
window.Race3D=R3;
var params=new URLSearchParams(location.search);

function webglOK(){try{var c=document.createElement('canvas');return !!(window.WebGLRenderingContext&&(c.getContext('webgl2')||c.getContext('webgl')));}catch(e){return false;}}

var renderer,scene,camera,clock,sun,hemi,horseProto=null,horseClip=null,horseH=1;
var L=120,LANE=3.4;
var horses=[],teamsKey='',mode='idle',modeT=0,host=null,running=false;
var dust,dustPos,dustCol,dustAge,dustVel,DUSTN=420,dustI=0;
var flags=[],crowd=null,crowdBase=[],eagle,confetti=null,podiumGroup,finishGroup,ribbon;
var camPos=new THREE.Vector3(-30,30,60),camLook=new THREE.Vector3(20,0,0),tmpV=new THREE.Vector3();
var fpsT=0,fpsN=0,fpsChecks=0;
var W=1;

function canvasTex(w,h,draw){var c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function std(color,o){return new THREE.MeshStandardMaterial(Object.assign({color:color,roughness:0.75,metalness:0},o||{}));}
function shade(hex,k){var c=new THREE.Color(hex);c.multiplyScalar(k);return c;}

function init(){
  try{
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:params.get('shots')==='1'});
  }catch(e){R3.failed=true;window.dispatchEvent(new Event('race3d'));return;}
  if(params.get('q')==='low')R3.quality='low';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,R3.quality==='low'?1:1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=R3.quality!=='low';renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.domElement.className='r3d-canvas';
  scene=new THREE.Scene();scene.fog=new THREE.Fog(0xcdeefa,160,1000);
  camera=new THREE.PerspectiveCamera(42,16/9,0.5,1400);
  clock=new THREE.Clock();
  buildWorld();
  new GLTFLoader().load(new URL('../assets/models/Horse.glb',import.meta.url).href,function(g){
    var mesh=null;g.scene.traverse(function(o){if(o.isMesh&&!mesh)mesh=o;});
    horseProto=mesh;horseClip=g.animations[0];
    var P=mesh.geometry.attributes.position,bb=new THREE.Box3(),vv=new THREE.Vector3();for(var q=0;q<P.count;q++){vv.fromBufferAttribute(P,q);bb.expandByPoint(vv);}var sz=new THREE.Vector3();bb.getSize(sz);
    horseH=sz.y;R3.horseInfo={size:sz.toArray(),min:bb.min.toArray(),max:bb.max.toArray()};
    R3.ok=true;R3.ready=true;window.dispatchEvent(new Event('race3d'));
  },undefined,function(err){console.error('Horse load failed',err);R3.failed=true;window.dispatchEvent(new Event('race3d'));});
}

/* ---------------- мир ---------------- */
function buildWorld(){
  // небо
  var skyGeo=new THREE.SphereGeometry(900,32,16);
  var skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color(0x2f9fe8)},mid:{value:new THREE.Color(0x8fd3f7)},bot:{value:new THREE.Color(0xe4f7ff)}},
    vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 top;uniform vec3 mid;uniform vec3 bot;varying vec3 vP;void main(){float h=vP.y;vec3 c=h>0.18?mix(mid,top,smoothstep(0.18,0.75,h)):mix(bot,mid,smoothstep(-0.02,0.18,h));gl_FragColor=vec4(c,1.0);}'});
  var sky=new THREE.Mesh(skyGeo,skyMat);sky.name='sky';scene.add(sky);R3.sky=sky;
  // солнце-диск
  var sunTex=canvasTex(256,256,function(c,w,h){var g=c.createRadialGradient(128,128,10,128,128,128);g.addColorStop(0,'rgba(255,250,220,1)');g.addColorStop(0.25,'rgba(255,236,150,0.95)');g.addColorStop(0.5,'rgba(255,220,120,0.35)');g.addColorStop(1,'rgba(255,220,120,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
  var sunSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:sunTex,fog:false,depthWrite:false,transparent:true}));sunSpr.scale.set(120,120,1);sunSpr.position.set(-160,230,-620);scene.add(sunSpr);R3.sunSpr=sunSpr;
  // свет
  hemi=new THREE.HemisphereLight(0xcdeeff,0x6f8f3a,1.15);scene.add(hemi);
  sun=new THREE.DirectionalLight(0xfff0d0,2.6);sun.position.set(-30,60,40);sun.castShadow=renderer.shadowMap.enabled;
  sun.shadow.mapSize.set(2048,2048);var sc=sun.shadow.camera;sc.left=-34;sc.right=34;sc.top=26;sc.bottom=-26;sc.near=1;sc.far=200;sun.shadow.bias=-0.0006;sun.shadow.normalBias=0.03;
  scene.add(sun);scene.add(sun.target);
  // земля с холмами
  var gGeo=new THREE.PlaneGeometry(1400,900,140,90);gGeo.rotateX(-Math.PI/2);
  var pos=gGeo.attributes.position,cols=[],cA=new THREE.Color(0x8fcf4f),cB=new THREE.Color(0x6db33f),cC=new THREE.Color(0xb9d66a),tc=new THREE.Color();
  for(var i=0;i<pos.count;i++){var x=pos.getX(i)+L/2,z=pos.getZ(i);var d=Math.max(0,Math.abs(z)-22);
    var hgt=(Math.sin(x*0.021)*Math.cos(z*0.017)*0.5+0.5)*Math.min(1,d/60)*5+(Math.sin(x*0.007+1.3)*0.5+0.5)*Math.min(1,d/160)*7*(z<0?1:0.4);
    if(z<-260)hgt*=Math.max(0,1-(-260-z)/180);
    pos.setY(i,hgt-0.02);var n=(Math.sin(x*0.13)*Math.sin(z*0.11)+1)/2;tc.copy(cA).lerp(cB,n);if(hgt>8)tc.lerp(cC,Math.min(1,(hgt-8)/10)*0.6);cols.push(tc.r,tc.g,tc.b);}
  pos.needsUpdate=true;gGeo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));gGeo.computeVertexNormals();
  var ground=new THREE.Mesh(gGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));ground.position.x=L/2;ground.receiveShadow=true;scene.add(ground);
  buildMountains();buildHills();buildClouds();buildYurts();buildEagle();
  // финиш (арка будет перестроена под ширину трассы)
  finishGroup=new THREE.Group();scene.add(finishGroup);
  // пыль
  var dg=new THREE.BufferGeometry();dustPos=new Float32Array(DUSTN*3);dustCol=new Float32Array(DUSTN*4);dustAge=new Float32Array(DUSTN).fill(9);dustVel=new Float32Array(DUSTN*3);
  for(var j=0;j<DUSTN;j++){dustPos[j*3+1]=-50;}
  dg.setAttribute('position',new THREE.BufferAttribute(dustPos,3));dg.setAttribute('color',new THREE.BufferAttribute(dustCol,4));
  var dTex=canvasTex(64,64,function(c){var g=c.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64);});
  dust=new THREE.Points(dg,new THREE.PointsMaterial({size:1.5,map:dTex,vertexColors:true,transparent:true,depthWrite:false,sizeAttenuation:true}));dust.frustumCulled=false;scene.add(dust);
}
function buildMountains(){
  var rock=new THREE.MeshStandardMaterial({color:0x7d93b8,roughness:1,flatShading:true});
  var rock2=new THREE.MeshStandardMaterial({color:0x6a84ad,roughness:1,flatShading:true});
  var snow=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.9,flatShading:true,emissive:0x223344,emissiveIntensity:0.15});
  var g=new THREE.Group();
  function peak(x,z,r,h,seg,mat){var m=new THREE.Mesh(new THREE.ConeGeometry(r,h,seg,1),mat);m.position.set(x,h/2-2,z);m.rotation.y=Math.random()*3;g.add(m);
    var k=0.38;var s=new THREE.Mesh(new THREE.ConeGeometry(r*k*1.03,h*k,seg,1),snow);s.position.set(x,h-h*k/2-2+0.05,z);s.rotation.y=m.rotation.y;g.add(s);}
  var rnd=mulberry(7);
  for(var i=0;i<26;i++){var x=-260+i*26+rnd()*14,z=-430-rnd()*120,h=70+rnd()*90;peak(x,z,h*0.75+rnd()*30,h,5+Math.floor(rnd()*3),i%2?rock:rock2);}
  peak(L*0.62,-470,95,205,4,rock); // Хан-Тенгри — самая высокая пирамида
  for(var k=0;k<16;k++){var x2=-220+k*42+rnd()*20;peak(x2,-330-rnd()*40,40+rnd()*20,45+rnd()*30,6,rock2);}
  scene.add(g);
}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function buildHills(){var rnd=mulberry(3);var mats=[std(0x7fc24a,{roughness:1}),std(0x93cc55,{roughness:1}),std(0x6fb440,{roughness:1})];
  for(var i=0;i<22;i++){var r=30+rnd()*50;var m=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),mats[i%3]);m.scale.set(r*1.6,r*0.32,r);m.position.set(-150+i*24+rnd()*20,-r*0.08,-150-rnd()*130);m.receiveShadow=false;scene.add(m);}}
function buildClouds(){var mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,emissive:0xffffff,emissiveIntensity:0.25});var rnd=mulberry(11);R3.clouds=[];
  for(var i=0;i<14;i++){var g=new THREE.Group();var n=4+Math.floor(rnd()*4);for(var k=0;k<n;k++){var s=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),mat);var r=6+rnd()*7;s.scale.set(r,r*0.75,r);s.position.set(k*7-n*3.5,rnd()*3,rnd()*4);g.add(s);}
    g.position.set(-200+i*45+rnd()*30,70+rnd()*45,-300-rnd()*150);scene.add(g);R3.clouds.push(g);}}
function ornamentTex(fg,bg,w,h,border){return canvasTex(w||512,h||64,function(c,W2,H2){KZ.band(c,0,0,W2,H2,fg,bg,border);});}
function buildYurts(){
  var band=ornamentTex('#fec50c','#c0262d',512,64,'#fec50c');band.wrapS=THREE.RepeatWrapping;band.repeat.set(3,1);
  var felt=std(0xf6efe0,{roughness:1}),roofM=std(0xfbf6ec,{roughness:1}),bandM=std(0xffffff,{map:band,roughness:0.9}),wood=std(0x8a5a2b),door=std(0xd0402e);
  var doorTex=canvasTex(128,192,function(c,w,h){c.fillStyle='#c62f2f';c.fillRect(0,0,w,h);c.strokeStyle='#fec50c';c.lineWidth=8;c.strokeRect(8,8,w-16,h-16);KZ.motif(c,w/2,h*0.35,46,'#fec50c',0.13);KZ.motif(c,w/2,h*0.68,46,'#fec50c',0.13);});
  var doorM=std(0xffffff,{map:doorTex});
  function yurt(x,z,s,ry){var g=new THREE.Group();
    var wall=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.25,1.7,28),felt);wall.position.y=0.85;wall.castShadow=true;wall.receiveShadow=true;g.add(wall);
    var b=new THREE.Mesh(new THREE.CylinderGeometry(2.23,2.26,0.42,28,1,true),bandM);b.position.y=1.15;g.add(b);
    var roof=new THREE.Mesh(new THREE.SphereGeometry(2.3,28,10,0,Math.PI*2,0,Math.PI*0.42),roofM);roof.scale.y=0.62;roof.position.y=1.62;roof.castShadow=true;g.add(roof);
    var rb=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.95,0.3,28,1,true),bandM);rb.position.y=2.35;g.add(rb);
    var sh=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.09,8,20),wood);sh.rotation.x=Math.PI/2;sh.position.y=2.9;g.add(sh);
    var d=new THREE.Mesh(new THREE.PlaneGeometry(0.9,1.35),doorM);d.position.set(0,0.68,2.26);g.add(d);
    g.position.set(x,0,z);g.scale.setScalar(s);g.rotation.y=ry;scene.add(g);return g;}
  var rnd=mulberry(5);
  for(var i=0;i<9;i++){yurt(-30+i*21+rnd()*8,-34-rnd()*14,1.5+rnd()*0.5,(rnd()-0.5)*0.8);}
  for(var k=0;k<6;k++){yurt(-60+k*45+rnd()*10,-80-rnd()*30,2.2,(rnd()-0.5));}
}
function flagTexture(){return canvasTex(1024,512,function(c,w,h){KZ.flag(c,w,h);});}
function makeFlag(x,z,s){var g=new THREE.Group();
  var pole=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.08,5.6,10),std(0xdddddd,{metalness:0.6,roughness:0.35}));pole.position.y=2.8;pole.castShadow=true;g.add(pole);
  var top=new THREE.Mesh(new THREE.SphereGeometry(0.13,12,8),std(0xfec50c,{metalness:0.7,roughness:0.3}));top.position.y=5.65;g.add(top);
  var geo=new THREE.PlaneGeometry(2.4,1.2,24,12);geo.translate(1.2,0,0);
  var f=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:R3.flagTex,side:THREE.DoubleSide,roughness:0.8}));f.position.set(0.06,4.85,0);f.castShadow=true;g.add(f);
  g.position.set(x,0,z);g.scale.setScalar(s);scene.add(g);flags.push({mesh:f,base:geo.attributes.position.array.slice(),ph:Math.random()*6});return g;}
function buildEagle(){
  var brown=std(0x5b3a1e,{roughness:0.9}),gold=std(0xc8913a,{roughness:0.8}),beak=std(0xf2b51c);
  eagle=new THREE.Group();
  var body=new THREE.Mesh(new THREE.SphereGeometry(0.5,14,10),brown);body.scale.set(1.6,0.6,0.7);eagle.add(body);
  var head=new THREE.Mesh(new THREE.SphereGeometry(0.28,12,10),gold);head.position.set(0.85,0.12,0);eagle.add(head);
  var bk=new THREE.Mesh(new THREE.ConeGeometry(0.09,0.3,8),beak);bk.rotation.z=-Math.PI/2;bk.position.set(1.15,0.06,0);eagle.add(bk);
  var tail=new THREE.Mesh(new THREE.ConeGeometry(0.35,0.8,4),brown);tail.rotation.z=Math.PI/2;tail.scale.z=0.25;tail.position.set(-0.95,0,0);eagle.add(tail);
  function wing(side){var p=new THREE.Group();var w=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.06,2.4),brown);w.position.z=side*1.2;p.add(w);
    var tip=new THREE.Mesh(new THREE.BoxGeometry(0.6,0.05,1.0),brown);tip.position.set(-0.15,0,side*2.7);p.add(tip);p.userData.side=side;eagle.add(p);return p;}
  eagle.userData.w1=wing(1);eagle.userData.w2=wing(-1);eagle.traverse(function(o){if(o.isMesh)o.castShadow=true;});
  eagle.scale.setScalar(1.2);scene.add(eagle);
}
/* трасса строится под число команд */
function buildTrack(n){
  if(R3.trackGroup){scene.remove(R3.trackGroup);}
  flags.length=0;
  var g=new THREE.Group();R3.trackGroup=g;scene.add(g);
  W=n*LANE+2;var len=L+90;
  var dirtTex=canvasTex(512,128,function(c,w,h){c.fillStyle='#d8a866';c.fillRect(0,0,w,h);for(var i=0;i<900;i++){c.fillStyle='rgba('+(140+Math.random()*60|0)+','+(95+Math.random()*40|0)+',50,'+(0.15+Math.random()*0.2)+')';c.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*4,1+Math.random()*2);}});
  dirtTex.wrapS=dirtTex.wrapT=THREE.RepeatWrapping;dirtTex.repeat.set(len/16,W/8);
  var track=new THREE.Mesh(new THREE.PlaneGeometry(len,W),std(0xffffff,{map:dirtTex,roughness:1}));track.rotation.x=-Math.PI/2;track.position.set(L/2+15,0.02,0);track.receiveShadow=true;g.add(track);
  // разметка дорожек
  var lineM=new THREE.MeshBasicMaterial({color:0xfff6dc,transparent:true,opacity:0.55});
  for(var k=1;k<n;k++){var ln=new THREE.Mesh(new THREE.PlaneGeometry(len,0.08),lineM);ln.rotation.x=-Math.PI/2;ln.position.set(L/2+15,0.03,-W/2+1+k*LANE);g.add(ln);}
  // старт и финиш
  var st=new THREE.Mesh(new THREE.PlaneGeometry(0.5,W),new THREE.MeshBasicMaterial({color:0xffffff}));st.rotation.x=-Math.PI/2;st.position.set(0,0.04,0);g.add(st);
  var chk=canvasTex(64,256,function(c,w,h){for(var y=0;y<16;y++)for(var x=0;x<4;x++){c.fillStyle=(x+y)%2?'#111':'#fff';c.fillRect(x*16,y*16,16,16);}});
  var fl=new THREE.Mesh(new THREE.PlaneGeometry(1.2,W),new THREE.MeshStandardMaterial({map:chk}));fl.rotation.x=-Math.PI/2;fl.position.set(L,0.04,0);g.add(fl);
  // ограждения
  var railM=std(0xffffff,{roughness:0.5}),postM=std(0xffffff,{roughness:0.5});
  [-1,1].forEach(function(s){var rz=s*(W/2+0.4);
    var rail=new THREE.Mesh(new THREE.BoxGeometry(len,0.12,0.12),railM);rail.position.set(L/2+15,1.0,rz);rail.castShadow=true;g.add(rail);
    var rail2=new THREE.Mesh(new THREE.BoxGeometry(len,0.08,0.08),std(s<0?0x00afca:0xfec50c));rail2.position.set(L/2+15,0.55,rz);g.add(rail2);
    var cnt=Math.floor(len/4);var posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06,0.06,1.05,6),postM,cnt);var m4=new THREE.Matrix4();
    for(var i=0;i<cnt;i++){m4.makeTranslation(-30+i*4,0.52,rz);posts.setMatrixAt(i,m4);}posts.castShadow=true;g.add(posts);});
  // зрители на дальней стороне
  var rnd=mulberry(21);var N=R3.quality==='low'?70:150;
  var bodyG=new THREE.CapsuleGeometry(0.3,0.6,4,8),headG=new THREE.SphereGeometry(0.24,10,8);
  var bodies=new THREE.InstancedMesh(bodyG,std(0xffffff),N),heads=new THREE.InstancedMesh(headG,std(0xf0c39a),N),hats=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2,0.25,0.18,10),std(0xffffff),N);
  var pal=[0x00afca,0xfec50c,0xe63946,0x2a9d3f,0x1d7fe0,0xffffff,0x8e44ad,0xf08c00,0xc0262d];crowdBase=[];var m=new THREE.Matrix4(),col=new THREE.Color();
  for(var i2=0;i2<N;i2++){var x=-20+rnd()*(L+50),z=-(W/2+2.2+rnd()*3.5);crowdBase.push([x,z,rnd()*6,0.9+rnd()*0.25]);
    bodies.setColorAt(i2,col.set(pal[Math.floor(rnd()*pal.length)]));hats.setColorAt(i2,col.set(rnd()<0.5?0xffffff:pal[Math.floor(rnd()*pal.length)]));}
  bodies.castShadow=true;g.add(bodies);g.add(heads);g.add(hats);crowd={bodies:bodies,heads:heads,hats:hats,m:m};updateCrowd(0);
  // флаги РК вдоль трассы
  if(!R3.flagTex)R3.flagTex=flagTexture();
  for(var fx=-10;fx<L+30;fx+=18){var fg=makeFlag(fx,-(W/2+1.2),0.85);g.add(fg);}
  var big=makeFlag(L+6,-(W/2+5),2.0);g.add(big);
  var big2=makeFlag(-6,-(W/2+5),1.6);g.add(big2);
  buildArch(g);
}
function updateCrowd(t){if(!crowd)return;var m=crowd.m;for(var i=0;i<crowdBase.length;i++){var b=crowdBase[i];var j=Math.max(0,Math.sin(t*6+b[2]))*0.25*(mode==='race'||mode==='finish'?1:0.3);var s=b[3];
  m.makeScale(s,s,s);m.setPosition(b[0],0.6*s+j,b[1]);crowd.bodies.setMatrixAt(i,m);m.setPosition(b[0],1.35*s+j,b[1]);crowd.heads.setMatrixAt(i,m);m.setPosition(b[0],1.6*s+j,b[1]);crowd.hats.setMatrixAt(i,m);}
  crowd.bodies.instanceMatrix.needsUpdate=true;crowd.heads.instanceMatrix.needsUpdate=true;crowd.hats.instanceMatrix.needsUpdate=true;}
function buildArch(g){
  var h=6.2,z=W/2+1.2;
  var pillTex=ornamentTex('#fec50c','#00afca',256,64,'#ffffff');pillTex.wrapS=pillTex.wrapT=THREE.RepeatWrapping;pillTex.repeat.set(1,4);pillTex.rotation=Math.PI/2;
  var pillM=std(0xffffff,{map:pillTex,roughness:0.6}),goldM=std(0xfec50c,{metalness:0.55,roughness:0.35});
  [-1,1].forEach(function(s){var p=new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.55,h,16),pillM);p.position.set(L,h/2,s*z);p.castShadow=true;g.add(p);
    var cap=new THREE.Mesh(new THREE.SphereGeometry(0.6,16,10),goldM);cap.position.set(L,h+0.35,s*z);g.add(cap);
    var tip=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.9,10),goldM);tip.position.set(L,h+1.2,s*z);g.add(tip);});
  var banTex=canvasTex(1024,160,function(c,w,hh){c.fillStyle='#00afca';c.fillRect(0,0,w,hh);KZ.band(c,0,0,w,30,'#fec50c',null,null);KZ.band(c,0,hh-30,w,30,'#fec50c',null,null);
    c.fillStyle='#fff';c.font='900 78px Arial';c.textAlign='center';c.textBaseline='middle';c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=6;c.fillText('МӘРЕ · ФИНИШ',w/2,hh/2+4);});
  var ban=new THREE.Mesh(new THREE.BoxGeometry(0.35,1.3,2*z),[std(0x00afca),std(0x00afca),std(0x0095ad),std(0x0095ad),std(0xffffff,{map:banTex}),std(0xffffff,{map:banTex})]);
  ban.rotation.y=Math.PI/2;ban.position.set(L,h-0.4,0);ban.rotation.y=0;
  // баннер повернём лицом к камере (камера смотрит с +Z и сбоку): ставим плоскость вдоль трассы? Арка поперёк трассы — лицевая сторона смотрит в -X/+X
  ban.castShadow=true;g.add(ban);R3.banner=ban;
  ban.geometry=new THREE.BoxGeometry(0.35,1.3,2*z);ban.material=[std(0xffffff,{map:banTex}),std(0xffffff,{map:banTex}),std(0x0095ad),std(0x0095ad),std(0x00afca),std(0x00afca)];
  // лента
  var rg=new THREE.PlaneGeometry(2*z,0.22,30,1);rg.rotateY(Math.PI/2);
  ribbon=new THREE.Mesh(rg,new THREE.MeshStandardMaterial({color:0xfec50c,side:THREE.DoubleSide,metalness:0.3,roughness:0.5}));ribbon.position.set(L,1.5,0);g.add(ribbon);
  ribbon.userData.base=rg.attributes.position.array.slice();
}
/* ---------------- конь и всадник ---------------- */
function korpesheTex(color){return canvasTex(256,256,function(c,w,h){c.fillStyle=color;c.fillRect(0,0,w,h);c.strokeStyle='#fec50c';c.lineWidth=14;c.strokeRect(10,10,w-20,h-20);c.lineWidth=4;c.strokeRect(30,30,w-60,h-60);
  KZ.motif(c,w/2,h/2-10,90,'#fec50c',0.12);c.save();c.translate(w/2,h/2+10);c.scale(1,-1);KZ.motif(c,0,0,90,'#fec50c',0.12);c.restore();});}
function shapanTex(color){return canvasTex(256,256,function(c,w,h){c.fillStyle=color;c.fillRect(0,0,w,h);
  c.fillStyle='#fec50c';c.fillRect(0,h-46,w,46);KZ.band(c,0,h-44,w,40,'#7a1414',null,null);
  c.fillStyle='#fec50c';c.fillRect(w*0.46,0,w*0.08,h);for(var y=20;y<h-50;y+=36)KZ.motif(c,w*0.5,y,22,'#7a1414',0.16);});}
function makeRider(color){
  var g=new THREE.Group();var tc=new THREE.Color(color);
  var shapan=std(0xffffff,{map:shapanTex(color),roughness:0.7}),skin=std(0xf2c094,{roughness:0.6}),dark=std(0x2b2018),boots=std(0x3b2314,{roughness:0.5}),
      fur=std(0x8a5a35,{roughness:1}),hatTop=std(shade(color,0.75),{roughness:0.6}),white=std(0xffffff,{roughness:1}),gold=std(0xfec50c,{metalness:0.5,roughness:0.35});
  var torso=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.3,0.62,16),shapan);torso.position.y=0.38;torso.rotation.y=-Math.PI/2;g.add(torso);
  var belt=new THREE.Mesh(new THREE.TorusGeometry(0.255,0.035,8,20),gold);belt.rotation.x=Math.PI/2;belt.position.y=0.2;g.add(belt);
  var head=new THREE.Mesh(new THREE.SphereGeometry(0.19,18,14),skin);head.position.set(0.04,0.86,0);g.add(head);
  [-1,1].forEach(function(s){var e=new THREE.Mesh(new THREE.SphereGeometry(0.03,8,6),dark);e.position.set(0.2,0.9,s*0.07);g.add(e);});
  var cheek=new THREE.Mesh(new THREE.SphereGeometry(0.05,8,6),std(0xf08a7a));cheek.position.set(0.17,0.83,0.12);g.add(cheek);
  // бөрік: меховой околыш + бархатный верх + үкі
  var rim=new THREE.Mesh(new THREE.TorusGeometry(0.18,0.07,10,22),fur);rim.rotation.x=Math.PI/2;rim.position.set(0.02,1.0,0);g.add(rim);
  var top=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.17,0.2,18),hatTop);top.position.set(0.02,1.1,0);g.add(top);
  var bead=new THREE.Mesh(new THREE.SphereGeometry(0.04,8,6),gold);bead.position.set(0.02,1.21,0);g.add(bead);
  var uki=new THREE.Group();uki.position.set(0.02,1.22,0);for(var i=0;i<5;i++){var f=new THREE.Mesh(new THREE.ConeGeometry(0.035,0.28,6),white);var a=(i-2)*0.32;f.position.set(Math.sin(a)*0.06-0.04,0.12,Math.cos(a)*0.0+ (i-2)*0.03);f.rotation.set((i-2)*0.25,0,0.35);uki.add(f);}g.add(uki);g.userData.uki=uki;
  // руки
  [-1,1].forEach(function(s){var arm=new THREE.Mesh(new THREE.CapsuleGeometry(0.065,0.36,4,8),shapan);arm.position.set(0.2,0.48,s*0.2);arm.rotation.set(s*0.15,0,-1.05);g.add(arm);
    var hand=new THREE.Mesh(new THREE.SphereGeometry(0.06,8,6),skin);hand.position.set(0.4,0.36,s*0.16);g.add(hand);
    var leg=new THREE.Mesh(new THREE.CapsuleGeometry(0.08,0.4,4,8),dark);leg.position.set(0.08,-0.02,s*0.3);leg.rotation.set(s*0.35,0,0.9);g.add(leg);
    var boot=new THREE.Mesh(new THREE.CapsuleGeometry(0.075,0.22,4,8),boots);boot.position.set(0.18,-0.3,s*0.4);boot.rotation.set(s*0.2,0,0.2);g.add(boot);});
  g.rotation.z=-0.42; // посадка жокея: наклон вперёд
  g.traverse(function(o){if(o.isMesh)o.castShadow=true;});
  return g;
}
var COATS=[0xffffff,0xb98a5e,0xffffff,0x8c6a52,0xe8d9c6,0xa0704a];
function makeHorse(team,lane,n){
  var root=new THREE.Group();var pivot=new THREE.Group();root.add(pivot);
  var mesh=horseProto.clone();mesh.material=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,color:COATS[team.i%COATS.length],roughness:0.7});
  mesh.castShadow=true;mesh.receiveShadow=false;
  var s=2.0/horseH;mesh.scale.setScalar(s);
  // модель Horse.glb смотрит вдоль +Z; поворачиваем к финишу (+X)
  mesh.rotation.y=Math.PI/2;
  var info=R3.horseInfo;var cz=(info.min[2]+info.max[2])/2;
  var holder=new THREE.Group();holder.add(mesh);mesh.position.set(-cz*s,-info.min[1]*s,0);
  holder.position.x=0.95;pivot.position.x=-0.95;pivot.add(holder);
  var mixer=new THREE.AnimationMixer(mesh);var act=mixer.clipAction(horseClip);act.play();act.time=Math.random()*horseClip.duration;mixer.timeScale=0.35;
  // көрпеше (попона)
  var kor=new THREE.Mesh(new THREE.CylinderGeometry(0.37,0.37,0.8,20,1,true,-Math.PI*0.05,Math.PI*1.1),std(0xffffff,{map:korpesheTex(team.color),side:THREE.DoubleSide,roughness:0.8}));
  kor.rotation.z=Math.PI/2;kor.position.set(-0.22,1.04,0);kor.castShadow=true;holder.add(kor);
  var rider=makeRider(team.color);rider.position.set(-0.12,1.5,0);rider.scale.setScalar(0.78);holder.add(rider);
  var z=-((n-1)/2-lane)*LANE;root.position.set(0,0,z);
  // номер на табличке над конём
  var tag=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(256,96,function(c,w,h){c.fillStyle=team.color;roundRect(c,4,4,w-8,h-8,36);c.fill();c.lineWidth=6;c.strokeStyle='#fec50c';c.stroke();c.fillStyle='#fff';c.font='900 46px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(trimName(team.name),w/2,h/2+2);}),depthTest:false,transparent:true}));
  tag.scale.set(1.9,0.71,1);tag.position.set(0.9,3.6,0);tag.renderOrder=10;root.add(tag);
  scene.add(root);
  return {tag:tag,team:team,root:root,pivot:pivot,holder:holder,rider:rider,mixer:mixer,x:0,target:0,vel:0,ph:Math.random()*6,boostT:0,rear:0,z:z};
}
function trimName(s){return s.length>12?s.slice(0,11)+'…':s;}
function roundRect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}

/* ---------------- API для game.js ---------------- */
R3.mount=function(container){
  if(!R3.ok)return false;host=container;
  if(renderer.domElement.parentNode!==container)container.appendChild(renderer.domElement);
  resize();if(!running){running=true;clock.getDelta();requestAnimationFrame(loop);}return true;
};
R3.setTeams=function(teams){
  if(!R3.ok)return;var key=teams.map(function(t){return t.i+':'+t.name+':'+t.color;}).join('|');if(key===teamsKey)return;teamsKey=key;
  horses.forEach(function(h){scene.remove(h.root);});horses=[];buildTrack(teams.length);
  teams.forEach(function(t,k){horses.push(makeHorse(t,k,teams.length));});
  if(podiumGroup){scene.remove(podiumGroup);podiumGroup=null;}
};
R3.setProgress=function(map){horses.forEach(function(h){var f=map[h.team.i];if(f!=null)h.target=Math.min(1,Math.max(0,f))*L;});};
R3.boost=function(i){horses.forEach(function(h){if(h.team.i===i)h.boostT=1.2;});};
R3.intro=function(){mode='intro';modeT=0;horses.forEach(function(h){h.x=0;h.target=0;h.rear=0;h.root.rotation.y=0;});camPos.set(-40,34,70);camLook.set(30,0,0);};
R3.race=function(){if(mode!=='intro')mode='race';};
R3.finish=function(winnerI){mode='finish';modeT=0;R3.winner=winnerI;};
R3.podium=function(container,ranking){
  mode='podium';modeT=0;R3.mount(container);
  if(podiumGroup)scene.remove(podiumGroup);podiumGroup=new THREE.Group();scene.add(podiumGroup);
  var px=L+30;var spots=[[0,2.0,0xfec50c],[-3.3,1.4,0xc9d3dc],[3.3,0.9,0xd08a4a]];
  ranking.slice(0,3).forEach(function(r,k){var sp=spots[k];
    var tex=canvasTex(256,256,function(c,w,h){c.fillStyle='#'+new THREE.Color(sp[2]).getHexString();c.fillRect(0,0,w,h);KZ.band(c,0,0,w,40,'#00afca',null,null);c.fillStyle='#16324a';c.font='900 130px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(k+1),w/2,h/2+18);});
    var blk=new THREE.Mesh(new THREE.BoxGeometry(3,sp[1],3),[std(sp[2],{metalness:0.4,roughness:0.4}),std(sp[2],{metalness:0.4,roughness:0.4}),std(sp[2],{metalness:0.4,roughness:0.35}),std(sp[2]),std(0xffffff,{map:tex}),std(sp[2])]);
    blk.position.set(px+sp[0],sp[1]/2,0);blk.castShadow=true;blk.receiveShadow=true;podiumGroup.add(blk);
    var h=horses.filter(function(x){return x.team.i===r.i;})[0];if(!h)return;
    h.root.position.set(px+sp[0]-0.2,sp[1],0);h.root.rotation.y=k===0?-0.5:(k===1?-0.9:-0.2);h.podium=true;h.x=h.root.position.x;h.rear=k===0?1:0;});
  horses.forEach(function(h){if(!ranking.slice(0,3).some(function(r){return r.i===h.team.i;}))h.root.visible=false;});
  makeConfetti(px);
};
R3.stop=function(){running=false;if(renderer&&renderer.domElement.parentNode)renderer.domElement.parentNode.removeChild(renderer.domElement);};
R3.reset=function(){teamsKey='';horses.forEach(function(h){scene.remove(h.root);});horses=[];if(podiumGroup){scene.remove(podiumGroup);podiumGroup=null;}if(confetti){scene.remove(confetti.mesh);confetti=null;}mode='idle';};
R3.setQuality=function(q){R3.quality=q;var low=q!=='high';renderer.shadowMap.enabled=!low;sun.castShadow=!low;renderer.setPixelRatio(q==='low'?1:(q==='lowest'?0.6:Math.min(window.devicePixelRatio||1,1.5)));
  scene.traverse(function(o){if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){m.needsUpdate=true;});}});resize();};
R3._dbg=function(){return {scene:scene,camera:camera,THREE:THREE,horses:horses};};
R3.snapshotState=function(){return {mode:mode,quality:R3.quality,horses:horses.map(function(h){return {i:h.team.i,x:+h.x.toFixed(2),t:+h.target.toFixed(2)};}),fps:R3.fps};};

function makeConfetti(px){
  if(confetti){scene.remove(confetti.mesh);}var N=R3.quality==='high'?320:160;
  var mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16,0.26),new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:0.5,metalness:0.2}),N);
  var col=new THREE.Color(),data=[];for(var i=0;i<N;i++){mesh.setColorAt(i,col.set(i%2?0x00afca:0xfec50c));data.push({x:px+(Math.random()-0.5)*14,y:4+Math.random()*12,z:(Math.random()-0.5)*8,vy:1+Math.random()*1.5,rx:Math.random()*6,ry:Math.random()*6,sp:2+Math.random()*4});}
  scene.add(mesh);confetti={mesh:mesh,data:data,px:px,m:new THREE.Matrix4(),q:new THREE.Quaternion(),e:new THREE.Euler(),s:new THREE.Vector3(1,1,1),p:new THREE.Vector3()};
}
function resize(){if(!host)return;var w=host.clientWidth||800,h=host.clientHeight||450;renderer.setSize(w,h,false);renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';camera.aspect=w/h;camera.updateProjectionMatrix();}
window.addEventListener('resize',function(){if(running)resize();});

function spawnDust(h,amount){for(var k=0;k<amount;k++){var i=dustI;dustI=(dustI+1)%DUSTN;
  dustPos[i*3]=h.x-0.6+Math.random()*0.6;dustPos[i*3+1]=0.15+Math.random()*0.2;dustPos[i*3+2]=h.z+(Math.random()-0.5)*0.9;
  dustVel[i*3]=-1.5-Math.random()*1.5;dustVel[i*3+1]=0.6+Math.random()*0.8;dustVel[i*3+2]=(Math.random()-0.5)*0.8;dustAge[i]=0;}}
function smooth(t){return t<0?0:t>1?1:t*t*(3-2*t);}

function loop(){
  if(!running)return;requestAnimationFrame(loop);
  var rawDt=clock.getDelta(),dt=Math.min(0.05,rawDt),dtm=Math.min(0.25,rawDt),t=clock.elapsedTime;modeT+=dtm;
  // FPS-контроль и облегчённый режим
  fpsT+=dt;fpsN++;if(fpsT>=3){R3.fps=Math.round(fpsN/fpsT);if((mode==='race'||mode==='intro')&&params.get('q')!=='high'){if(R3.fps<26&&R3.quality==='high')R3.setQuality('low');else if(R3.fps<16&&R3.quality==='low'&&++fpsChecks>1)R3.setQuality('lowest');}fpsT=0;fpsN=0;}
  var lead=0,sum=0,minx=1e9;
  horses.forEach(function(h){
    if(!h.podium){
      var gap=h.target-h.x;var want=Math.max(0,gap)*0.9+(mode==='race'&&gap>0.05?2.5:0);if(mode==='finish')want=Math.max(want,h.team.i===R3.winner&&modeT<3.2?6:0);
      h.vel+=(Math.min(16,want)-h.vel)*Math.min(1,dtm*2.5);if(gap<0&&mode!=='finish')h.vel=0;
      h.x+=h.vel*dtm;if(mode!=='finish'&&h.x>h.target+0.01&&h.target<=L)h.x=Math.max(h.target,h.x-dtm*2);
      h.root.position.x=h.x;
      var spd=h.vel;h.mixer.timeScale=mode==='podium'?0.25:Math.max(0.3,Math.min(2.0,0.45+spd*0.22));
      if(spd>0.6&&R3.quality!=='lowest'&&Math.random()<Math.min(1,spd*dt*6))spawnDust(h,R3.quality==='high'?2:1);
    }else{h.mixer.timeScale=h.rear?0.35:0.0001;}
    h.mixer.update(dtm);
    var bob=Math.sin(t*(4+h.vel*0.8)+h.ph)*0.04*Math.min(1,h.vel*0.3+0.3);h.rider.position.y=1.5+bob;h.rider.userData.uki.rotation.z=Math.sin(t*9+h.ph)*0.25;
    // вставание на дыбы (победитель)
    var rearTarget=0;if(h.rear||(mode==='finish'&&h.team.i===R3.winner&&modeT>2.2))rearTarget=(Math.sin(t*1.6)*0.5+0.5)*0.55;
    h.pivot.rotation.z+=(rearTarget-h.pivot.rotation.z)*Math.min(1,dt*3);
    if(h.boostT>0)h.boostT-=dt;h.tag.visible=(mode==='race'||mode==='intro'||mode==='idle');
    lead=Math.max(lead,h.x);minx=Math.min(minx,h.x);sum+=h.x;
  });
  var avg=horses.length?sum/horses.length:0;var spread=horses.length?Math.max(0,lead-minx):0;var focus=horses.length?(lead+minx)/2+1.5:0;var back=Math.min(12,spread*0.3);
  // пыль
  for(var i=0;i<DUSTN;i++){if(dustAge[i]>3){dustCol[i*4+3]=0;continue;}dustAge[i]+=dt;var a=dustAge[i];dustPos[i*3]+=dustVel[i*3]*dt;dustPos[i*3+1]+=dustVel[i*3+1]*dt;dustPos[i*3+2]+=dustVel[i*3+2]*dt;dustVel[i*3+1]*=0.97;
    dustCol[i*4]=0.86;dustCol[i*4+1]=0.72;dustCol[i*4+2]=0.52;dustCol[i*4+3]=Math.max(0,0.55*(1-a/1.6));}
  dust.geometry.attributes.position.needsUpdate=true;dust.geometry.attributes.color.needsUpdate=true;
  // флаги
  flags.forEach(function(f){var p=f.mesh.geometry.attributes.position,b=f.base;for(var k=0;k<p.count;k++){var x=b[k*3];var w=x/2.4;p.array[k*3+2]=Math.sin(x*2.6-t*5+f.ph)*0.18*w+Math.sin(b[k*3+1]*3+t*3)*0.05*w;}p.needsUpdate=true;f.mesh.geometry.computeVertexNormals();});
  if(ribbon){var rp=ribbon.geometry.attributes.position,rb=ribbon.userData.base;for(var k2=0;k2<rp.count;k2++){rp.array[k2*3]=rb[k2*3]+Math.sin(rb[k2*3+2]*1.3+t*4)*0.08;}rp.needsUpdate=true;}
  if(R3.quality!=='lowest')updateCrowd(t);
  // беркут кружит над табуном
  var er=16;eagle.position.set(focus+6+Math.cos(t*0.35)*er,16+Math.sin(t*0.7)*1.5,-6+Math.sin(t*0.35)*er*0.6);eagle.rotation.y=-t*0.35-Math.PI/2+Math.PI;eagle.rotation.z=0.25;
  var fl=Math.sin(t*5)*0.45;eagle.userData.w1.rotation.x=-fl;eagle.userData.w2.rotation.x=fl;
  R3.clouds.forEach(function(c,k){c.position.x+=dt*(0.6+k%3*0.2);if(c.position.x>420)c.position.x=-220;});
  // камера
  var dP=new THREE.Vector3(),dL=new THREE.Vector3();
  var zc=W/2;
  if(mode==='intro'){var k3=smooth(modeT/4);dP.set(-40+k3*(focus-6.5+40),34-k3*(34-3.6),70-k3*(70-(zc+9.5)));dL.set(30-k3*(30-(focus+1.5)),1.1*k3,-k3);camPos.copy(dP);camLook.copy(dL);if(modeT>4)mode='race';}
  else if(mode==='race'||mode==='idle'){dP.set(focus-6.5-back*0.2+Math.sin(t*0.2)*1.2,3.6+back*0.3+Math.sin(t*0.13)*0.4,zc+9.5+back);dL.set(focus+1.5,1.1,-1);camPos.lerp(dP,Math.min(1,dtm*1.6));camLook.lerp(dL,Math.min(1,dtm*2));}
  else if(mode==='finish'){var wh=horses.filter(function(h){return h.team.i===R3.winner;})[0];var wx=wh?wh.x:L,wz=wh?wh.z:0;var ang=0.9-modeT*0.32;
    dP.set(wx+Math.sin(ang)*8,2.4+Math.min(1.6,modeT*0.35),wz+Math.cos(ang)*8);dL.set(wx,1.5,wz);camPos.lerp(dP,Math.min(1,dtm*2.2));camLook.lerp(dL,Math.min(1,dtm*3.5));}
  else if(mode==='podium'){var px=L+30;dP.set(px+Math.sin(t*0.25)*1.2,4.0,11.5);dL.set(px,2.2,0);if(modeT<0.1){camPos.copy(dP);camLook.copy(dL);}camPos.lerp(dP,Math.min(1,dtm*2));camLook.lerp(dL,Math.min(1,dtm*2));}
  if(R3.debugCam){camPos.fromArray(R3.debugCam.pos);camLook.fromArray(R3.debugCam.look);}
  camera.position.copy(camPos);camera.lookAt(camLook);
  // тень следует за фокусом
  var fx=mode==='podium'?L+30:(mode==='finish'?Math.min(L+10,focus):focus+4);sun.position.set(fx-30,60,40);sun.target.position.set(fx,0,0);
  // конфетти
  if(confetti){var c=confetti;for(var j=0;j<c.data.length;j++){var d=c.data[j];d.y-=d.vy*dt;d.rx+=dt*d.sp;d.ry+=dt*d.sp*0.7;if(d.y<0){d.y=10+Math.random()*4;}
    c.p.set(d.x+Math.sin(t+j)*0.3,d.y,d.z);c.e.set(d.rx,d.ry,0);c.q.setFromEuler(c.e);c.m.compose(c.p,c.q,c.s);c.mesh.setMatrixAt(j,c.m);}c.mesh.instanceMatrix.needsUpdate=true;}
  renderer.render(scene,camera);
}
/* аватар коня с всадником для телефонов и лобби (рендер в PNG) */
R3.renderAvatar=function(team,size){
  var r2=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r2.setSize(size,size*0.8);r2.outputColorSpace=THREE.SRGBColorSpace;r2.toneMapping=THREE.ACESFilmicToneMapping;
  var sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x887766,1.6));var dl=new THREE.DirectionalLight(0xfff1dd,2.4);dl.position.set(3,6,8);sc.add(dl);
  var h=makeHorse(team,0,1);scene.remove(h.root);sc.add(h.root);h.root.position.set(0,0,0);h.root.children.forEach(function(o){if(o.isSprite)o.visible=false;});h.mixer.setTime(0.35);h.mixer.timeScale=1;h.mixer.update(0);
  var cam=new THREE.PerspectiveCamera(30,1/0.8,0.1,100);cam.position.set(2.0,2.2,5.6);cam.lookAt(0.05,1.25,0);r2.render(sc,cam);var url=r2.domElement.toDataURL('image/png');r2.dispose();return url;
};

if(!webglOK()||params.get('q')==='2d'){R3.failed=true;setTimeout(function(){window.dispatchEvent(new Event('race3d'));},0);}
else init();
