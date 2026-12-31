/* Freedome Planner: 3D view (three.js). Built from the same plan data as the 2D view.
   Items can be picked, moved, turned (ring) and walkways pulled (corner balls + end arrows) right here.
   Mouse: left = pick / move item, or orbit on empty ground · middle = orbit · right = pan · wheel = zoom */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const DEG=Math.PI/180;
/* ---------- shared mesh helpers (used by the viewer and the menu icons) ---------- */
const mats=new Map();
const mat=(col,o={})=>{const k=col+JSON.stringify(o);if(!mats.has(k))mats.set(k,new THREE.MeshStandardMaterial({color:new THREE.Color(col),roughness:.85,metalness:0,...o}));return mats.get(k);};
const isShared=m=>{for(const v of mats.values())if(v===m)return true;return false;};
function textTex(txt,o={}){
 const f=o.px||64,pad=f*.45,c=document.createElement('canvas'),g=c.getContext('2d');g.font=`800 ${f}px Inter,Segoe UI,Arial,sans-serif`;
 const w=Math.ceil(g.measureText(txt).width+pad*2),h=Math.ceil(f*1.45);c.width=Math.max(8,w);c.height=h;
 if(o.bg){g.fillStyle=o.bg;const r=h*.3;g.beginPath();g.roundRect?g.roundRect(0,0,c.width,h,r):g.rect(0,0,c.width,h);g.fill();}
 g.font=`800 ${f}px Inter,Segoe UI,Arial,sans-serif`;g.fillStyle=o.fg||'#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,c.width/2,h/2+f*.04);
 const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;return{tx,ar:c.width/c.height};}
function sprite(par,txt,x,y,z,hgt,fg,bg){const{tx,ar}=textTex(txt,{fg,bg:bg||'rgba(7,4,15,.82)'});const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthTest:false,transparent:true}));s.scale.set(hgt*ar,hgt,1);s.position.set(x,y,z);s.renderOrder=10;s.userData.lbl=1;par.add(s);return s;}
/* ---------- cut-out people (flat pictures that turn to face the camera, like architects' scale figures) ---------- */
const PPL_N=8,CW=128,CH=320;const faceMe=[];
function pplAtlas(){if(mats.has('__ppl'))return mats.get('__ppl');
 const c=document.createElement('canvas');c.width=CW*PPL_N;c.height=CH;const g=c.getContext('2d');
 const F=[ // original flat figures: skin, hair, top, bottom, style
  {sk:'#c68a5e',hr:'#1d1712',tp:'#3b82f6',bt:'#2d3346',st:'man'},
  {sk:'#e0ac80',hr:'#ffffff',tp:'#ec4899',bt:'#ec4899',st:'kurung',tu:'#7c3aed'},
  {sk:'#a86f48',hr:'#111',tp:'#f8fafc',bt:'#1f2937',st:'man'},
  {sk:'#d9a07a',hr:'#3b2416',tp:'#22c55e',bt:'#3a5a8c',st:'kid'},
  {sk:'#c68a5e',hr:'#111',tp:'#f59e0b',bt:'#334155',st:'cap',cp:'#dc2626'},
  {sk:'#e8bb94',hr:'#5a3a22',tp:'#14b8a6',bt:'#0f172a',st:'woman',tu:'#0f766e'},
  {sk:'#9a6240',hr:'#222',tp:'#6366f1',bt:'#3f3f46',st:'bag'},
  {sk:'#deae86',hr:'#fff',tp:'#f43f5e',bt:'#f1e4d0',st:'kurung',tu:'#fde68a'}];
 const OL='#22202a';g.lineJoin='round';g.lineCap='round';
 const P=(pts,fill)=>{g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))g.lineTo(p[0],p[1]);g.closePath();g.fillStyle=fill;g.fill();g.lineWidth=3;g.strokeStyle=OL;g.stroke();};
 const O=(x,y,rx,ry,fill)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();g.lineWidth=3;g.strokeStyle=OL;g.stroke();};
 F.forEach((p,i)=>{g.save();g.translate(i*CW+CW/2,0);const k=p.st==='kid'?.66:1;g.translate(0,CH-4);g.scale(k,k);g.translate(0,-(CH-8)); // feet at bottom
  const T=24,hy=34; // head centre
  if(p.st==='kurung'||p.st==='woman'){ // long dress or blouse
   if(p.st==='kurung')P([[-20,60],[20,60],[34,300],[-34,300]],p.bt);
   else{P([[-15,170],[-2,170],[-4,302],[-16,302]],p.bt);P([[2,170],[15,170],[16,302],[4,302]],p.bt);}
   P([[-22,58],[22,58],[27,p.st==='kurung'?185:180],[-27,p.st==='kurung'?185:180]],p.tp);
   P([[-22,62],[-32,150],[-24,152],[-16,80]],p.tp);P([[22,62],[32,150],[24,152],[16,80]],p.tp);
   O(-28,156,6,7,p.sk);O(28,156,6,7,p.sk);
   O(0,hy,T*.82,T*.95,p.sk);g.beginPath();g.moveTo(-26,40);g.quadraticCurveTo(-30,0,0,4);g.quadraticCurveTo(30,0,26,40);g.lineTo(30,72);g.quadraticCurveTo(0,86,-30,72);g.closePath();g.fillStyle=p.tu;g.fill();g.lineWidth=3;g.strokeStyle=OL;g.stroke();
   O(0,hy+4,T*.62,T*.7,p.sk);
  }else{
   P([[-16,165],[-1,165],[-4,300],[-17,300]],p.bt);P([[1,165],[16,165],[17,300],[4,300]],p.bt);
   O(-12,303,11,5,'#1c1c22');O(12,303,11,5,'#1c1c22');
   P([[-24,58],[24,58],[22,172],[-22,172]],p.tp);
   P([[-24,62],[-32,150],[-23,152],[-17,84]],p.tp);P([[24,62],[32,150],[23,152],[17,84]],p.tp);
   O(-28,156,6,7,p.sk);O(28,156,6,7,p.sk);
   if(p.st==='bag')P([[-30,64],[-20,64],[-18,140],[-32,140]],'#78350f');
   P([[-6,46],[6,46],[7,60],[-7,60]],p.sk);
   O(0,hy,T*.8,T*.95,p.sk);
   g.beginPath();g.ellipse(0,hy-10,T*.84,T*.6,0,Math.PI,Math.PI*2);g.fillStyle=p.hr;g.fill();g.lineWidth=3;g.strokeStyle=OL;g.stroke();
   if(p.st==='cap'){P([[-20,hy-12],[20,hy-12],[17,hy-26],[-17,hy-26]],p.cp);P([[16,hy-14],[32,hy-12],[16,hy-10]],p.cp);}
  }
  g.restore();});
 const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;
 const m=new THREE.MeshStandardMaterial({map:tx,alphaTest:.5,side:THREE.DoubleSide,roughness:.9}),dm=new THREE.MeshDepthMaterial({map:tx,alphaTest:.5,depthPacking:THREE.RGBADepthPacking});
 mats.set('__ppl',m);mats.set('__ppld',dm);return m;}
function pplGeo(i,H){const w=H*CW/CH,g=new THREE.PlaneGeometry(w,H);g.translate(0,H/2,0);const uv=g.attributes.uv;for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))/PPL_N);return g;}
const box=(w,h,d,m,x=0,y=0,z=0,shadow=true)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(Math.max(w,.01),Math.max(h,.01),Math.max(d,.01)),m);b.position.set(x,y+h/2,z);b.castShadow=shadow;b.receiveShadow=true;return b;};
const cyl=(r,h,m,x=0,y=0,z=0,seg=12)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,seg),m);c.position.set(x,y+h/2,z);c.castShadow=true;return c;};
function tri(pts,m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));g.computeVertexNormals();const me=new THREE.Mesh(g,m);me.castShadow=true;me.receiveShadow=true;return me;}
function posts(g,hw,hd,H,step,m){const xs=[],zs=[];const nx=Math.max(1,Math.round(hw*2/step)),nz=Math.max(1,Math.round(hd*2/step));for(let i=0;i<=nx;i++)xs.push(-hw+i*hw*2/nx);for(let i=0;i<=nz;i++)zs.push(-hd+i*hd*2/nz);
 const seen=new Set();const P=(x,z)=>{const k=x.toFixed(2)+','+z.toFixed(2);if(seen.has(k))return;seen.add(k);g.add(cyl(.05,H,m,x,0,z,8));};
 for(const x of xs){P(x,-hd);P(x,hd);}for(const z of zs){P(-hw,z);P(hw,z);}}
function gable(hw,hd,H,R,m){const a=[-hw,H,-hd],b=[hw,H,-hd],c=[hw,H,hd],d=[-hw,H,hd],r1=[-hw,R,0],r2=[hw,R,0];return tri([a,r1,r2,a,r2,b, d,c,r2,d,r2,r1, a,d,r1, b,r2,c],m);}
function pyramid(hw,hd,H,R,m){const a=[-hw,H,-hd],b=[hw,H,-hd],c=[hw,H,hd],d=[-hw,H,hd],p=[0,R,0];return tri([a,p,b,b,p,c,c,p,d,d,p,a],m);}
function flat(w,d,col,op,y=.03){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({color:new THREE.Color(col),transparent:true,opacity:op,depthWrite:false,roughness:1}));m.rotation.x=-Math.PI/2;m.position.y=y;m.receiveShadow=true;return m;}
function edge(w,d,col,y=.04){const hw=w/2,hd=d/2,g=new THREE.BufferGeometry().setFromPoints([[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd],[-hw,-hd]].map(p=>new THREE.Vector3(p[0],y,p[1])));return new THREE.Line(g,new THREE.LineBasicMaterial({color:new THREE.Color(col)}));}
const shade=(c,f)=>{const x=new THREE.Color(c);x.multiplyScalar(f);return'#'+x.getHexString();};
/* raised walkway platform along a list of points (group-local metres) */
function walkInto(g,P,ww,H,c){
 const top=mat(c),side=mat(shade(c,.62)),hh=Math.max(.05,H);
 for(let i=0;i<P.length-1;i++){const p=P[i],q=P[i+1],dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz);if(L<.01)continue;
  const s=new THREE.Group();s.position.set((p[0]+q[0])/2,0,(p[1]+q[1])/2);s.rotation.y=-Math.atan2(dz,dx);
  s.add(box(L+ww,hh-.05,ww,side,0,0,0),box(L+ww,.05,ww,top,0,hh-.05,0));
  const n=Math.floor((L+ww)/.6),lm=new THREE.LineBasicMaterial({color:shade(c,.8)});
  for(let j=1;j<n;j++){const x=-(L+ww)/2+j*.6;s.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,hh+.002,-ww/2),new THREE.Vector3(x,hh+.002,ww/2)]),lm));}
  g.add(s);}}
/* marks on a service canopy: green first-aid cross (medic) or yellow RELA text, on the roof and on the 4 skirts */
function symTex(sym){if(sym==='rela')return textTex('RELA',{fg:'#facc15',px:96});const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
 g.fillStyle='#16a34a';g.beginPath();g.roundRect?g.roundRect(8,8,240,240,46):g.rect(8,8,240,240);g.fill();g.fillStyle='#fff';g.fillRect(96,40,64,176);g.fillRect(40,96,176,64);
 const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;return{tx,ar:1};}
function symMarks(g,sym,w,d,H){const S=Math.min(w,d),hw=w/2,hd=d/2,{tx,ar}=symTex(sym),m=new THREE.MeshBasicMaterial({map:tx,transparent:true,side:THREE.DoubleSide});
 const rw=sym==='rela'?S*.72:S*.55,top=new THREE.Mesh(new THREE.PlaneGeometry(rw,rw/ar),m);top.rotation.x=-Math.PI/2;top.position.y=H+.1;g.add(top);
 const sh=.2,sw=sh*ar;for(const[x,z,r]of[[0,hd+.015,0],[0,-hd-.015,Math.PI],[hw+.015,0,Math.PI/2],[-hw-.015,0,-Math.PI/2]]){const p=new THREE.Mesh(new THREE.PlaneGeometry(sw,sh),m);p.position.set(x,H-.125,z);p.rotation.y=r;g.add(p);}}
/* one plan item -> a three.js group at its place (labels are sprites inside the group) */
function itemMesh(it,opt={}){
 const CAT=window.CATALOG,d=CAT[it.t]||CAT.cbox,k=it.k||d.kind,c=it.col||d.col,H=it.h??d.h,hw=it.w/2,hd=it.d/2;
 const name=opt.noLabels?'':(it.n||(d.n&&(d.n[window.fpLang?window.fpLang():'bm']||d.n.bm))||'');
 const g=new THREE.Group();g.position.set(it.x,0,it.y);g.rotation.y=-(it.rot||0)*DEG;g.userData.id=it.id;g.userData.p=it.p||null;g.userData.host=!!d.host;
 const L=(txt,y,h,fg,bg)=>{if(txt)sprite(g,txt,0,y,0,h,fg,bg);};
 switch(k){
  case 'marquee':{const pm=mat('#d9d9e2',{metalness:.4,roughness:.5}),mo=window.mqOpt?window.mqOpt(it):{plat:0,sw:0,bay:5},pl=mo.plat||0;posts(g,hw,hd,H,mo.bay,pm);
   if(pl>0){g.add(box(it.w,pl-.03,it.d,mat('#7a6650'),0,0,0),box(it.w,.03,it.d,mat('#c8a97e'),0,pl-.03,0));}
   if(mo.sw){const wm=new THREE.MeshStandardMaterial({color:'#f6f6fa',transparent:true,opacity:opt.icon?.95:.88,side:THREE.DoubleSide,roughness:.9}),dm=new THREE.MeshBasicMaterial({color:'#ff9a3d',transparent:true,opacity:.12,side:THREE.DoubleSide,depthWrite:false}),om=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:opt.icon?0:.035,side:THREE.DoubleSide,depthWrite:false});
    for(const q of window.mqPanels(it)){const L=Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]),cx=(q.a[0]+q.b[0])/2,cz=(q.a[1]+q.b[1])/2,ang=-Math.atan2(q.b[1]-q.a[1],q.b[0]-q.a[0]),wh=H-.35-pl;
     const m=new THREE.Mesh(new THREE.BoxGeometry(L-.06,wh,q.door||q.open?.01:.03),q.open?om:q.door?dm:wm);m.position.set(cx,pl+wh/2,cz);m.rotation.y=ang;m.castShadow=!q.door&&!q.open;m.receiveShadow=true;m.userData.panel=q.k;g.add(m);
     if(q.door){const fm2=mat('#ff9a3d');for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.06,wh,.06),fm2);p.position.set(cx+Math.cos(-ang)*s*(L/2-.25),pl+wh/2,cz+Math.sin(-ang)*s*(L/2-.25));g.add(p);}}}}
   const span=Math.min(it.w,it.d),R=H+span*.22,rm=new THREE.MeshStandardMaterial({color:new THREE.Color(c),side:THREE.DoubleSide,transparent:true,opacity:opt.icon?.85:.62,roughness:.9,depthWrite:false});
   const roof=it.w>=it.d?gable(hw,hd,H,R,rm):gable(hd,hw,H,R,rm);if(it.w<it.d)roof.rotation.y=Math.PI/2;roof.castShadow=true;roof.userData.roof=1;g.add(roof);
   const val=new THREE.MeshStandardMaterial({color:new THREE.Color(c),side:THREE.DoubleSide,roughness:.9});
   g.add(box(it.w,.35,.02,val,0,H-.35,-hd,false),box(it.w,.35,.02,val,0,H-.35,hd,false),box(.02,.35,it.d,val,-hw,H-.35,0,false),box(.02,.35,it.d,val,hw,H-.35,0,false));
   L(name,R+1.2,Math.max(1,Math.min(2.4,span*.12)));break;}
  case 'arabian':case 'pagoda':{const pm=mat('#d9d9e2',{metalness:.4,roughness:.5});posts(g,hw,hd,H,k==='pagoda'?99:4,pm);
   const span=Math.min(it.w,it.d),R=H+span*(k==='pagoda'?.62:.38),rm=new THREE.MeshStandardMaterial({color:new THREE.Color(c),side:THREE.DoubleSide,transparent:true,opacity:.9,roughness:.9});
   {const rf=pyramid(hw,hd,H,R,rm);rf.userData.roof=1;g.add(rf);}const val=mat(c,{side:THREE.DoubleSide});g.add(box(it.w,.3,.02,val,0,H-.3,-hd,false),box(it.w,.3,.02,val,0,H-.3,hd,false),box(.02,.3,it.d,val,-hw,H-.3,0,false),box(.02,.3,it.d,val,hw,H-.3,0,false));
   if(it.n)L(name,R+.8,.9);break;}
  case 'canopy':{const pm=mat('#bbbbc6',{metalness:.4,roughness:.5});posts(g,hw,hd,H,99,pm);{const rf=box(it.w,.08,it.d,mat(c),0,H,0);rf.userData.roof=1;g.add(rf);}const sk=mat(c,{side:THREE.DoubleSide});g.add(box(it.w,.25,.02,sk,0,H-.25,-hd,false),box(it.w,.25,.02,sk,0,H-.25,hd,false),box(.02,.25,it.d,sk,-hw,H-.25,0,false),box(.02,.25,it.d,sk,hw,H-.25,0,false));if(d.sym)symMarks(g,d.sym,it.w,it.d,H);if(it.n)L(name,H+.9,.8);break;}
  case 'shell':{const wm=mat('#f4f3f8'),t=.05;g.add(flat(it.w,it.d,c,opt.icon?.8:.35,.02));
   const wl=it.wl??d.wl??'lbr';if(wl.includes('b'))g.add(box(it.w,H,t,wm,0,0,-hd+t/2));if(wl.includes('l'))g.add(box(t,H,it.d,wm,-hw+t/2,0,0));if(wl.includes('r'))g.add(box(t,H,it.d,wm,hw-t/2,0,0));
   if(wl.length<3){const pm=mat('#d9d9e2',{metalness:.4,roughness:.5});for(const[x,z]of[[-hw,hd],[hw,hd]])g.add(cyl(.03,H,pm,x,0,z,8));if(!wl.includes('l'))g.add(cyl(.03,H,pm,-hw,0,-hd,8));if(!wl.includes('r'))g.add(cyl(.03,H,pm,hw,0,-hd,8));}
   const{tx}=textTex(name||' ',{fg:'#ffffff',bg:c,px:56});const fh=.32,fw=it.w;const fas=new THREE.Mesh(new THREE.PlaneGeometry(fw,fh),new THREE.MeshStandardMaterial({map:tx,roughness:.8}));
   fas.position.set(0,H-fh/2,hd+.01);g.add(fas);g.add(box(fw,fh,.03,mat(c),0,H-fh,hd-.015,false));break;}
  case 'table':g.add(box(it.w,.04,it.d,mat(c),0,.72,0),box(.05,.72,.05,mat('#777'),-hw+.08,0,-hd+.08),box(.05,.72,.05,mat('#777'),hw-.08,0,-hd+.08),box(.05,.72,.05,mat('#777'),-hw+.08,0,hd-.08),box(.05,.72,.05,mat('#777'),hw-.08,0,hd-.08));break;
  case 'round':g.add(cyl(hw,.04,mat(c),0,.72,0,28),cyl(.06,.72,mat('#777'),0,0,0,8));break;
  case 'zone':{const P=window.polyL?window.polyL(it):[];if(P.length<3)break;const sh=new THREE.Shape(P.map(p=>new THREE.Vector2(p[0],-p[1]))),ge=new THREE.ShapeGeometry(sh);ge.rotateX(-Math.PI/2);
   const me=new THREE.Mesh(ge,new THREE.MeshStandardMaterial({color:new THREE.Color(c),transparent:true,opacity:opt.icon?.6:.25,depthWrite:false,roughness:1}));me.position.y=.035;g.add(me);
   g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([...P,P[0]].map(p=>new THREE.Vector3(p[0],.045,p[1]))),new THREE.LineBasicMaterial({color:new THREE.Color(c)})));
   if(!opt.noLabels){let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1];}const txt=(it.n?it.n+' · ':'')+(window.fmtA?window.fmtA(Math.abs(a)/2):Math.round(Math.abs(a)/2)+' m²');L(txt,1,Math.max(.6,Math.min(1.6,Math.min(it.w,it.d)*.12)),c);}break;}
  case 'arrow':{const hl=Math.min(it.w*.45,it.d*1.25),t2=it.d*.19,x1=hw-hl,sh=new THREE.Shape([[-hw,-t2],[x1,-t2],[x1,-hd],[hw,0],[x1,hd],[x1,t2],[-hw,t2]].map(p=>new THREE.Vector2(p[0],-p[1])));
   const ge=new THREE.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:false});ge.rotateX(-Math.PI/2);const me=new THREE.Mesh(ge,mat(c));me.position.y=.02;me.receiveShadow=true;g.add(me);if(it.n)L(name,.9,.7);break;}
  case 'cabin':{const bm=mat(c),dk=mat('#3a3348'),gl=mat('#9fc6e8',{metalness:.2,roughness:.2});g.add(box(it.w,.25,it.d,mat('#555'),0,0,0),box(it.w,H-.35,it.d,bm,0,.25,0),box(it.w+.1,.1,it.d+.1,mat(shade(c,.75)),0,H-.1,0));
   const dw=Math.min(.9,it.w*.25);g.add(box(dw,2,.04,dk,0,.25,hd+.02,false));for(const x of[-hw*.55,hw*.55])if(it.w>4)g.add(box(Math.min(1.6,it.w*.18),.9,.04,gl,x,1.25,hd+.02,false));if(it.n)L(name,H+.9,.8);break;}
  case 'sofa':{const m=mat(c);g.add(box(it.w,.42,it.d,m),box(it.w,.45,.2,m,0,.4,-hd+.1),box(.15,.25,it.d,m,-hw+.075,.42,0),box(.15,.25,it.d,m,hw-.075,.42,0));break;}
  case 'counter':g.add(box(it.w,H,it.d,mat(c)),box(it.w+.06,.04,it.d+.06,mat('#f4f3f8'),0,H,0));break;
  case 'chairs':{const n=Math.max(1,Math.floor(it.w/.5)),cw=it.w/n,m=mat(c);for(let i=0;i<n;i++){const x=-hw+cw*(i+.5);g.add(box(cw*.8,.06,it.d*.8,m,x,.42,0),box(cw*.8,.45,.05,m,x,.45,-hd+.05));}break;}
  case 'stage':g.add(box(it.w,H,it.d,mat('#2a1a40')),box(it.w,.03,it.d,mat(c),0,H,0));L(name,H+2,1.4);break;
  case 'screen':g.add(box(.2,1,.2,mat('#333'),-hw+.3,0,0),box(.2,1,.2,mat('#333'),hw-.3,0,0),box(it.w,Math.max(.5,H-1),it.d,mat('#0b0b14',{emissive:new THREE.Color(c),emissiveIntensity:.35}),0,1,0));break;
  case 'vehicle':{const vt=d.vt||'bus',body=mat(c),dark=mat('#1d2430'),cl=.35,bh=H-cl;
   g.add(box(it.w,bh,it.d,body,0,cl,0),box(it.w*.92,bh*.42,.04,dark,0,cl+bh*(vt==='dd'?.08:.42),-hd-.01));
   const strip=(y,h,z0,len)=>g.add(box(it.w+.02,h,len,dark,0,y,z0));
   if(vt==='bus')strip(cl+bh*.5,bh*.32,.3,it.d-1.6);
   else if(vt==='dd'){strip(cl+bh*.22,bh*.2,.3,it.d-1.6);strip(cl+bh*.66,bh*.2,0,it.d-.6);g.add(box(it.w*.92,bh*.2,.04,dark,0,cl+bh*.66,-hd-.01));}
   else strip(cl+bh*.5,bh*.3,-hd+.8,1.2);
   const wz=it.d>8?[-hd+1.6,hd-2.6,hd-1.4]:[-hd+1.1,hd-1.1];for(const z of wz)for(const x of[-hw+.1,hw-.1]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.3,16),mat('#111'));w.rotation.z=Math.PI/2;w.position.set(x,.5,z);w.castShadow=true;g.add(w);}
   if(vt==='clinic'){const rm=mat('#e11d2e'),cy=cl+bh*.58;for(const sx of[-1,1]){g.add(box(.03,.42,1.3,rm,sx*(hw+.015),cy-.21,.6),box(.03,1.3,.42,rm,sx*(hw+.015),cy-.65,.6));}
    g.add(box(it.w+.02,.25,it.d,mat('#e11d2e'),0,cl+bh*.18,0));g.add(box(.04,bh*.75,.9,mat('#cfd6e0'),hw+.01,cl,-hd*.35));g.add(box(.6,.2,.9,mat('#888'),hw+.3,0,-hd*.35));}
   if(vt==='kitchen'){const hz=Math.max(1,it.d-2.4);g.add(box(.04,bh*.38,hz,dark,hw+.01,cl+bh*.38,0),box(.5,.05,hz,mat('#cfd6e0'),hw+.25,cl+bh*.36,0));
    const aw=new THREE.Mesh(new THREE.PlaneGeometry(1.6,hz),mat('#fff3c4',{side:THREE.DoubleSide}));aw.rotation.x=-Math.PI/2;aw.position.x=.8;const ag=new THREE.Group();ag.add(aw);ag.position.set(hw,cl+bh*.82,0);ag.rotation.z=-.25;g.add(ag);}
   if(vt==='bus'||vt==='dd')g.add(box(.04,bh*.7,.9,mat('#2d3a4a'),hw+.01,cl,-hd+1.2));
   L(name,H+1.2,.8);break;}
  case 'truck':{const cab=Math.min(1.4,it.d/3);g.add(box(it.w,H,it.d-cab,mat(c),0,.3,cab/2),box(it.w,H*.75,cab,mat('#2d2d38'),0,.3,-hd+cab/2),cyl(.35,.3,mat('#111'),-hw+.2,0,hd-.8),cyl(.35,.3,mat('#111'),hw-.2,0,hd-.8));L(name,H+1.4,.7);break;}
  case 'mark':case 'path':g.add(flat(it.w,it.d,c,k==='path'?.6:(opt.icon?.7:.4)),edge(it.w,it.d,c));if(k==='mark')L(name,.8,Math.max(.6,Math.min(1.6,Math.min(it.w,it.d)*.18)),'#fff');break;
  case 'park':{g.add(flat(it.w,it.d,'#59606f',.75),edge(it.w,it.d,'#ffffff'));const n=Math.floor(it.w/2.5),m=new THREE.LineBasicMaterial({color:'#ffffff'});for(let i=1;i<n;i++){const x=-hw+i*it.w/n;for(const z0 of[-hd,0]){const gg=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,.05,z0),new THREE.Vector3(x,.05,z0+Math.min(5,it.d/2))]);g.add(new THREE.Line(gg,m));}}L(name,1,1.4);break;}
  case 'pole':g.add(cyl(.08,H,mat('#555'),0,0,0,8));{const l=new THREE.Mesh(new THREE.SphereGeometry(.3,12,8),mat(c,{emissive:new THREE.Color(c),emissiveIntensity:.8}));l.position.y=H;g.add(l);}break;
  case 'gate':{const m=mat(c);g.add(box(.5,H,Math.max(.4,it.d),m,-hw+.25,0,0),box(.5,H,Math.max(.4,it.d),m,hw-.25,0,0),box(it.w,.7,Math.max(.4,it.d),m,0,H,0));
   const{tx,ar}=textTex(name||' ',{fg:'#0d0820',bg:'#ffffff',px:56});const p=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(it.w*.9,.5*ar),.5),new THREE.MeshBasicMaterial({map:tx}));p.position.set(0,H+.35,Math.max(.4,it.d)/2+.02);g.add(p);const p2=p.clone();p2.rotation.y=Math.PI;p2.position.z*=-1;g.add(p2);break;}
  case 'fence':g.add(box(it.w,H,Math.max(.05,it.d),mat(c,{transparent:true,opacity:.85})));break;
  case 'label':{const txt=name||(opt.icon?'Aa':' ');const{tx,ar}=textTex(txt,{fg:c==='#ffffff'&&opt.icon?'#ffd166':c,px:96});const w=Math.min(it.w,it.d*ar*.9),p=new THREE.Mesh(new THREE.PlaneGeometry(w,w/ar),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));p.rotation.x=-Math.PI/2;p.position.y=.06;g.add(p);break;}
  case 'pin':{const m=mat(c,{emissive:new THREE.Color(c),emissiveIntensity:.4});const cn=new THREE.Mesh(new THREE.ConeGeometry(.35,1.2,16),m);cn.rotation.x=Math.PI;cn.position.y=.6;g.add(cn);const s=new THREE.Mesh(new THREE.SphereGeometry(.45,16,12),m);s.position.y=1.5;g.add(s);L(name,2.4,.6);break;}
  case 'people':{const sp=window.pplSpots?window.pplSpots(it):[[0,0,0]],pm=pplAtlas(),dm=mats.get('__ppld'),G=[];
   sp.forEach(([x,z,r],i)=>{const f=(Math.floor((r+.5)*997)+i*3)%PPL_N;const hh=H*(1+r*.08);if(!G[f])G[f]=pplGeo(f,H);
    const m=new THREE.Mesh(G[f],pm);m.scale.setScalar(hh/H);m.position.set(x,0,z);m.castShadow=true;m.customDepthMaterial=dm;m.userData.face=1;if(!opt.icon)faceMe.push(m);else m.rotation.y=Math.atan2(1,1.25);g.add(m);});
   if(it.n)L(name,H+.8,.7);break;}
  case 'tree':{const r=Math.min(hw,hd),Ht=Math.max(H,2),th=Math.max(.8,Ht-r*1.7),tm=mat('#6b4a2b');g.add(cyl(Math.max(.1,r*.08),th+r*.3,tm,0,0,0,7));
   const cg=new THREE.IcosahedronGeometry(1,1),cm=new THREE.Mesh(cg,mat(c,{flatShading:true,roughness:.95}));cm.scale.set(r,Math.max(r*.75,(Ht-th)/2),r);cm.position.y=Ht-cm.scale.y;cm.castShadow=true;cm.receiveShadow=true;g.add(cm);
   if(r>2.5){const c2=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),mat(shade(c,1.18),{flatShading:true,roughness:.95}));c2.scale.set(r*.6,cm.scale.y*.6,r*.6);c2.position.set(r*.25,Ht-cm.scale.y*.55,-r*.2);c2.castShadow=true;g.add(c2);}break;}
  case 'bldg':{const P=window.polyL?window.polyL(it):[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]];if(P.length<3){g.add(box(it.w,Math.max(H,.5),it.d,mat(c)));break;}
   const sh=new THREE.Shape(P.map(p=>new THREE.Vector2(p[0],-p[1]))),ge=new THREE.ExtrudeGeometry(sh,{depth:Math.max(H,.5),bevelEnabled:false});ge.rotateX(-Math.PI/2);
   const me=new THREE.Mesh(ge,[mat(shade(c,.72)),mat(c)]);me.castShadow=true;me.receiveShadow=true;g.add(me);if(it.n)L(name,Math.max(H,.5)+1.2,1);break;}
  case 'lot':{const P=window.polyL?window.polyL(it):[];if(P.length<3)break;const sh=new THREE.Shape(P.map(p=>new THREE.Vector2(p[0],-p[1]))),ge=new THREE.ShapeGeometry(sh);ge.rotateX(-Math.PI/2);
   const me=new THREE.Mesh(ge,new THREE.MeshStandardMaterial({color:new THREE.Color('#59606f'),transparent:true,opacity:.72,depthWrite:false,roughness:1}));me.position.y=.025;me.receiveShadow=true;g.add(me);
   g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([...P,P[0]].map(p=>new THREE.Vector3(p[0],.035,p[1]))),new THREE.LineBasicMaterial({color:'#ffffff'})));break;}
  case 'road':{const P=window.polyL?window.polyL(it):[],ww=it.ww||6,rm=mat(c,{roughness:.95}),lm=mat('#f2f2f2');
   for(let i=0;i<P.length-1;i++){const p=P[i],q=P[i+1],dx=q[0]-p[0],dz=q[1]-p[1],Ls=Math.hypot(dx,dz);if(Ls<.01)continue;const sg=new THREE.Group();sg.position.set((p[0]+q[0])/2,0,(p[1]+q[1])/2);sg.rotation.y=-Math.atan2(dz,dx);
    sg.add(box(Ls,.02,ww,rm,0,.005,0,false));if(ww>=5)sg.add(box(Ls,.004,Math.max(.12,ww*.025),lm,0,.026,0,false));g.add(sg);}
   for(const p of P){const j=new THREE.Mesh(new THREE.CircleGeometry(ww/2,20),rm);j.rotation.x=-Math.PI/2;j.position.set(p[0],.0245,p[1]);j.receiveShadow=true;g.add(j);}break;}
  case 'walk':walkInto(g,it.pts||[[0,-hd],[0,hd]],it.ww||1.2,H,c);break;
  default:g.add(box(it.w,Math.max(H,.05),it.d,mat(c)));if(d.own)L(name,Math.max(H,.05)+.8,.7);
 }
 return g;}

/* ---------- menu icons: each catalog type drawn in 3D, returned as PNG data URLs ---------- */
export function makeIcons(types,size=160){
 const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(size,size,false);r.outputColorSpace=THREE.SRGBColorSpace;r.setClearColor(0x000000,0);
 const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight('#ffffff','#6b6390',1.5));const sun=new THREE.DirectionalLight('#fff6e8',2.2);sun.position.set(-4,9,6);sc.add(sun);
 const cam=new THREE.PerspectiveCamera(30,1,.05,2000),out={};
 for(const[t,it]of types){let g;if(it.items){g=new THREE.Group();for(const s of it.items)g.add(itemMesh({id:'i',...s},{icon:1,noLabels:1}));g.traverse(o=>{if(o.userData.roof)o.visible=false;});}else g=itemMesh({id:'icon',x:0,y:0,rot:0,...it,t},{icon:1,noLabels:1});g.rotation.y=(window.CATALOG[t].kind==='shell'?-18:-28)*DEG;sc.add(g);
  const bb=new THREE.Box3().setFromObject(g),c=bb.getCenter(new THREE.Vector3()),s=bb.getSize(new THREE.Vector3());
  const flatK=s.y<.2,dir=flatK?new THREE.Vector3(.35,1.5,.9):window.CATALOG[t].kind==='shell'?new THREE.Vector3(.35,.9,1.4):new THREE.Vector3(1,.72,1.25);dir.normalize();
  const rad=s.length()/2,dist=rad/Math.sin(cam.fov*DEG/2)*.92;cam.position.copy(c).addScaledVector(dir,dist);cam.lookAt(c);cam.near=dist/100;cam.far=dist*10;cam.updateProjectionMatrix();
  r.render(sc,cam);out[t]=r.domElement.toDataURL('image/png');sc.remove(g);}
 r.dispose();return out;}

/* ---------- the viewer ---------- */
export function createViewer(){
 const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 const el=renderer.domElement;el.style.cssText='display:block;width:100%;height:100%;touch-action:none';
 const scene=new THREE.Scene();scene.background=new THREE.Color('#c4d8ec');scene.fog=new THREE.Fog('#c4d8ec',400,1400);
 const cam=new THREE.PerspectiveCamera(45,1,.1,4000);
 const ctr=new OrbitControls(cam,el);ctr.enableDamping=true;ctr.dampingFactor=.12;ctr.maxPolarAngle=Math.PI*.495;ctr.screenSpacePanning=false;ctr.maxDistance=2200;ctr.minDistance=2;
 ctr.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.ROTATE,RIGHT:THREE.MOUSE.PAN};
 scene.add(new THREE.HemisphereLight('#ffffff','#5a6b45',1.15));
 const sun=new THREE.DirectionalLight('#fff6e8',2.1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;scene.add(sun,sun.target);
 const root=new THREE.Group(),pinG=new THREE.Group(),groundG=new THREE.Group(),selG=new THREE.Group(),dimG=new THREE.Group();scene.add(root,pinG,groundG,selG,dimG);
 let roofs=true,host=null,obs=null,running=false,labels=true,lastKey='',raf=0,api=null,outerM=null;
 const groups=new Map();

 function mount(h){if(host!==h){h.appendChild(el);host=h;if(obs)obs.disconnect();obs=new ResizeObserver(resize);obs.observe(h);}resize();if(!running){running=true;loop();}}
 function unmount(){running=false;cancelAnimationFrame(raf);el.remove();host=null;if(obs)obs.disconnect();}
 function resize(){if(!host)return;const w=host.clientWidth||300,h=host.clientHeight||200;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
 function loop(){if(!running)return;raf=requestAnimationFrame(loop);ctr.update();faceCam();renderer.render(scene,cam);}
 const _v=new THREE.Vector3();
 function faceCam(){let j=0;for(const m of faceMe){let o=m,ok=false;while(o){if(o===scene){ok=true;break;}o=o.parent;}if(!ok)continue;faceMe[j++]=m;
   m.getWorldPosition(_v);const a=Math.atan2(cam.position.x-_v.x,cam.position.z-_v.z);m.rotation.y=a-(m.parent?m.parent.rotation.y:0);}faceMe.length=j;}
 function disposeG(G){G.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!isShared(o.material)&&!keep.has(o.material)){if(o.material.map)o.material.map.dispose();o.material.dispose();}});G.clear();}
 function setRoofs(){root.traverse(o=>{if(o.userData.roof)o.visible=roofs;});setLabels();}
 function setLabels(){scene.traverse(o=>{if(o.userData.lbl)o.visible=labels&&(roofs||!(o.parent&&o.parent.userData.host));});}

 let fieldNow={w:100,d:60,cx:50,cz:30};
 function build(st,ex={}){
  disposeG(root);disposeG(pinG);groups.clear();
  const Ar=ex.area||{x0:0,y0:0,x1:st.field.w,y1:st.field.d},F={w:Math.max(Ar.x1-Ar.x0,10),d:Math.max(Ar.y1-Ar.y0,10)},cx=(Ar.x0+Ar.x1)/2,cz=(Ar.y0+Ar.y1)/2;
  const outer=new THREE.Mesh(new THREE.PlaneGeometry(F.w+600,F.d+600),new THREE.MeshStandardMaterial({color:'#7d9a62',roughness:1}));outer.rotation.x=-Math.PI/2;outer.position.set(cx,-.02,cz);outer.receiveShadow=true;outer.userData.ground=1;root.add(outer);outerM=outer;syncOuter();
  if(st.under&&st.under.src){const U=st.under,h=U.w/U.ar,tx=new THREE.TextureLoader().load(U.src);tx.colorSpace=THREE.SRGBColorSpace;
   const m=new THREE.Mesh(new THREE.PlaneGeometry(U.w,h),new THREE.MeshStandardMaterial({map:tx,transparent:true,opacity:Math.min(1,U.op+.2),roughness:1,depthWrite:false}));m.rotation.x=-Math.PI/2;m.rotation.z=-(U.rot||0)*DEG;m.position.set(U.x+U.w/2,-.01,U.y+h/2);m.receiveShadow=true;m.userData.ground=1;root.add(m);}
  const byId=new Map(st.items.map(i=>[i.id,i]));
  for(const it of st.items){const g=itemMesh(it);const h=it.p&&byId.get(it.p);if(h&&window.mqOpt&&(h.k||(window.CATALOG[h.t]||{}).kind)==='marquee'){const pl=window.mqOpt(h).plat||0;if(pl>0)g.position.y=pl;}root.add(g);groups.set(it.id,g);}
  for(const p of ex.pins||[]){const m=mat('#ff3da5',{emissive:new THREE.Color('#ff3da5'),emissiveIntensity:.5});const cn=new THREE.Mesh(new THREE.ConeGeometry(.3,1.4,16),m);cn.rotation.x=Math.PI;cn.position.set(p.x,.7,p.y);const sp=new THREE.Mesh(new THREE.SphereGeometry(.45,16,12),m);sp.position.set(p.x,1.75,p.y);pinG.add(cn,sp);sprite(pinG,'📷 '+p.t,p.x,2.7,p.y,.55,'#fff','rgba(255,61,165,.85)');}
  setLabels();setRoofs();
  const R=Math.max(F.w,F.d);sun.position.set(cx-R*.4,R*.9,cz+R*.6);sun.target.position.set(cx,0,cz);
  const sc=sun.shadow.camera;sc.left=-R*.8;sc.right=R*.8;sc.top=R*.8;sc.bottom=-R*.8;sc.near=1;sc.far=R*3;sc.updateProjectionMatrix();
  fieldNow={w:F.w,d:F.d,cx,cz};const key=ex.key||[F.w,F.d,cx,cz].map(Math.round).join('x');if(key!==lastKey){lastKey=key;preset('angle');}
  showSel();showDims();}
 /* ---------- size lines on the ground (same lines as 2D; drag a line to move it out of the way) ---------- */
 let dimHits=[];const dimMats=new Map();
 const dMat=c=>{if(!dimMats.has(c)){const m=new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true});dimMats.set(c,m);keep.add(m);}return dimMats.get(c);};
 const hitMat=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false});
 function showDims(){disposeG(dimG);dimHits=[];if(!api||!api.dims)return;
  for(const o of api.dims()){const pv=new THREE.Group();pv.position.set(o.cx,.06,o.cy);pv.rotation.y=-(o.rot||0)*DEG;dimG.add(pv);
   const hw=o.w/2,hd=o.d/2,big=Math.max(o.w,o.d),t=Math.min(.12,Math.max(.04,big*.004)),tk=Math.max(.25,t*4),m=dMat(o.col);
   const seg=(x1,z1,x2,z2,th,mm)=>{const L=Math.hypot(x2-x1,z2-z1);if(L<1e-3)return null;const b=new THREE.Mesh(new THREE.PlaneGeometry(L,th),mm);b.rotation.x=-Math.PI/2;
     const q=new THREE.Group();q.position.set((x1+x2)/2,0,(z1+z2)/2);q.rotation.y=-Math.atan2(z2-z1,x2-x1);q.add(b);b.renderOrder=24;pv.add(q);return b;};
   const lab=(txt,x,z,L)=>{const{tx,ar}=textTex(txt,{fg:o.col,bg:'rgba(7,4,15,.88)',px:64});const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthTest:false,transparent:true}));
     const h=Math.max(.35,Math.min(1.8,L*.07));s.scale.set(h*ar,h,1);s.position.set(x,h*.6,z);s.renderOrder=26;pv.add(s);};
   const hit=(x1,z1,x2,z2,which)=>{const b=seg(x1,z1,x2,z2,Math.max(.9,t*10),hitMat);if(b){b.userData.dim={ot:o.ot,oid:o.oid,which};dimHits.push(b);}};
   if(o.sa){const off=o.a??o.def,z=-hd-off,sg=off>=0?1:-1,ze=z-sg*tk;
    seg(-hw,-hd,-hw,ze,t*.6,m);seg(hw,-hd,hw,ze,t*.6,m);seg(-hw,z,hw,z,t,m);seg(-hw-tk,z+tk,-hw+tk,z-tk,t,m);seg(hw-tk,z+tk,hw+tk,z-tk,t,m);
    lab(o.ta,0,z,o.w);if(!api.ro())hit(-hw,z,hw,z,'a');}
   if(o.sb){const off=o.b??o.def,x=-hw-off,sg=off>=0?1:-1,xe=x-sg*tk;
    seg(-hw,-hd,xe,-hd,t*.6,m);seg(-hw,hd,xe,hd,t*.6,m);seg(x,-hd,x,hd,t,m);seg(x-tk,-hd+tk,x+tk,-hd-tk,t,m);seg(x-tk,hd+tk,x+tk,hd-tk,t,m);
    lab(o.tb,x,0,o.d);if(!api.ro())hit(x,-hd,x,hd,'b');}}}
 function preset(p){const F=fieldNow,cx=F.cx,cz=F.cz,R=Math.max(F.w,F.d)*1.05;
  if(p==='top'){ctr.target.set(cx,0,cz);cam.position.set(cx,R*1.45,cz+.01);}
  else if(p==='eye'){ctr.target.set(cx,1.7,cz);cam.position.set(cx-F.w*.1,1.7,cz+F.d/2+4);}
  else{ctr.target.set(cx,0,cz+F.d*.05);cam.position.set(cx-R*.28,R*.42,cz+R*.62);}
  cam.updateProjectionMatrix();ctr.update();}
 function setGround(canvas,reg,level=0){
  if(!canvas){disposeG(groundG);syncOuter();return;}
  for(const o of[...groundG.children])if(o.userData.level===level){disposeG(o);groundG.remove(o);}
  const tx=new THREE.CanvasTexture(canvas);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
  const w=reg.x1-reg.x0,h=reg.y1-reg.y0,m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:tx,roughness:1}));
  m.rotation.x=-Math.PI/2;m.position.set((reg.x0+reg.x1)/2,-level*.06,(reg.y0+reg.y1)/2);m.receiveShadow=level===0;m.userData.ground=1;m.userData.level=level;m.renderOrder=-level;
  if(level){m.material.polygonOffset=true;m.material.polygonOffsetFactor=level*2;m.material.polygonOffsetUnits=level*4;}groundG.add(m);syncOuter();}
 function syncOuter(){const has=groundG.children.length>0;if(outerM)outerM.visible=!has;scene.fog.far=has?3200:1400;}

 /* ---------- selection: outline boxes, turn ring, walkway handles ---------- */
 const CY='#22d3ee',hMat=new THREE.MeshBasicMaterial({color:'#ffffff',depthTest:false}),aMat=new THREE.MeshBasicMaterial({color:'#ff9a3d',depthTest:false}),ringMat=new THREE.MeshBasicMaterial({color:CY,transparent:true,opacity:.85,side:THREE.DoubleSide,depthTest:false});
 const keep=new Set([hMat,aMat,ringMat]);
 let ring=null,walkH=[];
 function showSel(){
  disposeG(selG);ring=null;walkH=[];if(!api)return;const ids=api.sel();if(!ids.length)return;
  const bb=new THREE.Box3();for(const id of ids){const g=groups.get(id);if(!g)continue;bb.union(new THREE.Box3().setFromObject(g));
   /* outline box turned with the item: measure it unturned, then put it in a pivot that turns like the item */
   const ry=g.rotation.y;g.rotation.y=0;g.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(g);g.rotation.y=ry;g.updateMatrixWorld(true);
   b.translate(new THREE.Vector3(-g.position.x,0,-g.position.z));const pv=new THREE.Group();pv.position.set(g.position.x,0,g.position.z);pv.rotation.y=ry;pv.userData.sid=id;
   const hb=new THREE.Box3Helper(b,new THREE.Color(CY));hb.material.depthTest=false;hb.renderOrder=20;pv.add(hb);selG.add(pv);}
  if(bb.isEmpty()||api.ro())return;
  const c=api.centre(),s=bb.getSize(new THREE.Vector3()),rad=Math.hypot(s.x,s.z)/2+1.2,th=Math.max(.12,rad*.035);
  ring=new THREE.Mesh(new THREE.RingGeometry(rad-th,rad+th,96),ringMat);ring.rotation.x=-Math.PI/2;ring.position.set(c[0],.06,c[1]);ring.renderOrder=21;ring.userData.h='ring';selG.add(ring);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(th*2.4,16,12),hMat);knob.position.set(c[0],.06,c[1]-rad);knob.renderOrder=22;knob.userData.h='ring';selG.add(knob);
  const W=ids.length===1&&api.walk(ids[0]);
  if(W){const y=(W.h||.3)+.25,r=Math.max(.22,(W.ww||1.2)*.22);
   W.P.forEach((p,i)=>{const s=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),hMat);s.position.set(p[0],y,p[1]);s.renderOrder=23;s.userData.h='wpt';s.userData.i=i;selG.add(s);walkH.push(s);});
   const arrow=(i,j)=>{const p=W.P[i],q=W.P[j],dx=p[0]-q[0],dz=p[1]-q[1],L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L,o=(W.ww||1.2)/2+1.1;
    const a=new THREE.Mesh(new THREE.ConeGeometry(r*1.5,r*3.6,16),aMat);a.position.set(p[0]+ux*o,y,p[1]+uz*o);a.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(ux,0,uz));a.renderOrder=23;a.userData.h='wext';a.userData.i=i;selG.add(a);walkH.push(a);};
   arrow(0,1);arrow(W.P.length-1,W.P.length-2);}}

 /* ---------- picking and dragging ---------- */
 const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
 function setRay(e){const r=el.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);}
 function ground(e){setRay(e);const v=new THREE.Vector3();return ray.ray.intersectPlane(plane,v)?[v.x,v.z]:null;}
 function itemOf(o){while(o&&!o.userData.id)o=o.parent;return o;}
 const handles=()=>selG.children.filter(o=>o.userData.h&&o.visible);
 let lastPanel=null;
 function pickItem(){const hits=ray.intersectObjects(root.children,true).filter(h=>!h.object.userData.lbl&&h.object.visible);let first=null;lastPanel=null;{const h0=hits.find(h=>!h.object.userData.ground);if(h0&&h0.object.userData.panel){const gg=itemOf(h0.object);if(gg)lastPanel={id:gg.userData.id,k:h0.object.userData.panel};}}
  for(const h of hits){if(h.object.userData.ground)break;const g=itemOf(h.object);if(!g)continue;if(!first){first=g;if(h.object.userData.panel)return g;}
   if(first.userData.host&&g!==first&&g.userData.p===first.userData.id)return g; // a booth under a tent roof wins
   if(!first.userData.host)return first;}
  return first;}
 let drag=null,down=null;
 el.addEventListener('pointerdown',e=>{
  down={x:e.clientX,y:e.clientY,b:e.button};if(e.button!==0||!api)return;
  const w=ground(e);if(!w)return;const hs=ray.intersectObjects(handles(),false),dh=hs.length?[]:ray.intersectObjects(dimHits,false);
  if(dh.length&&!api.ro()){const u=dh[0].object.userData.dim;drag={m:'dim',...u,pre:api.dimStart(),moved:false};}
  else if(hs.length&&!api.ro()){const h=hs[0].object;
   if(h.userData.h==='ring'){const c=api.centre();drag={m:'ring',c,a0:Math.atan2(w[1]-c[1],w[0]-c[0]),ids:api.dragSet(),a:0};}
   else{const id=api.sel()[0];drag={m:'walk',id,b:api.walkStart(id,h.userData.h==='wext'?'ext':'pt',h.userData.i)};}
  }else{const g=pickItem();if(!g)return;const wasSel=api.sel().includes(g.userData.id),pnl=wasSel&&lastPanel&&lastPanel.id===g.userData.id?lastPanel:null;api.pick(g.userData.id,e.shiftKey||e.ctrlKey||e.metaKey);if(api.ro()){e.stopImmediatePropagation();return;}
   drag={m:'move',w0:w,ids:api.dragSet(),moved:false,pnl};}
  drag.base=new Map((drag.ids||[]).map(id=>{const g=groups.get(id);return[id,g?[g.position.x,g.position.z,g.rotation.y]:null];}));
  e.stopImmediatePropagation();e.preventDefault();ctr.enabled=false;try{el.setPointerCapture(e.pointerId);}catch(er){}},{capture:true});
 el.addEventListener('pointermove',e=>{
  if(!drag){if(api&&!e.buttons){setRay(e);el.style.cursor=ray.intersectObjects(handles(),false).length?'grab':ray.intersectObjects(dimHits,false).length?'move':'';}return;}
  const w=ground(e);if(!w)return;
  if(drag.m==='dim'){if(!drag.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<3)return;drag.moved=true;api.dimMove(drag.ot,drag.oid,drag.which,w);showDims();return;}
  if(drag.m==='move'||drag.m==='ring')dimG.visible=false;
  if(drag.m==='move'){let dx=w[0]-drag.w0[0],dz=w[1]-drag.w0[1];if(!drag.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<4)return;drag.moved=true;[dx,dz]=api.snapD(dx,dz,e.altKey);drag.d=[dx,dz];
   for(const[id,b]of drag.base){const g=groups.get(id);if(g&&b)g.position.set(b[0]+dx,g.position.y,b[1]+dz);}selG.position.set(dx,0,dz);}
  else if(drag.m==='ring'){let a=(Math.atan2(w[1]-drag.c[1],w[0]-drag.c[0])-drag.a0)/DEG;a=e.shiftKey?Math.round(a/15)*15:Math.round(a);drag.a=a;const r=a*DEG,co=Math.cos(r),si=Math.sin(r),c=drag.c;
   for(const[id,b]of drag.base){const g=groups.get(id);if(!g||!b)continue;const dx=b[0]-c[0],dz=b[1]-c[1];g.position.set(c[0]+dx*co-dz*si,g.position.y,c[1]+dx*si+dz*co);g.rotation.y=b[2]-r;}
   for(const pv of selG.children){const g=pv.userData.sid&&groups.get(pv.userData.sid);if(g){pv.position.set(g.position.x,0,g.position.z);pv.rotation.y=g.rotation.y;}}}
  else if(drag.m==='walk'){const P=api.walkMove(drag.b,w,e.altKey);const g=groups.get(drag.id);if(g)g.visible=false;
   if(drag.tmp){disposeG(drag.tmp);scene.remove(drag.tmp);}const W=api.walk(drag.id);drag.tmp=new THREE.Group();walkInto(drag.tmp,P,W.ww||1.2,W.h||.3,W.col||'#c8a97e');scene.add(drag.tmp);
   walkH.forEach(h=>h.visible=false);}});
 function up(e){
  if(drag){const d=drag;drag=null;ctr.enabled=true;try{el.releasePointerCapture(e.pointerId);}catch(er){}selG.position.set(0,0,0);
   if(d.tmp){disposeG(d.tmp);scene.remove(d.tmp);}dimG.visible=true;
   if(d.m==='dim'){if(d.moved)api.dimEnd(d.pre);}
   else if(d.m==='move'&&d.moved&&d.d)api.moveEnd(d.d[0],d.d[1]);
   else if(d.m==='move'&&!d.moved&&d.pnl)api.toggleDoor(d.pnl.id,d.pnl.k);
   else if(d.m==='ring'&&d.a)api.rotEnd(d.a);
   else if(d.m==='walk')api.walkEnd(d.b);
   else showSel();
   down=null;return;}
  if(down&&down.b===0&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<4&&api)api.clickEmpty();down=null;}
 el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);

 return{
  build(st,ex){build(st,ex);},setGround,mount,unmount,preset,showSel,showDims,
  setApi(a){api=a;},
  toggleLabels(){labels=!labels;setLabels();return labels;},
  toggleRoofs(){roofs=!roofs;setRoofs();return !roofs;},
  shot(minW){selG.visible=false;const pr=renderer.getPixelRatio(),w=host.clientWidth||300,h=host.clientHeight||200;let k=minW?Math.max(pr,minW/w):pr;
   const mx=Math.min(renderer.capabilities.maxTextureSize||4096,8192);k=Math.min(k,mx/Math.max(w,h),Math.sqrt(16e6/(w*h)));
   renderer.setPixelRatio(k);renderer.setSize(w,h,false);faceCam();renderer.render(scene,cam);const u=el.toDataURL('image/png');
   renderer.setPixelRatio(pr);renderer.setSize(w,h,false);selG.visible=true;renderer.render(scene,cam);return u;}
 };
}
