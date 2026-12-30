/* Freedome Planner: 3D view (three.js). Built from the same plan data as the 2D view. */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const DEG=Math.PI/180;
export function createViewer(){
 const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:none';
 const scene=new THREE.Scene();scene.background=new THREE.Color('#c4d8ec');scene.fog=new THREE.Fog('#c4d8ec',400,1400);
 const cam=new THREE.PerspectiveCamera(45,1,.1,4000);
 const ctr=new OrbitControls(cam,renderer.domElement);ctr.enableDamping=true;ctr.dampingFactor=.12;ctr.maxPolarAngle=Math.PI*.495;ctr.screenSpacePanning=false;
 scene.add(new THREE.HemisphereLight('#ffffff','#5a6b45',1.15));
 const sun=new THREE.DirectionalLight('#fff6e8',2.1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;scene.add(sun,sun.target);
 const root=new THREE.Group(),lblG=new THREE.Group(),groundG=new THREE.Group();scene.add(root,lblG,groundG);
 let host=null,obs=null,running=false,labels=true,lastKey='',raf=0;
 const mats=new Map();
 const mat=(col,o={})=>{const k=col+JSON.stringify(o);if(!mats.has(k))mats.set(k,new THREE.MeshStandardMaterial({color:new THREE.Color(col),roughness:.85,metalness:0,...o}));return mats.get(k);};

 function mount(el){if(host!==el){el.appendChild(renderer.domElement);host=el;if(obs)obs.disconnect();obs=new ResizeObserver(resize);obs.observe(el);}resize();if(!running){running=true;loop();}}
 function unmount(){running=false;cancelAnimationFrame(raf);renderer.domElement.remove();host=null;if(obs)obs.disconnect();}
 function resize(){if(!host)return;const w=host.clientWidth||300,h=host.clientHeight||200;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
 function loop(){if(!running)return;raf=requestAnimationFrame(loop);ctr.update();renderer.render(scene,cam);}

 function textTex(txt,o={}){
  const f=o.px||64,pad=f*.45,c=document.createElement('canvas'),g=c.getContext('2d');g.font=`800 ${f}px Inter,Segoe UI,Arial,sans-serif`;
  const w=Math.ceil(g.measureText(txt).width+pad*2),h=Math.ceil(f*1.45);c.width=Math.max(8,w);c.height=h;
  if(o.bg){g.fillStyle=o.bg;const r=h*.3;g.beginPath();g.roundRect?g.roundRect(0,0,c.width,h,r):g.rect(0,0,c.width,h);g.fill();}
  g.font=`800 ${f}px Inter,Segoe UI,Arial,sans-serif`;g.fillStyle=o.fg||'#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,c.width/2,h/2+f*.04);
  const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;return{tx,ar:c.width/c.height};}
 function sprite(txt,x,y,z,hgt,fg,bg){const{tx,ar}=textTex(txt,{fg,bg:bg||'rgba(7,4,15,.82)'});const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthTest:false,transparent:true}));s.scale.set(hgt*ar,hgt,1);s.position.set(x,y,z);s.renderOrder=10;lblG.add(s);return s;}
 const box=(w,h,d,m,x=0,y=0,z=0,shadow=true)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(Math.max(w,.01),Math.max(h,.01),Math.max(d,.01)),m);b.position.set(x,y+h/2,z);b.castShadow=shadow;b.receiveShadow=true;return b;};
 const cyl=(r,h,m,x=0,y=0,z=0,seg=12)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,seg),m);c.position.set(x,y+h/2,z);c.castShadow=true;return c;};
 function tri(pts,m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));g.computeVertexNormals();const me=new THREE.Mesh(g,m);me.castShadow=true;me.receiveShadow=true;return me;}
 function posts(g,hw,hd,H,step,m){const xs=[],zs=[];const nx=Math.max(1,Math.round(hw*2/step)),nz=Math.max(1,Math.round(hd*2/step));for(let i=0;i<=nx;i++)xs.push(-hw+i*hw*2/nx);for(let i=0;i<=nz;i++)zs.push(-hd+i*hd*2/nz);
  const seen=new Set();const P=(x,z)=>{const k=x.toFixed(2)+','+z.toFixed(2);if(seen.has(k))return;seen.add(k);g.add(cyl(.05,H,m,x,0,z,8));};
  for(const x of xs){P(x,-hd);P(x,hd);}for(const z of zs){P(-hw,z);P(hw,z);}}
 function gable(hw,hd,H,R,m){ // ridge along x
  const a=[-hw,H,-hd],b=[hw,H,-hd],c=[hw,H,hd],d=[-hw,H,hd],r1=[-hw,R,0],r2=[hw,R,0];
  return tri([a,r1,r2,a,r2,b, d,c,r2,d,r2,r1, a,d,r1, b,r2,c],m);}
 function pyramid(hw,hd,H,R,m){const a=[-hw,H,-hd],b=[hw,H,-hd],c=[hw,H,hd],d=[-hw,H,hd],p=[0,R,0];return tri([a,p,b,b,p,c,c,p,d,d,p,a],m);}
 function flat(w,d,col,op,y=.03){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({color:new THREE.Color(col),transparent:true,opacity:op,depthWrite:false,roughness:1}));m.rotation.x=-Math.PI/2;m.position.y=y;m.receiveShadow=true;return m;}
 function edge(w,d,col,y=.04){const hw=w/2,hd=d/2,g=new THREE.BufferGeometry().setFromPoints([[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd],[-hw,-hd]].map(p=>new THREE.Vector3(p[0],y,p[1])));return new THREE.Line(g,new THREE.LineBasicMaterial({color:new THREE.Color(col)}));}
 function gridTex(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#69a24d';g.fillRect(0,0,512,512);
  g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=2;for(let i=0;i<10;i++){g.beginPath();g.moveTo(i*51.2,0);g.lineTo(i*51.2,512);g.moveTo(0,i*51.2);g.lineTo(512,i*51.2);g.stroke();}
  g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=5;g.strokeRect(0,0,512,512);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
 function clear(){for(const G of[root,lblG]){G.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!([...mats.values()].includes(o.material))){if(o.material.map)o.material.map.dispose();o.material.dispose();}});G.clear();}}

 function build(st,ex={}){
  clear();const onMap=!!ex.map;const Ar=ex.area||{x0:0,y0:0,x1:st.field.w,y1:st.field.d},F={w:Math.max(Ar.x1-Ar.x0,10),d:Math.max(Ar.y1-Ar.y0,10)},CAT=window.CATALOG,cx=(Ar.x0+Ar.x1)/2,cz=(Ar.y0+Ar.y1)/2;
  const outer=new THREE.Mesh(new THREE.PlaneGeometry(F.w+600,F.d+600),new THREE.MeshStandardMaterial({color:'#7d9a62',roughness:1}));outer.rotation.x=-Math.PI/2;outer.position.set(cx,-.02,cz);outer.receiveShadow=true;root.add(outer);
  const gt=gridTex();gt.repeat.set(F.w/10,F.d/10);
  const field=new THREE.Mesh(new THREE.PlaneGeometry(F.w,F.d),new THREE.MeshStandardMaterial({map:gt,roughness:1,transparent:!!((st.under&&st.under.src)||onMap),opacity:onMap?.22:st.under&&st.under.src?.35:1,depthWrite:!onMap}));field.rotation.x=-Math.PI/2;field.position.set(cx,onMap?.015:0,cz);field.receiveShadow=true;/* no field plane */
  if(st.under&&st.under.src){const U=st.under,h=U.w/U.ar,tx=new THREE.TextureLoader().load(U.src);tx.colorSpace=THREE.SRGBColorSpace;
   const m=new THREE.Mesh(new THREE.PlaneGeometry(U.w,h),new THREE.MeshStandardMaterial({map:tx,transparent:true,opacity:Math.min(1,U.op+.2),roughness:1,depthWrite:false}));m.rotation.x=-Math.PI/2;m.rotation.z=-(U.rot||0)*DEG;m.position.set(U.x+U.w/2,-.01,U.y+h/2);m.receiveShadow=true;root.add(m);}
  for(const it of st.items){
   const d=CAT[it.t]||CAT.cbox,k=it.k||d.kind,c=it.col||d.col,H=it.h??d.h,hw=it.w/2,hd=it.d/2,name=it.n||(d.n&&(d.n[window.fpLang()]||d.n.bm))||'';
   const g=new THREE.Group();g.position.set(it.x,0,it.y);g.rotation.y=-(it.rot||0)*DEG;root.add(g);
   const top=(y)=>{const p=new THREE.Vector3(0,y,0);g.updateMatrixWorld();return p.applyMatrix4(g.matrixWorld);};
   switch(k){
    case 'marquee':{const pm=mat('#d9d9e2',{metalness:.4,roughness:.5});posts(g,hw,hd,H,5,pm);
     const span=Math.min(it.w,it.d),R=H+span*.22,rm=new THREE.MeshStandardMaterial({color:new THREE.Color(c),side:THREE.DoubleSide,transparent:true,opacity:.62,roughness:.9,depthWrite:false});
     const roof=it.w>=it.d?gable(hw,hd,H,R,rm):gable(hd,hw,H,R,rm);if(it.w<it.d)roof.rotation.y=Math.PI/2;roof.castShadow=true;g.add(roof);
     const val=new THREE.MeshStandardMaterial({color:new THREE.Color(c),side:THREE.DoubleSide,roughness:.9});
     g.add(box(it.w,.35,.02,val,0,H-.35,-hd,false),box(it.w,.35,.02,val,0,H-.35,hd,false),box(.02,.35,it.d,val,-hw,H-.35,0,false),box(.02,.35,it.d,val,hw,H-.35,0,false));
     if(name)sprite(name,...top(R+1.2).toArray(),Math.max(1,Math.min(2.4,span*.12)));break;}
    case 'arabian':case 'pagoda':{const pm=mat('#d9d9e2',{metalness:.4,roughness:.5});posts(g,hw,hd,H,k==='pagoda'?99:4,pm);
     const span=Math.min(it.w,it.d),R=H+span*(k==='pagoda'?.62:.38),rm=new THREE.MeshStandardMaterial({color:new THREE.Color(c),side:THREE.DoubleSide,transparent:true,opacity:.9,roughness:.9});
     g.add(pyramid(hw,hd,H,R,rm));const val=mat(c,{side:THREE.DoubleSide});g.add(box(it.w,.3,.02,val,0,H-.3,-hd,false),box(it.w,.3,.02,val,0,H-.3,hd,false),box(.02,.3,it.d,val,-hw,H-.3,0,false),box(.02,.3,it.d,val,hw,H-.3,0,false));
     if(it.n)sprite(name,...top(R+.8).toArray(),.9);break;}
    case 'canopy':{const pm=mat('#bbbbc6',{metalness:.4,roughness:.5});posts(g,hw,hd,H,99,pm);g.add(box(it.w,.08,it.d,mat(c),0,H,0));const sk=mat(c,{side:THREE.DoubleSide});g.add(box(it.w,.25,.02,sk,0,H-.25,-hd,false),box(it.w,.25,.02,sk,0,H-.25,hd,false),box(.02,.25,it.d,sk,-hw,H-.25,0,false),box(.02,.25,it.d,sk,hw,H-.25,0,false));if(it.n)sprite(name,...top(H+.9).toArray(),.8);break;}
    case 'shell':{const wm=mat('#f4f3f8'),t=.05;g.add(flat(it.w,it.d,c,.35,.02));
     g.add(box(it.w,H,t,wm,0,0,-hd+t/2),box(t,H,it.d,wm,-hw+t/2,0,0),box(t,H,it.d,wm,hw-t/2,0,0));
     const{tx,ar}=textTex(name||' ',{fg:'#ffffff',bg:c,px:56});const fh=.32,fw=it.w;const fas=new THREE.Mesh(new THREE.PlaneGeometry(fw,fh),new THREE.MeshStandardMaterial({map:tx,roughness:.8}));
fas.position.set(0,H-fh/2,hd+.01);g.add(fas);const back=box(fw,fh,.03,mat(c),0,H-fh,hd-.015,false);g.add(back);break;}
    case 'table':g.add(box(it.w,.04,it.d,mat(c),0,.72,0),box(.05,.72,.05,mat('#777'),-hw+.08,0,-hd+.08),box(.05,.72,.05,mat('#777'),hw-.08,0,-hd+.08),box(.05,.72,.05,mat('#777'),-hw+.08,0,hd-.08),box(.05,.72,.05,mat('#777'),hw-.08,0,hd-.08));break;
    case 'round':g.add(cyl(hw,.04,mat(c),0,.72,0,28),cyl(.06,.72,mat('#777'),0,0,0,8));break;
    case 'counter':g.add(box(it.w,H,it.d,mat(c)),box(it.w+.06,.04,it.d+.06,mat('#f4f3f8'),0,H,0));break;
    case 'chairs':{const n=Math.max(1,Math.floor(it.w/.5)),cw=it.w/n,m=mat(c);for(let i=0;i<n;i++){const x=-hw+cw*(i+.5);g.add(box(cw*.8,.06,it.d*.8,m,x,.42,0),box(cw*.8,.45,.05,m,x,.45,-hd+.05));}break;}
    case 'stage':g.add(box(it.w,H,it.d,mat('#2a1a40')),box(it.w,.03,it.d,mat(c),0,H,0));if(name)sprite(name,...top(H+2).toArray(),1.4);break;
    case 'screen':g.add(box(.2,1,.2,mat('#333'),-hw+.3,0,0),box(.2,1,.2,mat('#333'),hw-.3,0,0),box(it.w,Math.max(.5,H-1),it.d,mat('#0b0b14',{emissive:new THREE.Color(c),emissiveIntensity:.35}),0,1,0));break;
    case 'truck':{const cab=Math.min(1.4,it.d/3);g.add(box(it.w,H,it.d-cab,mat(c),0,.3,cab/2),box(it.w,H*.75,cab,mat('#2d2d38'),0,.3,-hd+cab/2),cyl(.35,.3,mat('#111'),-hw+.2,0,hd-.8),cyl(.35,.3,mat('#111'),hw-.2,0,hd-.8));if(name)sprite(name,...top(H+1.4).toArray(),.7);break;}
    case 'mark':case 'path':g.add(flat(it.w,it.d,c,k==='path'?.6:.4),edge(it.w,it.d,c));if(name&&k==='mark')sprite(name,...top(.8).toArray(),Math.max(.6,Math.min(1.6,Math.min(it.w,it.d)*.18)),'#fff');break;
    case 'park':{g.add(flat(it.w,it.d,'#59606f',.75),edge(it.w,it.d,'#ffffff'));const n=Math.floor(it.w/2.5),m=new THREE.LineBasicMaterial({color:'#ffffff'});for(let i=1;i<n;i++){const x=-hw+i*it.w/n;for(const z0 of[-hd,hd*0]){const gg=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,.05,z0),new THREE.Vector3(x,.05,z0+Math.min(5,it.d/2))]);g.add(new THREE.Line(gg,m));}}if(name)sprite(name,...top(1).toArray(),1.4);break;}
    case 'pole':g.add(cyl(.08,H,mat('#555'),0,0,0,8));{const l=new THREE.Mesh(new THREE.SphereGeometry(.3,12,8),mat(c,{emissive:new THREE.Color(c),emissiveIntensity:.8}));l.position.y=H;g.add(l);}break;
    case 'gate':{const m=mat(c);g.add(box(.5,H,Math.max(.4,it.d),m,-hw+.25,0,0),box(.5,H,Math.max(.4,it.d),m,hw-.25,0,0),box(it.w,.7,Math.max(.4,it.d),m,0,H,0));
     const{tx,ar}=textTex(name||' ',{fg:'#0d0820',bg:'#ffffff',px:56});const p=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(it.w*.9,.5*ar),.5),new THREE.MeshBasicMaterial({map:tx}));p.position.set(0,H+.35,Math.max(.4,it.d)/2+.02);g.add(p);const p2=p.clone();p2.rotation.y=Math.PI;p2.position.z*=-1;g.add(p2);break;}
    case 'fence':g.add(box(it.w,H,Math.max(.05,it.d),mat(c,{transparent:true,opacity:.85})));break;
    case 'label':{const{tx,ar}=textTex(name||' ',{fg:c,px:96});const w=Math.min(it.w,it.d*ar*.9),p=new THREE.Mesh(new THREE.PlaneGeometry(w,w/ar),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));p.rotation.x=-Math.PI/2;p.position.y=.06;g.add(p);break;}
    case 'pin':{const m=mat(c,{emissive:new THREE.Color(c),emissiveIntensity:.4});const cn=new THREE.Mesh(new THREE.ConeGeometry(.35,1.2,16),m);cn.rotation.x=Math.PI;cn.position.y=.6;g.add(cn);const s=new THREE.Mesh(new THREE.SphereGeometry(.45,16,12),m);s.position.y=1.5;g.add(s);if(name)sprite(name,...top(2.4).toArray(),.6);break;}
    default:g.add(box(it.w,Math.max(H,.05),it.d,mat(c)));if(name&&d.own)sprite(name,...top(Math.max(H,.05)+.8).toArray(),.7);
   }
  }
  for(const p of ex.pins||[]){const m=mat('#ff3da5',{emissive:new THREE.Color('#ff3da5'),emissiveIntensity:.5});const cn=new THREE.Mesh(new THREE.ConeGeometry(.3,1.4,16),m);cn.rotation.x=Math.PI;cn.position.set(p.x,.7,p.y);const sp=new THREE.Mesh(new THREE.SphereGeometry(.45,16,12),m);sp.position.set(p.x,1.75,p.y);root.add(cn,sp);sprite('📷 '+p.t,p.x,2.7,p.y,.55,'#fff','rgba(255,61,165,.85)');}

  lblG.visible=labels;
  const R=Math.max(F.w,F.d);sun.position.set(cx-R*.4,R*.9,cz+R*.6);sun.target.position.set(cx,0,cz);
  const sc=sun.shadow.camera;sc.left=-R*.8;sc.right=R*.8;sc.top=R*.8;sc.bottom=-R*.8;sc.near=1;sc.far=R*3;sc.updateProjectionMatrix();
  fieldNow={w:F.w,d:F.d,cx,cz};const key=[F.w,F.d,cx,cz].map(Math.round).join('x');if(key!==lastKey){lastKey=key;preset('angle');}
 }
 let lastSt=null;
 function preset(p){const F=lastField();const cx=F.cx??F.w/2,cz=F.cz??F.d/2,R=Math.max(F.w,F.d)*1.05;
  if(p==='top'){ctr.target.set(cx,0,cz);cam.position.set(cx,R*1.45,cz+.01);}
  else if(p==='eye'){ctr.target.set(cx,1.7,cz);cam.position.set(cx-F.w*.1,1.7,cz+F.d/2+4);}
  else{ctr.target.set(cx,0,cz+F.d*.05);cam.position.set(cx-R*.28,R*.42,cz+R*.62);}
  cam.updateProjectionMatrix();ctr.update();}
 const _build=build;let fieldNow={w:100,d:60};
 function lastField(){return fieldNow;}
 function setGround(canvas,reg){
  groundG.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});groundG.clear();
  if(!canvas)return;
  const tx=new THREE.CanvasTexture(canvas);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
  const w=reg.x1-reg.x0,h=reg.y1-reg.y0,m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:tx,roughness:1}));
  m.rotation.x=-Math.PI/2;m.position.set((reg.x0+reg.x1)/2,0,(reg.y0+reg.y1)/2);m.receiveShadow=true;groundG.add(m);}
 return{
  build(st,ex){_build(st,ex);},setGround,
  mount,unmount,preset,
  toggleLabels(){labels=!labels;lblG.visible=labels;return labels;},
  shot(){renderer.render(scene,cam);return renderer.domElement.toDataURL('image/png');}
 };
}
