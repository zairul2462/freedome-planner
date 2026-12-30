/* Freedome Planner: simple 360 photo viewer (equirectangular photo on the inside of a sphere). Drag = look, wheel / pinch = zoom. */
import * as THREE from 'three';
const D=Math.PI/180;
export function createPano(el){
 const r=new THREE.WebGLRenderer({antialias:true});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));r.outputColorSpace=THREE.SRGBColorSpace;
 r.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab';el.appendChild(r.domElement);
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(75,1,.1,1100);
 const geo=new THREE.SphereGeometry(500,72,48);geo.scale(-1,1,1);
 const mat=new THREE.MeshBasicMaterial({color:'#222'}),mesh=new THREE.Mesh(geo,mat);scene.add(mesh);
 let lon=180,lat=0,fov=75,alive=true,raf=0;const P=new Map();let pinch=null,last=null;
 const size=()=>{const w=el.clientWidth||300,h=el.clientHeight||200;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();};
 const ro=new ResizeObserver(size);ro.observe(el);size();
 const cv=r.domElement;
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const[a,b]=[...P.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),f:fov};}last=[e.clientX,e.clientY];cv.style.cursor='grabbing';});
 cv.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,[e.clientX,e.clientY]);
  if(pinch&&P.size>=2){const[a,b]=[...P.values()];fov=Math.max(25,Math.min(95,pinch.f*pinch.d/Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))));return;}
  const k=fov/(el.clientHeight||500);lon-=(e.clientX-last[0])*k;lat=Math.max(-85,Math.min(85,lat+(e.clientY-last[1])*k));last=[e.clientX,e.clientY];});
 const up=e=>{P.delete(e.pointerId);if(P.size<2)pinch=null;if(P.size===1)last=[...P.values()][0];cv.style.cursor='grab';};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',e=>{e.preventDefault();fov=Math.max(25,Math.min(95,fov+e.deltaY*.04));},{passive:false});
 (function loop(){if(!alive)return;raf=requestAnimationFrame(loop);cam.fov=fov;cam.updateProjectionMatrix();const ph=(90-lat)*D,th=lon*D;cam.lookAt(500*Math.sin(ph)*Math.cos(th),500*Math.cos(ph),500*Math.sin(ph)*Math.sin(th));r.render(scene,cam);})();
 return{
  async load(url,startView){
   const img=await new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>no(new Error('image'));i.src=url;});
   const max=Math.min(r.capabilities.maxTextureSize,8192);let src=img;
   if(img.width>max){const c=document.createElement('canvas');c.width=max;c.height=Math.round(img.height*max/img.width);c.getContext('2d').drawImage(img,0,0,c.width,c.height);src=c;}
   const t=new THREE.Texture(src);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;
   if(mat.map)mat.map.dispose();mat.map=t;mat.color.set('#ffffff');mat.needsUpdate=true;lon=180+(+startView||0);lat=0;fov=75;},
  dispose(){alive=false;cancelAnimationFrame(raf);ro.disconnect();if(mat.map)mat.map.dispose();mat.dispose();geo.dispose();r.dispose();cv.remove();}
 };
}
