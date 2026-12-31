/* Freedome Planner: main app (2D plan, panels, saving, sharing). Sizes are kept in metres. */
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fm=v=>Math.round(v*1000)/1000;
const uid=()=>Date.now().toString(36).slice(-4)+Math.random().toString(36).slice(2,7);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const deg=Math.PI/180;
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)?n:NaN;};

/* ================= state ================= */
let st=null,pid=null,cloud=null,stamp=null; // cloud = {id,key,role,edit,view,edit_on,view_on}
const cam={x:60,y:40,s:8,r:0}; // r = how far the VIEW is turned (degrees); the plan itself never changes
const toV=p=>{const a=cam.r*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c];},fromV=p=>{const a=cam.r*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c+p[1]*s,-p[0]*s+p[1]*c];};
function vBounds(pts){const b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};for(const p of pts){const[u,v]=toV(p);b.x0=Math.min(b.x0,u);b.y0=Math.min(b.y0,v);b.x1=Math.max(b.x1,u);b.y1=Math.max(b.y1,v);}return b;}
const unrot=(sx,sy)=>{const a=cam.r*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[sx*c+sy*s,-sx*s+sy*c];};
let sel=new Set(),selG=null,inGroup=null,multiOn=false;
let hist=[],redoS=[];
let dimMode=localStorage.getItem('fp_dim')||'auto';
/* "hide tent contents": things inside a tent are not drawn (2D, 3D, screenshot, export) so only the tents show */
let hideIn=false,hideMap=false;const shown=it=>!(hideIn&&it.p&&byId(it.p))&&!(hideMap&&it.src==='map');
let snapOn=localStorage.getItem('fp_snap')!=='0',snapView=false;
/* the angle things snap to when "Snap to view" is on: items then sit straight on screen */
const viewTh=()=>snapView?(((-cam.r)%360+540)%360-180):null;
let tab='tent',view='2d',showMini=false,cal=null,clip=null;
let lib=[];try{lib=JSON.parse(localStorage.getItem('fp_lib')||'[]');}catch(e){lib=[];}
const RO=()=>!!(cloud&&cloud.role==='view');
const svg=$('s2d');

function newPlan(name){return{v:1,name:name||t('untitled'),field:{w:100,d:60},items:[],groups:[],under:null,lib:[]};}
const D=it=>CATALOG[it.t]||CATALOG.cbox;
const K=it=>it.k||D(it).kind;
const Hh=it=>it.h??D(it).h;
const isHost=it=>!!D(it).host;
const nameOf=it=>it.n||nm(D(it).n);
const byId=id=>st.items.find(i=>i.id===id);
const kids=h=>st.items.filter(i=>i.p===h.id);
const groupOf=id=>st.groups.find(g=>g.ids.includes(id));
const solid=it=>isSolid({kind:K(it)});
const snapStep=()=>UNIT==='ft'?1/FT:.5;

/* ================= geometry ================= */
function toW(it,lx,ly){const r=it.rot*deg,c=Math.cos(r),s=Math.sin(r);return[it.x+lx*c-ly*s,it.y+lx*s+ly*c];}
function toL(it,wx,wy){const r=it.rot*deg,c=Math.cos(r),s=Math.sin(r),dx=wx-it.x,dy=wy-it.y;return[dx*c+dy*s,-dx*s+dy*c];}
function corners(it){const hw=it.w/2,hd=it.d/2;return[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(p=>toW(it,p[0],p[1]));}
function aabb(it){const b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};for(const[x,y]of corners(it)){b.x0=Math.min(b.x0,x);b.y0=Math.min(b.y0,y);b.x1=Math.max(b.x1,x);b.y1=Math.max(b.y1,y);}return b;}
/* snapping frame: items turned the same way snap along their own sides, not the world grid */
const th90=r=>{let a=((r%90)+90)%90;return a>45?a-90:a;};
function rotXY(x,y,a){const c=Math.cos(a*deg),n=Math.sin(a*deg);return[x*c-y*n,x*n+y*c];}
function fbox(it,a){if(!a)return aabb(it);const b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};for(const[x,y]of corners(it)){const[u,v]=rotXY(x,y,-a);b.x0=Math.min(b.x0,u);b.y0=Math.min(b.y0,v);b.x1=Math.max(b.x1,u);b.y1=Math.max(b.y1,v);}return b;}
function unionBox(bs){const b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};for(const a of bs){b.x0=Math.min(b.x0,a.x0);b.y0=Math.min(b.y0,a.y0);b.x1=Math.max(b.x1,a.x1);b.y1=Math.max(b.y1,a.y1);}return b;}
function inside(it,x,y){const[l,m]=toL(it,x,y);return Math.abs(l)<=it.w/2+1e-6&&Math.abs(m)<=it.d/2+1e-6;}
function hostAt(x,y,ex){let best=null;for(const h of st.items){if(!isHost(h)||h===ex)continue;if(inside(h,x,y)&&(!best||h.w*h.d<best.w*best.d))best=h;}return best;}
function obbHit(a,b){const A=corners(a),B=corners(b);for(const P of[A,B])for(let i=0;i<2;i++){const p=P[i],q=P[i+1];let ax=q[1]-p[1],ay=p[0]-q[0];const L=Math.hypot(ax,ay)||1;ax/=L;ay/=L;let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const v of A){const d=v[0]*ax+v[1]*ay;a0=Math.min(a0,d);a1=Math.max(a1,d);}for(const v of B){const d=v[0]*ax+v[1]*ay;b0=Math.min(b0,d);b1=Math.max(b1,d);}if(a1<=b0+.01||b1<=a0+.01)return false;}return true;}
/* ---------- walkway platform: it.pts = corner points (local metres, around x/y), it.ww = width ---------- */
const isWalk=it=>K(it)==='walk';
function walkLen(it){let L=0;const P=it.pts||[];for(let i=0;i<P.length-1;i++)L+=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);return L;}
function fixWalk(it){const P=it.pts,ww=it.ww||1.2;if(!P||P.length<2)return;
 const C=[];for(const p of P){const q=C[C.length-1];if(!q||Math.hypot(p[0]-q[0],p[1]-q[1])>.05)C.push(p);}
 for(let i=1;i<C.length-1;i++){const a=C[i-1],b=C[i],c=C[i+1],cr=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]),dt=(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]);if(Math.abs(cr)<1e-4&&dt>0){C.splice(i,1);i--;}}
 if(C.length<2)return;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[x,y]of C){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
 const cx=(x0+x1)/2,cy=(y0+y1)/2,w=toW(it,cx,cy);it.x=fm(w[0]);it.y=fm(w[1]);it.pts=C.map(p=>[fm(p[0]-cx),fm(p[1]-cy)]);it.w=fm(x1-x0+ww);it.d=fm(y1-y0+ww);}
const walkWorld=it=>(it.pts||[]).map(p=>toW(it,p[0],p[1]));
/* pulling a walkway: mode 'pt' = drag a corner, 'ext' = pull a new piece out of an end, 'seg' = slide one piece sideways */
function wStart(it,mode,i){const b={it,mode,i,pre:snap()};
 if(mode==='ext'){if(i===0)it.pts.unshift(it.pts[0].slice());else{it.pts.push(it.pts[it.pts.length-1].slice());b.i=it.pts.length-1;}}
 b.pts0=it.pts.map(p=>p.slice());return b;}
function wMove(b,w,alt,thr,w0){const it=b.it,[lx,ly]=toL(it,w[0],w[1]),g=snapOn&&!alt?snapStep():0,R=v=>g?Math.round(v/g)*g:v;
 if(b.mode==='seg'){const[ax,ay]=toL(it,w0[0],w0[1]),p=b.pts0[b.i],q=b.pts0[b.i+1],L=Math.hypot(q[0]-p[0],q[1]-p[1])||1,nx=-(q[1]-p[1])/L,ny=(q[0]-p[0])/L,m=R((lx-ax)*nx+(ly-ay)*ny);
  it.pts[b.i]=[p[0]+nx*m,p[1]+ny*m];it.pts[b.i+1]=[q[0]+nx*m,q[1]+ny*m];return walkWorld(it);}
 const P=it.pts,i=b.i;let x=lx,y=ly;
 if(!alt){if(b.mode==='ext'){const n=P[i===0?1:i-1];if(Math.abs(x-n[0])<Math.abs(y-n[1])){x=n[0];y=n[1]+R(y-n[1]);}else{y=n[1];x=n[0]+R(x-n[0]);}}
  else{const nb=[P[i-1],P[i+1]].filter(Boolean);let sx=false,sy=false;for(const n of nb){if(!sx&&Math.abs(x-n[0])<thr){x=n[0];sx=true;}if(!sy&&Math.abs(y-n[1])<thr){y=n[1];sy=true;}}
   const n=nb[0];if(n){if(!sx)x=n[0]+R(x-n[0]);if(!sy)y=n[1]+R(y-n[1]);}}}
 P[i]=[x,y];return walkWorld(it);}
function wEnd(b){const it=b.it,old=JSON.parse(b.pre).items.find(x=>x.id===it.id);fixWalk(it);
 const same=old&&JSON.stringify([old.x,old.y,old.pts,old.w,old.d])===JSON.stringify([it.x,it.y,it.pts,it.w,it.d]);
 if(same||!it.pts||it.pts.length<2||walkLen(it)<.2){if(old)Object.assign(it,old);return false;}
 push(b.pre);if(!it.p)reparent(it);return true;}
function toggleDoor(it,k){push();const dr=new Set(it.dr||[]),op=new Set(it.op||[]);if(dr.has(k)){dr.delete(k);op.add(k);}else if(op.has(k))op.delete(k);else dr.add(k);it.dr=[...dr];it.op=[...op];changed();}
/* a group's frame: turned like its biggest item, so its total size lines turn with it */
function groupFrame(m){if(!m.length)return null;const big=m.reduce((a,b)=>b.w*b.d>a.w*a.d?b:a),r=(big.rot||0)*deg,c=Math.cos(r),s=Math.sin(r);
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const it of m)for(const[x,y]of corners(it)){const u=x*c+y*s,v=-x*s+y*c;x0=Math.min(x0,u);y0=Math.min(y0,v);x1=Math.max(x1,u);y1=Math.max(y1,v);}
 const u=(x0+x1)/2,v=(y0+y1)/2;return{cx:u*c-v*s,cy:u*s+v*c,w:x1-x0,d:y1-y0,rot:big.rot||0};}
function findBad(){const bad=new Set(),S=st.items.filter(solid),B=S.map(aabb),F=st.field;
 for(let i=0;i<S.length;i++){const a=S[i],ab=B[i];
  for(let j=i+1;j<S.length;j++){const b=S[j],bb=B[j];if(a.p===b.id||b.p===a.id||(a.src==='map'&&b.src==='map'))continue;
   if(ab.x1<=bb.x0||bb.x1<=ab.x0||ab.y1<=bb.y0||bb.y1<=ab.y0)continue;
   if(obbHit(a,b)){bad.add(a.id);bad.add(b.id);}}}
 return bad;}
const lum=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(h||'');if(!m)return 1;const n=parseInt(m[1],16);return((n>>16&255)*.299+(n>>8&255)*.587+(n&255)*.114)/255;};

/* ================= 2D drawing ================= */
function layer(it){const k=K(it);if(k==='label'||k==='pin')return 4;if(it.p)return 2;if(['road','lot'].includes(k))return -1;if(k==='tree')return 1.5;if(['mark','park','path','zone'].includes(k))return 0;if(k==='arrow')return 3.8;if(isHost(it))return 1;return 3;}
function flipOf(rot){const a=(((rot+cam.r)%360)+360)%360;return a>90&&a<=270?180:0;}
function drawItem(it,px,bad){
 const d=D(it),k=K(it),hw=it.w/2,hd=it.d/2,c=it.col||d.col,sw=fm(px*1.5),ro=RO();
 let s=`<g data-id="${it.id}" transform="translate(${fm(it.x)} ${fm(it.y)}) rotate(${fm(it.rot)})" style="cursor:${ro?'pointer':'move'}">`;
 const R=(fill,op,stroke,w,extra)=>`<rect x="${fm(-hw)}" y="${fm(-hd)}" width="${fm(it.w)}" height="${fm(it.d)}" fill="${fill}" fill-opacity="${op}" stroke="${stroke}" stroke-width="${w??sw}" ${extra||''}/>`;
 const dash=`stroke-dasharray="${fm(5*px)} ${fm(3*px)}"`;
 switch(k){
  case 'marquee':{const mo=mqOpt(it);s+=R(c,.16,c,fm(px*2));
   if(mo.plat>0)s+=R('#c8a97e',.28,'none',0)+`<rect x="${fm(-hw)}" y="${fm(-hd)}" width="${fm(it.w)}" height="${fm(it.d)}" fill="url(#plank)" pointer-events="none"/>`;const lg=it.w>=it.d;s+=`<path d="${lg?`M${fm(-hw)} 0H${fm(hw)}`:`M0 ${fm(-hd)}V${fm(hd)}`}" stroke="${c}" stroke-opacity=".55" stroke-width="${sw}" ${dash}/>`;
   const r=fm(Math.max(.08,2*px)),pnl=mqPanels(it);
   if(mo.sw)for(const q of pnl){if(q.open)s+=`<path d="M${fm(q.a[0])} ${fm(q.a[1])}L${fm(q.b[0])} ${fm(q.b[1])}" stroke="#ffffff" stroke-opacity=".35" stroke-width="${fm(Math.max(.04,1*px))}" ${dash}/>`;else if(q.door){const L=Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]),ux=(q.b[0]-q.a[0])/L,uy=(q.b[1]-q.a[1])/L,m=[(q.a[0]+q.b[0])/2,(q.a[1]+q.b[1])/2];let nx=-uy,ny=ux;if(nx*-m[0]+ny*-m[1]<0){nx=-nx;ny=-ny;}
      const R2=Math.min(L/2,1.6),P1=[m[0]-ux*R2,m[1]-uy*R2],P2=[m[0]+ux*R2,m[1]+uy*R2],sw2=(ux*ny-uy*nx)>0;
      const leaf=(p,sgn)=>{const t=[p[0]+nx*R2,p[1]+ny*R2];return`M${fm(p[0])} ${fm(p[1])}L${fm(t[0])} ${fm(t[1])}A${fm(R2)} ${fm(R2)} 0 0 ${(sgn>0)===sw2?1:0} ${fm(m[0])} ${fm(m[1])}`;};
      s+=`<path d="${leaf(P1,1)}${leaf(P2,-1)}" fill="none" stroke="#ff9a3d" stroke-width="${fm(Math.max(.05,1.4*px))}"/><path d="M${fm(q.a[0])} ${fm(q.a[1])}L${fm(P1[0])} ${fm(P1[1])}M${fm(P2[0])} ${fm(P2[1])}L${fm(q.b[0])} ${fm(q.b[1])}" stroke="#ffffff" stroke-width="${fm(Math.max(.12,3*px))}"/>`;}
     else s+=`<path d="M${fm(q.a[0])} ${fm(q.a[1])}L${fm(q.b[0])} ${fm(q.b[1])}" stroke="#ffffff" stroke-width="${fm(Math.max(.12,3*px))}" stroke-linecap="butt"/>`;}
   const seen=new Set();for(const q of pnl)for(const[x,y]of[q.a,q.b]){const kk=fm(x)+','+fm(y);if(seen.has(kk))continue;seen.add(kk);s+=`<circle cx="${fm(x)}" cy="${fm(y)}" r="${r}" fill="${c}" stroke="#555" stroke-width="${fm(.6*px)}"/>`;}break;}
  case 'arabian':case 'pagoda':s+=R(c,.82,'#fff')+`<path d="M${fm(-hw)} ${fm(-hd)}L${fm(hw)} ${fm(hd)}M${fm(hw)} ${fm(-hd)}L${fm(-hw)} ${fm(hd)}" stroke="#000" stroke-opacity=".22" stroke-width="${sw}"/>`;break;
  case 'canopy':{s+=R(c,.72,'#fff');const S=Math.min(it.w,it.d);
   if(d.sym==='medic'){const a=S*.27,b=a*.36;s+=`<g pointer-events="none"><rect x="${fm(-a)}" y="${fm(-a)}" width="${fm(2*a)}" height="${fm(2*a)}" rx="${fm(a*.22)}" fill="#16a34a"/><path d="M${fm(-b)} ${fm(-a*.72)}h${fm(2*b)}v${fm(a*.72-b)}h${fm(a*.72-b)}v${fm(2*b)}h${fm(-(a*.72-b))}v${fm(a*.72-b)}h${fm(-2*b)}v${fm(-(a*.72-b))}h${fm(-(a*.72-b))}v${fm(-2*b)}h${fm(a*.72-b)}z" fill="#fff"/></g>`;}
   if(d.sym==='rela')s+=`<text transform="rotate(${flipOf(it.rot)})" font-size="${fm(S*.26)}" text-anchor="middle" dominant-baseline="central" fill="#facc15" font-weight="900" pointer-events="none">RELA</text>`;break;}
  case 'shell':{const wl=it.wl??d.wl??'lbr';s+=R(c,.3,'none',0)+`<path d="${wl.includes('b')?`M${fm(-hw)} ${fm(-hd)}H${fm(hw)}`:''}${wl.includes('l')?`M${fm(-hw)} ${fm(hd)}V${fm(-hd)}`:''}${wl.includes('r')?`M${fm(hw)} ${fm(-hd)}V${fm(hd)}`:''}" fill="none" stroke-linecap="square" stroke="#fff" stroke-width="${fm(Math.max(.07,2.2*px))}"/><path d="M${fm(-hw)} ${fm(hd)}H${fm(hw)}" stroke="${c}" stroke-width="${fm(Math.max(.05,1.5*px))}"/>`;break;}
  case 'round':s+=`<ellipse rx="${fm(hw)}" ry="${fm(hd)}" fill="${c}" fill-opacity=".9" stroke="#fff" stroke-width="${sw}"/>`;break;
  case 'chairs':{const n=Math.max(1,Math.floor(it.w/.5)),cw=it.w/n;s+=R('#000',0,'none',0);for(let i=0;i<n;i++)s+=`<rect x="${fm(-hw+i*cw+cw*.1)}" y="${fm(-hd)}" width="${fm(cw*.8)}" height="${fm(it.d)}" rx="${fm(cw*.15)}" fill="${c}"/>`;break;}
  case 'stage':s+=R(c,.62,c,fm(px*2));break;
  case 'screen':s+=R('#0b0b14',1,c,fm(Math.max(px*2,.05)));break;
  case 'vehicle':{const vt=d.vt||'bus';s+=`<rect x="${fm(-hw)}" y="${fm(-hd)}" width="${fm(it.w)}" height="${fm(it.d)}" rx="${fm(Math.min(.35,hw*.3))}" fill="${c}" fill-opacity=".92" stroke="#222" stroke-width="${sw}"/><rect x="${fm(-hw+.15)}" y="${fm(-hd+.15)}" width="${fm(it.w-.3)}" height="${fm(.7)}" rx=".1" fill="#1d2430"/>`;
   if(vt==='bus'||vt==='dd')for(let z=-hd+1.4;z<hd-.6;z+=1.4)s+=`<path d="M${fm(-hw+.25)} ${fm(z)}h${fm(it.w-.5)}" stroke="#1d2430" stroke-opacity=".5" stroke-width=".08"/>`;
   if(vt==='clinic'){const a=Math.min(hw*.7,1);s+=`<path d="M${fm(-a/3)} ${fm(-a)}h${fm(a*2/3)}v${fm(a*2/3)}h${fm(a*2/3)}v${fm(a*2/3)}h${fm(-a*2/3)}v${fm(a*2/3)}h${fm(-a*2/3)}v${fm(-a*2/3)}h${fm(-a*2/3)}v${fm(-a*2/3)}h${fm(a*2/3)}z" fill="#e11d2e"/>`;}
   if(vt==='kitchen')s+=`<rect x="${fm(hw)}" y="${fm(-hd+1.2)}" width="1.5" height="${fm(Math.max(1,it.d-2.4))}" fill="#ff9a3d" fill-opacity=".25" stroke="#ff9a3d" stroke-width="${sw}" ${dash}/>`;
   break;}
  case 'zone':{const P=polyL(it),dd='M'+P.map(p=>fm(p[0])+' '+fm(p[1])).join('L')+'Z';s+=`<path d="${dd}" fill="${c}" fill-opacity=".16" stroke="${c}" stroke-width="${fm(px*2.2)}" stroke-dasharray="${fm(7*px)} ${fm(4*px)}" stroke-linejoin="round"/>`;break;}
  case 'arrow':{const hl=Math.min(it.w*.45,it.d*1.25),t2=it.d*.19,x1=hw-hl;s+=`<path d="M${fm(-hw)} ${fm(-t2)}H${fm(x1)}V${fm(-hd)}L${fm(hw)} 0L${fm(x1)} ${fm(hd)}V${fm(t2)}H${fm(-hw)}Z" fill="${c}" fill-opacity=".95" stroke="#07040f" stroke-opacity=".7" stroke-width="${sw}" stroke-linejoin="round"/>`;break;}
  case 'cabin':{const dw=Math.min(.9,it.w*.25);s+=R(c,.92,'#fff')+`<rect x="${fm(-hw+.25)}" y="${fm(-hd+.25)}" width="${fm(Math.max(.1,it.w-.5))}" height="${fm(Math.max(.1,it.d-.5))}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="${sw}" pointer-events="none"/><rect x="${fm(-dw/2)}" y="${fm(hd-.12)}" width="${fm(dw)}" height=".24" fill="#3a3348" pointer-events="none"/>`;break;}
  case 'sofa':s+=R(c,.95,'#3a3348')+`<rect x="${fm(-hw)}" y="${fm(-hd)}" width="${fm(it.w)}" height="${fm(Math.min(.28,it.d*.3))}" fill="#000" fill-opacity=".28" pointer-events="none"/>`;break;
  case 'truck':s+=R(c,.85,'#fff')+`<rect x="${fm(-hw)}" y="${fm(-hd)}" width="${fm(it.w)}" height="${fm(Math.min(1.4,it.d/3))}" fill="#000" fill-opacity=".3"/>`;break;
  case 'mark':s+=R(c,.22,c,fm(px*1.8),dash);break;
  case 'park':s+=R('url(#hatch)',1,c,fm(px*1.6))+R(c,.1,'none',0);break;
  case 'path':s+=R(c,.38,'none',0);break;
  case 'walk':{const P=it.pts||[],ww=it.ww||1.2,dd='M'+P.map(p=>fm(p[0])+' '+fm(p[1])).join('L');
   s+=`<path d="${dd}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="${fm(Math.max(ww,14*px))}" stroke-linejoin="miter" stroke-linecap="square"/><path d="${dd}" fill="none" stroke="${bad?'#ff4d6d':'#5a4630'}" stroke-width="${fm(ww)}" stroke-linejoin="miter" stroke-linecap="square"/><path d="${dd}" fill="none" stroke="${c}" stroke-width="${fm(Math.max(ww-3*px,ww*.82))}" stroke-linejoin="miter" stroke-linecap="square"/><path d="${dd}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="${fm(ww*.8)}" stroke-dasharray="${fm(.06)} ${fm(.54)}" stroke-linejoin="miter"/>`;
   const show=dimMode!=='none'&&!(it.dim&&it.dim.on===0),fl=flipOf(it.rot);
   if(show)for(let i=0;i<P.length-1;i++){const p=P[i],q=P[i+1],L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L/px<48&&dimMode!=='all')continue;
    let a=Math.atan2(q[1]-p[1],q[0]-p[0])/deg;const wa=((a+it.rot+cam.r)%360+360)%360;const fl=wa>90&&wa<=270;if(fl)a+=180;const f=11*px,ux=(q[0]-p[0])/L,uy=(q[1]-p[1])/L,o=ww/2+f*.9;
    s+=`<text transform="translate(${fm((p[0]+q[0])/2-uy*o*(fl?-1:1))} ${fm((p[1]+q[1])/2+ux*o*(fl?-1:1))}) rotate(${fm(a)})" y="${fm(f*.36)}" font-size="${fm(f)}" text-anchor="middle" fill="#ffd9a0" stroke="#0d0820" stroke-width="${fm(3*px)}" paint-order="stroke" font-weight="800" pointer-events="none">${fmtL(L)}</text>`;}
   break;}
  case 'people':{s+=R('#000',0,'none',0);const sp=pplSpots(it);for(const[x,y]of sp)s+=`<ellipse cx="${fm(x)}" cy="${fm(y)}" rx=".22" ry=".13" fill="${c}" stroke="#0d0820" stroke-width=".02"/><circle cx="${fm(x)}" cy="${fm(y)}" r=".1" fill="#e8b98f" stroke="#0d0820" stroke-width=".02"/>`;break;}
  case 'tree':{const r=Math.min(hw,hd);s+=`<circle r="${fm(r)}" fill="${c}" fill-opacity=".88" stroke="#1d3d1a" stroke-width="${sw}"/><circle cx="${fm(-r*.22)}" cy="${fm(-r*.22)}" r="${fm(r*.55)}" fill="#fff" fill-opacity=".13" pointer-events="none"/><circle r="${fm(Math.max(.12,r*.09))}" fill="#5a3d22" pointer-events="none"/>`;break;}
  case 'bldg':case 'lot':{const P=polyL(it),dd='M'+P.map(p=>fm(p[0])+' '+fm(p[1])).join('L')+'Z';
   s+=k==='bldg'?`<path d="${dd}" fill="${c}" fill-opacity=".92" stroke="#3a3348" stroke-width="${fm(px*1.6)}" stroke-linejoin="round"/>`:`<path d="${dd}" fill="url(#hatch)" stroke="${c}" stroke-width="${fm(px*1.4)}"/><path d="${dd}" fill="${c}" fill-opacity=".22" pointer-events="none"/>`;break;}
  case 'road':{const P=polyL(it),ww=it.ww||6,dd='M'+P.map(p=>fm(p[0])+' '+fm(p[1])).join('L');
   s+=`<path d="${dd}" fill="none" stroke="${c}" stroke-opacity=".9" stroke-width="${fm(ww)}" stroke-linejoin="round"/>`+(ww>=5?`<path d="${dd}" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="${fm(Math.max(.12,ww*.025))}" stroke-dasharray="3 3" pointer-events="none"/>`:'');break;}
  case 'pole':s+=R('#000',0,'none',0)+`<circle r="${fm(Math.max(hw,3*px))}" fill="${c}" stroke="#fff" stroke-width="${sw}"/>`;break;
  case 'gate':s+=R(c,.3,c,fm(px*2))+`<path d="M${fm(-hw*.35)} ${fm(-hd)}L0 ${fm(hd)}L${fm(hw*.35)} ${fm(-hd)}Z" fill="${c}"/>`;break;
  case 'fence':s+=`<rect x="${fm(-hw)}" y="${fm(-Math.max(hd,5*px))}" width="${fm(it.w)}" height="${fm(Math.max(it.d,10*px))}" fill="#000" fill-opacity="0"/>`+R(c,1,'none',0);break;
  case 'label':s+=R('#000',0,ro?'none':'rgba(255,255,255,.18)',sw,dash);break;
  case 'pin':{const r=Math.min(hw,hd);s+=R('#000',0,'none',0)+`<circle r="${fm(r)}" fill="${c}" stroke="#fff" stroke-width="${fm(Math.max(px*2,.06))}"/><circle r="${fm(r*.42)}" fill="none" stroke="#fff" stroke-width="${fm(r*.14)}"/>`;break;}
  default:s+=R(c,.9,'#fff');
 }
 if(bad)s+=R('none',0,'#ff4d5e',fm(2.2*px),dash);
 if(k!=='walk'||it.n)s+=k==='walk'?'':itemText(it,px,k,c);
 return s+'</g>';
}
function itemText(it,px,k,c){
 const name=nameOf(it);if(D(it).sym&&!it.n)return'';if(k==='arrow'&&!it.n)return'';
 if(k==='zone'){const P=polyL(it),A=polyArea(P),c0=polyCentre(P),f=12*px,t1=(it.n?it.n+' · ':'')+'⬠ '+fmtA(A),w=t1.length*f*.6+f;
  return`<g transform="translate(${fm(c0[0])} ${fm(c0[1])}) rotate(${fm(-it.rot-cam.r)})" pointer-events="none"><rect x="${fm(-w/2)}" y="${fm(-f*.9)}" width="${fm(w)}" height="${fm(f*1.8)}" rx="${fm(f*.45)}" fill="#07040f" fill-opacity=".82" stroke="${c}" stroke-width="${fm(px*1.2)}"/><text y="${fm(f*.36)}" font-size="${fm(f)}" text-anchor="middle" fill="${c}" font-weight="800">${esc(t1)}</text></g>`;}
 if(k==='label'){const f=it.d*.62,fl=flipOf(it.rot);return`<text transform="rotate(${fl})" font-size="${fm(f)}" text-anchor="middle" dominant-baseline="central" fill="${c}" font-weight="800" pointer-events="none">${esc(name)}</text>`;}
 if(k==='pin'){const f=11*px,r=Math.min(it.w,it.d)/2;return`<text transform="rotate(${-it.rot-cam.r})" y="${fm(r+f*1.25)}" font-size="${fm(f)}" text-anchor="middle" fill="#fff" font-weight="700" pointer-events="none" paint-order="stroke" stroke="#07040f" stroke-width="${fm(3*px)}">${esc(name)}</text>`;}
 if(k==='pole'||k==='fence'||k==='tree'||k==='road'||k==='lot')return'';if(k==='bldg'&&!it.n)return'';
 const size=fmtWD(it.w,it.d),opaque=['arabian','pagoda','canopy','table','round','counter','box','truck','stage'].includes(k);
 const tc=opaque&&lum(c)>.62?'#1a1030':'#fff';
 if(isHost(it)&&kids(it).length){const f=12*px,txt=name+' · '+size,w=txt.length*f*.56+f*1.2,fl=flipOf(it.rot),y=(fl?-1:1)*(it.d/2+f*1.3),tp=it.tag||[0,y],mv=!RO();
  return`<g transform="translate(${fm(tp[0])} ${fm(tp[1])}) rotate(${fl})" ${mv?`data-tag="${it.id}" data-ty="${fm(y)}" style="cursor:grab"`:'pointer-events="none"'}><title>${LANG==='en'?'Drag to move this tag (double-click: back to its place)':'Seret untuk alih tag ini (klik dua kali: balik ke tempat asal)'}</title><rect x="${fm(-w/2)}" y="${fm(-f*.85)}" width="${fm(w)}" height="${fm(f*1.7)}" rx="${fm(f*.45)}" fill="#07040f" fill-opacity=".85" stroke="${c}" stroke-width="${fm(px)}"/><text y="${fm(f*.36)}" font-size="${fm(f)}" text-anchor="middle" fill="#fff" font-weight="700">${esc(txt)}</text></g>`;}
 const vert=it.d>it.w*1.3,L=vert?it.d:it.w,C=vert?it.w:it.d;let r=vert?-90:0;r+=flipOf(it.rot+r);
 let f=12*px;const need=(s,ff)=>s.length*ff*.56;
 while(need(name,f)>L*.92&&f>7.5*px)f*=.9;
 if(need(name,f)>L*.92||f*1.25>C)return'';
 const two=k!=='bldg'&&C>f*2.9&&need(size,f*.85)<=L*.92;
 return`<g transform="rotate(${r})" pointer-events="none"><text y="${fm(two?-f*.12:f*.36)}" font-size="${fm(f)}" text-anchor="middle" font-weight="700" fill="${tc}">${esc(name)}</text>${two?`<text y="${fm(f*1.02)}" font-size="${fm(f*.85)}" text-anchor="middle" fill="${tc}" fill-opacity=".8">${esc(size)}</text>`:''}</g>`;
}
/* size lines: o = {cx,cy,w,d,rot,a,b,col,ot,oid,px,sa,sb,pre} */
function dimLine(o){
 const{px}=o,hw=o.w/2,hd=o.d/2,tk=4*px,sw=fm(1.2*px),f=11*px;let s=`<g transform="translate(${fm(o.cx)} ${fm(o.cy)}) rotate(${fm(o.rot)})">`;
 const lab=(txt,x,y,r)=>{const w=txt.length*f*.58+f*.9;return`<g transform="translate(${fm(x)} ${fm(y)}) rotate(${r})" pointer-events="none"><rect x="${fm(-w/2)}" y="${fm(-f*.78)}" width="${fm(w)}" height="${fm(f*1.56)}" rx="${fm(f*.35)}" fill="#07040f" fill-opacity=".88"/><text y="${fm(f*.36)}" font-size="${fm(f)}" text-anchor="middle" fill="${o.col}" font-weight="700">${esc(txt)}</text></g>`;};
 if(o.sa){const off=o.a??o.def,y=-hd-off,sg=off>=0?1:-1,ye=y-sg*tk;
  s+=`<path d="M${fm(-hw)} ${fm(-hd)}V${fm(ye)}M${fm(hw)} ${fm(-hd)}V${fm(ye)}" stroke="${o.col}" stroke-opacity=".5" stroke-width="${sw}"/>`;
  s+=`<path d="M${fm(-hw)} ${fm(y)}H${fm(hw)}M${fm(-hw-tk)} ${fm(y+tk)}L${fm(-hw+tk)} ${fm(y-tk)}M${fm(hw-tk)} ${fm(y+tk)}L${fm(hw+tk)} ${fm(y-tk)}" stroke="${o.col}" stroke-width="${sw}"/>`;
  s+=lab((o.pre||'')+fmtL(o.w),0,y,flipOf(o.rot));
  s+=`<path d="M${fm(-hw)} ${fm(y)}H${fm(hw)}" stroke="#000" stroke-opacity="0" stroke-width="${fm(14*px)}" data-dim="a" data-ot="${o.ot}" data-oid="${o.oid}" style="cursor:row-resize"/>`;}
 if(o.sb){const off=o.b??o.def,x=-hw-off,sg=off>=0?1:-1,xe=x-sg*tk;
  s+=`<path d="M${fm(-hw)} ${fm(-hd)}H${fm(xe)}M${fm(-hw)} ${fm(hd)}H${fm(xe)}" stroke="${o.col}" stroke-opacity=".5" stroke-width="${sw}"/>`;
  s+=`<path d="M${fm(x)} ${fm(-hd)}V${fm(hd)}M${fm(x-tk)} ${fm(-hd+tk)}L${fm(x+tk)} ${fm(-hd-tk)}M${fm(x-tk)} ${fm(hd+tk)}L${fm(x+tk)} ${fm(hd-tk)}" stroke="${o.col}" stroke-width="${sw}"/>`;
  s+=lab((o.pre||'')+fmtL(o.d),x,0,-90+flipOf(o.rot-90));
  s+=`<path d="M${fm(x)} ${fm(-hd)}V${fm(hd)}" stroke="#000" stroke-opacity="0" stroke-width="${fm(14*px)}" data-dim="b" data-ot="${o.ot}" data-oid="${o.oid}" style="cursor:col-resize"/>`;}
 return s+'</g>';
}
function dimsSvg(sc){
 if(dimMode==='none')return'';const px=1/sc;return dimSpecs(sc,18*px,44*px).map(o=>dimLine({...o,px})).join('');}
/* which size lines to show: sc = screen pixels per metre (3D passes a fixed value), defI/defG = default gap for items/groups in metres */
function dimSpecs(sc,defI,defG){
 if(dimMode==='none')return[];const MIN=44,all=dimMode==='all';const g=[];
 const its=st.items.filter(it=>shown(it)&&!['label','pin','walk'].includes(K(it))&&!(it.dim&&it.dim.on===0));
 const bx=new Map(its.map(it=>[it.id,aabb(it)]));
 const same=(a,b)=>Math.abs(a-b)<.02;
 for(const it of its){
  let sa=all||it.w*sc>=MIN,sb=all||it.d*sc>=MIN;
  if(!all&&(sa||sb)){const a=bx.get(it.id);
   // a row of the same boxes shows one depth line (first box) and one width line per box (top row only)
   for(const o of its){if(o===it||!same(o.rot,it.rot)||o.p!==it.p)continue;const b=bx.get(o.id);
    if(sb&&it.dim?.b==null&&same(o.d,it.d)&&same(b.y0,a.y0)&&same(b.x1,a.x0))sb=false;
    if(sa&&it.dim?.a==null&&same(o.w,it.w)&&same(b.x0,a.x0)&&same(b.y1,a.y0))sa=false;}}
  if(!sa&&!sb)continue;
  g.push({cx:it.x,cy:it.y,w:it.w,d:it.d,rot:it.rot,a:it.dim?.a,b:it.dim?.b,def:defI,col:'#7df3ff',ot:'i',oid:it.id,sa,sb});}
 for(const gr of st.groups){if(gr.dim&&gr.dim.on===0)continue;const m=gr.ids.map(byId).filter(Boolean);if(m.length<2)continue;
  const F=groupFrame(m),w=F.w,d=F.d;
  g.push({cx:F.cx,cy:F.cy,w,d,rot:F.rot,a:gr.dim?.a,b:gr.dim?.b,def:defG,col:'#ff7ac8',ot:'g',oid:gr.id,sa:all||w*sc>=MIN,sb:all||d*sc>=MIN,pre:t('total')+' '});}
 return g;}
/* move a size line to world point w (used by 2D and 3D) */
function dimSet(ot,oid,which,w){
 if(ot==='i'){const it=byId(oid);if(!it)return;const[lx,ly]=toL(it,w[0],w[1]);it.dim=it.dim||{on:1};if(which==='a')it.dim.a=fm(-ly-it.d/2);else it.dim.b=fm(-lx-it.w/2);}
 else{const g=st.groups.find(x=>x.id===oid);if(!g)return;const F=groupFrame(g.ids.map(byId).filter(Boolean));if(!F)return;const[lx,ly]=toL({x:F.cx,y:F.cy,rot:F.rot},w[0],w[1]);g.dim=g.dim||{on:1};if(which==='a')g.dim.a=fm(-ly-F.d/2);else g.dim.b=fm(-lx-F.w/2);}}
function gapSvg(px){
 if(!drag||drag.m!=='move'||!drag.changed)return'';
 const mv=new Set(drag.recs.map(r=>r.it.id)),box=unionBox(drag.movers.map(aabb)),p0=drag.movers[0];
 let cont=null;const host=p0.p&&byId(p0.p);if(host)cont=aabb(host);
 const oth=st.items.filter(i=>!mv.has(i.id)&&i!==host&&!['label'].includes(K(i))).map(aabb).filter(o=>!(o.x0<=box.x0&&o.x1>=box.x1&&o.y0<=box.y0&&o.y1>=box.y1));
 const ovY=o=>Math.min(o.y1,box.y1)-Math.max(o.y0,box.y0)>.01,ovX=o=>Math.min(o.x1,box.x1)-Math.max(o.x0,box.x0)>.01;
 const pick=(cands,f)=>{let best=null;for(const o of cands){const g=f(o);if(g>=-.001&&(best===null||g<best.g))best={g,o};}return best;};
 const L=pick(oth.filter(o=>o.x1<=box.x0+.01&&ovY(o)),o=>box.x0-o.x1),Rr=pick(oth.filter(o=>o.x0>=box.x1-.01&&ovY(o)),o=>o.x0-box.x1);
 const T=pick(oth.filter(o=>o.y1<=box.y0+.01&&ovX(o)),o=>box.y0-o.y1),B=pick(oth.filter(o=>o.y0>=box.y1-.01&&ovX(o)),o=>o.y0-box.y1);
 const my=(box.y0+box.y1)/2,mx=(box.x0+box.x1)/2,col='#ff7ac8',f=11*px;let g='';
 const line=(x1,y1,x2,y2,v)=>{if(v<.01||v>80)return'';const tx=(x1+x2)/2,ty=(y1+y2)/2,txt=fmtL(v),w=txt.length*f*.58+f*.8;
  return`<path d="M${fm(x1)} ${fm(y1)}L${fm(x2)} ${fm(y2)}" stroke="${col}" stroke-width="${fm(1.3*px)}" stroke-dasharray="${fm(4*px)} ${fm(3*px)}"/><rect x="${fm(tx-w/2)}" y="${fm(ty-f*.78)}" width="${fm(w)}" height="${fm(f*1.56)}" rx="${fm(f*.35)}" fill="${col}"/><text x="${fm(tx)}" y="${fm(ty+f*.36)}" font-size="${fm(f)}" text-anchor="middle" fill="#fff" font-weight="800">${txt}</text>`;};
 g+=L?line(L.o.x1,my,box.x0,my,L.g):(cont?line(cont.x0,my,box.x0,my,box.x0-cont.x0):'');
 g+=Rr?line(box.x1,my,Rr.o.x0,my,Rr.g):(cont?line(box.x1,my,cont.x1,my,cont.x1-box.x1):'');
 g+=T?line(mx,T.o.y1,mx,box.y0,T.g):(cont?line(mx,cont.y0,mx,box.y0,box.y0-cont.y0):'');
 g+=B?line(mx,box.y1,mx,B.o.y0,B.g):(cont?line(mx,box.y1,mx,cont.y1,cont.y1-box.y1):'');
 return`<g pointer-events="none">${g}</g>`;}
function selSvg(px){
 let g='';const one=sel.size===1&&!selG?byId([...sel][0]):null;
 for(const id of sel){const it=byId(id);if(!it)continue;const p=3*px;
  g+=`<g transform="translate(${fm(it.x)} ${fm(it.y)}) rotate(${fm(it.rot)})" pointer-events="none"><rect x="${fm(-it.w/2-p)}" y="${fm(-it.d/2-p)}" width="${fm(it.w+2*p)}" height="${fm(it.d+2*p)}" fill="none" stroke="#22d3ee" stroke-width="${fm(1.6*px)}" stroke-dasharray="${fm(5*px)} ${fm(3*px)}"/></g>`;}
 if(selG){const gr=st.groups.find(x=>x.id===selG);const F=gr&&groupFrame(gr.ids.map(byId).filter(Boolean));if(F){const p=7*px;g+=`<rect x="${fm(-F.w/2-p)}" y="${fm(-F.d/2-p)}" width="${fm(F.w+2*p)}" height="${fm(F.d+2*p)}" transform="translate(${fm(F.cx)} ${fm(F.cy)}) rotate(${fm(F.rot)})" fill="none" stroke="#ff7ac8" stroke-width="${fm(1.8*px)}" stroke-dasharray="${fm(8*px)} ${fm(4*px)}" pointer-events="none"/>`;}}
 if(!one&&sel.size>1&&!RO()&&!(drag&&drag.m==='move')){const ms=topMovers(selItems());if(ms.length){
  if(drag&&drag.m==='mrot'){const c=drag.c;g+=`<circle cx="${fm(c[0])}" cy="${fm(c[1])}" r="${fm(4*px)}" fill="#22d3ee" pointer-events="none"/><text x="${fm(c[0])}" y="${fm(c[1]-10*px)}" font-size="${fm(13*px)}" text-anchor="middle" fill="#fff" font-weight="800" stroke="#0d0820" stroke-width="${fm(3*px)}" paint-order="stroke" pointer-events="none" transform="rotate(${fm(-cam.r)} ${fm(c[0])} ${fm(c[1])})">${fm(drag.a)}°</text>`;}
  else{const B=vBounds(ms.flatMap(corners)),p=8*px,rl=30*px,P=[[B.x0-p,B.y0-p],[B.x1+p,B.y0-p],[B.x1+p,B.y1+p],[B.x0-p,B.y1+p]].map(fromV),t0=fromV([(B.x0+B.x1)/2,B.y0-p]),hp=fromV([(B.x0+B.x1)/2,B.y0-p-rl]);
   g+=`<path d="M${P.map(q=>fm(q[0])+' '+fm(q[1])).join('L')}Z" fill="none" stroke="#22d3ee" stroke-opacity=".5" stroke-width="${fm(px)}" pointer-events="none"/><path d="M${fm(t0[0])} ${fm(t0[1])}L${fm(hp[0])} ${fm(hp[1])}" stroke="#22d3ee" stroke-width="${fm(1.4*px)}" pointer-events="none"/><circle cx="${fm(hp[0])}" cy="${fm(hp[1])}" r="${fm(9*px)}" fill="#fff" stroke="#22d3ee" stroke-width="${fm(2*px)}" data-h="mrot" style="cursor:grab"/><text x="${fm(hp[0])}" y="${fm(hp[1]+4*px)}" font-size="${fm(11*px)}" text-anchor="middle" fill="#0b7285" font-weight="800" pointer-events="none">⟳</text>`;}}}
 if(one&&drag&&drag.m==='rot'){const f=14*px;g+=`<text x="${fm(one.x)}" y="${fm(one.y+f*.35)}" font-size="${fm(f)}" text-anchor="middle" fill="#fff" stroke="#0d0820" stroke-width="${fm(3*px)}" paint-order="stroke" font-weight="800" pointer-events="none">${fm(one.rot)}°</text>`;}
 if(one&&!RO()&&K(one)==='marquee'&&mqOpt(one).sw){let q='';for(const p of mqPanels(one))q+=`<path d="M${fm(p.a[0])} ${fm(p.a[1])}L${fm(p.b[0])} ${fm(p.b[1])}" stroke="${p.door?'#ff9a3d':p.open?'#9aa3b2':'#22d3ee'}" stroke-opacity=".35" stroke-width="${fm(12*px)}" data-h="wall" data-p="${p.k}" style="cursor:pointer"><title>${LANG==='en'?(p.door?'Door: tap to make it empty':p.open?'Empty: tap to make it a wall':'Wall: tap to make it a door'):(p.door?'Pintu: ketik untuk jadi kosong':p.open?'Kosong: ketik untuk jadi dinding':'Dinding: ketik untuk jadi pintu')}</title></path>`;
  g+=`<g transform="translate(${fm(one.x)} ${fm(one.y)}) rotate(${fm(one.rot)})">${q}</g>`;}
 if(one&&!RO()&&isWalk(one)){const P=walkWorld(one),r=7*px,ww=one.ww||1.2;
  for(let i=0;i<P.length-1;i++){const p=P[i],q=P[i+1],L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L/px<40)continue;g+=`<rect x="${fm((p[0]+q[0])/2-r*.8)}" y="${fm((p[1]+q[1])/2-r*.8)}" width="${fm(r*1.6)}" height="${fm(r*1.6)}" rx="${fm(r*.3)}" fill="#ff9a3d" stroke="#fff" stroke-width="${fm(1.5*px)}" data-h="wseg" data-i="${i}" style="cursor:move"/>`;}
  P.forEach((p,i)=>{g+=`<circle cx="${fm(p[0])}" cy="${fm(p[1])}" r="${fm(r)}" fill="#fff" stroke="#ff9a3d" stroke-width="${fm(2.2*px)}" data-h="wpt" data-i="${i}" style="cursor:grab"/>`;});
  const arrow=(i,j)=>{const p=P[i],q=P[j],L=Math.hypot(p[0]-q[0],p[1]-q[1])||1,ux=(p[0]-q[0])/L,uy=(p[1]-q[1])/L,o=ww/2+16*px,cx=p[0]+ux*o,cy=p[1]+uy*o,s=11*px,nx=-uy,ny=ux;
   g+=`<path d="M${fm(cx+ux*s)} ${fm(cy+uy*s)}L${fm(cx-ux*s*.6+nx*s*.85)} ${fm(cy-uy*s*.6+ny*s*.85)}L${fm(cx-ux*s*.6-nx*s*.85)} ${fm(cy-uy*s*.6-ny*s*.85)}Z" fill="#ff9a3d" stroke="#fff" stroke-width="${fm(1.5*px)}" data-h="wext" data-i="${i}" style="cursor:crosshair"><title>${LANG==='en'?'Pull to build more walkway':'Tarik untuk sambung laluan'}</title></path>`;};
  arrow(0,1);arrow(P.length-1,P.length-2);
  const hd=one.d/2,rl=26*px,h=10*px;g+=`<g transform="translate(${fm(one.x)} ${fm(one.y)}) rotate(${fm(one.rot)})"><path d="M0 ${fm(-hd)}V${fm(-hd-rl)}" stroke="#22d3ee" stroke-width="${fm(1.4*px)}" pointer-events="none"/><circle cx="0" cy="${fm(-hd-rl)}" r="${fm(h*.7)}" fill="#fff" stroke="#22d3ee" stroke-width="${fm(2*px)}" data-h="rot" style="cursor:grab"/></g>`;}
 else if(one&&!RO()){const hw=one.w/2,hd=one.d/2,h=10*px,rl=26*px;
  g+=`<g transform="translate(${fm(one.x)} ${fm(one.y)}) rotate(${fm(one.rot)})"><path d="M0 ${fm(-hd)}V${fm(-hd-rl)}" stroke="#22d3ee" stroke-width="${fm(1.4*px)}" pointer-events="none"/><circle cx="0" cy="${fm(-hd-rl)}" r="${fm(h*.7)}" fill="#fff" stroke="#22d3ee" stroke-width="${fm(2*px)}" data-h="rot" style="cursor:grab"/><rect x="${fm(hw-h/2)}" y="${fm(hd-h/2)}" width="${fm(h)}" height="${fm(h)}" fill="#fff" stroke="#22d3ee" stroke-width="${fm(2*px)}" data-h="size" style="cursor:nwse-resize"/></g>`;}
 return g;}
function viewRect(){const{W,H}=stageSize(),b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};for(const[sx,sy]of[[-W/2,-H/2],[W/2,-H/2],[W/2,H/2],[-W/2,H/2]]){const[u,v]=unrot(sx,sy);const x=cam.x+u/cam.s,y=cam.y+v/cam.s;b.x0=Math.min(b.x0,x);b.y0=Math.min(b.y0,y);b.x1=Math.max(b.x1,x);b.y1=Math.max(b.y1,y);}return b;}
function workArea(pad){let its=st.items.filter(i=>i.src!=='map');if(!its.length&&!st.items.length)its=[];let b;if(its.length)b=unionBox(its.map(aabb));else{const F=st.field;b={x0:0,y0:0,x1:F.w,y1:F.d};}const p=pad??0;return{x0:b.x0-p,y0:b.y0-p,x1:b.x1+p,y1:b.y1+p};}
function scene(sc,live,vb){
 const px=1/sc,F=st.field,base=UNIT==='ft'?1/FT:1,U=st.under;let g='';
 g+=`<defs><pattern id="gm" width="${fm(base)}" height="${fm(base)}" patternUnits="userSpaceOnUse"><path d="M${fm(base)} 0H0V${fm(base)}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="${fm(px)}"/></pattern><pattern id="gM" width="${fm(base*10)}" height="${fm(base*10)}" patternUnits="userSpaceOnUse"><path d="M${fm(base*10)} 0H0V${fm(base*10)}" fill="none" stroke="rgba(255,255,255,.26)" stroke-width="${fm(px*1.2)}"/></pattern><pattern id="plank" width="0.6" height="100" patternUnits="userSpaceOnUse"><path d="M0 0V100" stroke="rgba(90,70,48,.35)" stroke-width=".03"/></pattern><pattern id="hatch" width="1.2" height="1.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V1.2" stroke="rgba(220,225,240,.42)" stroke-width=".35"/></pattern></defs>`;
 if(U&&U.src){const h=U.w/U.ar,cx=U.x+U.w/2,cy=U.y+h/2,mv=live&&!U.lock&&!RO();
  g+=`<image href="${U.src}" x="${fm(U.x)}" y="${fm(U.y)}" width="${fm(U.w)}" height="${fm(h)}" preserveAspectRatio="none" opacity="${U.op}" transform="rotate(${U.rot||0} ${fm(cx)} ${fm(cy)})"${mv?' data-under="1" style="cursor:move"':' pointer-events="none"'}/>`;
  if(mv)g+=`<rect x="${fm(U.x)}" y="${fm(U.y)}" width="${fm(U.w)}" height="${fm(h)}" fill="none" stroke="#ffd166" stroke-width="${fm(2*px)}" stroke-dasharray="${fm(8*px)} ${fm(4*px)}" transform="rotate(${U.rot||0} ${fm(cx)} ${fm(cy)})" pointer-events="none"/>`;}
 {const R=vb||viewRect(),gx0=Math.floor(R.x0/(base*10))*base*10,gy0=Math.floor(R.y0/(base*10))*base*10,gw=R.x1-gx0,gh=R.y1-gy0,mp=mapOn()||(U&&U.src);
  g+=`<g pointer-events="none">`;if(base*sc>=6)g+=`<rect x="${fm(gx0)}" y="${fm(gy0)}" width="${fm(gw)}" height="${fm(gh)}" fill="url(#gm)"/>`;
  g+=`<rect x="${fm(gx0)}" y="${fm(gy0)}" width="${fm(gw)}" height="${fm(gh)}" fill="url(#gM)" opacity="${mp?.6:1}"/></g>`;}
 const bad=findBad(),ord=st.items.filter(shown).map((it,i)=>[layer(it),i,it]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 for(const o of ord)g+=drawItem(o[2],px,bad.has(o[2].id));
 g+=dimsSvg(sc)+pinsSvg(px);
 if(live){g+=gapSvg(px)+selSvg(px)+toolSvg(px);
  if(drag&&drag.m==='grab')g+=grabSvg(px);
  if(drag&&drag.m==='box'){const B=vBounds([drag.a,drag.b]),P=[[B.x0,B.y0],[B.x1,B.y0],[B.x1,B.y1],[B.x0,B.y1]].map(fromV);g+=`<path d="M${P.map(q=>fm(q[0])+' '+fm(q[1])).join('L')}Z" fill="rgba(34,211,238,.1)" stroke="#22d3ee" stroke-width="${fm(px)}" pointer-events="none"/>`;}
  if(cal)for(const p of cal.pts)g+=`<circle cx="${fm(p[0])}" cy="${fm(p[1])}" r="${fm(6*px)}" fill="#ffd166" stroke="#000" stroke-width="${fm(px)}" pointer-events="none"/>`;}
 return g;}
function stageSize(){const r=svg.getBoundingClientRect();return{W:r.width||800,H:r.height||600,L:r.left,T:r.top};}
function render(){const{W,H}=stageSize();svg.setAttribute('viewBox',`${fm(cam.x-W/2/cam.s)} ${fm(cam.y-H/2/cam.s)} ${fm(W/cam.s)} ${fm(H/cam.s)}`);$('viewG').setAttribute('transform',cam.r?`rotate(${fm(cam.r)} ${fm(cam.x)} ${fm(cam.y)})`:'');$('mainG').innerHTML=scene(cam.s,true);drawMap();
 $('needle').style.transform=`rotate(${-cam.r}deg)`;$('vrDeg').textContent=Math.round(((cam.r%360)+360)%360)+'°';$('compass').classList.toggle('on',!!cam.r);
 $('zPct').textContent=Math.round(cam.s/8*100)+'%';
 const target=110/cam.s,unitM=UNIT==='ft'?1/FT:1;let v=1;for(const n of[1,2,5,10,20,50,100,200,500,1000]){if(n*unitM<=target)v=n;}
 $('scale').querySelector('i').style.width=fm(v*unitM*cam.s)+'px';$('scale').querySelector('span').textContent=v+' '+uName();}
function fitField(){const{W,H}=stageSize(),b=workArea(),w=Math.max(b.x1-b.x0,8),d=Math.max(b.y1-b.y0,6);cam.s=clamp(Math.min(W/(w*1.15+8),H/(d*1.15+10)),.3,400);cam.x=(b.x0+b.x1)/2;cam.y=(b.y0+b.y1)/2;render();}
function worldOf(e){const{W,H,L,T}=stageSize(),[u,v]=unrot(e.clientX-L-W/2,e.clientY-T-H/2);return[cam.x+u/cam.s,cam.y+v/cam.s];}
function zoomAt(f,cx,cy){const{W,H,L,T}=stageSize(),[u,v]=unrot(cx-L-W/2,cy-T-H/2),wx=cam.x+u/cam.s,wy=cam.y+v/cam.s;cam.s=clamp(cam.s*f,.3,400);cam.x=wx-u/cam.s;cam.y=wy-v/cam.s;render();}
function turnView(a,abs){cam.r=abs?a:cam.r+a;cam.r=((cam.r%360)+540)%360-180;render();}

/* ================= history + saving ================= */
const snap=()=>JSON.stringify({name:st.name,field:st.field,items:st.items,groups:st.groups,lib:st.lib,geo:st.geo||null,s360:st.s360||null,mapOrig:st.mapOrig||null});
function push(pre){hist.push(pre||snap());if(hist.length>100)hist.shift();redoS=[];}
function restore(s){const o=JSON.parse(s);Object.assign(st,o);sel=new Set([...sel].filter(id=>byId(id)));if(selG&&!st.groups.find(g=>g.id===selG))selG=null;}
function undo(){if(RO()||!hist.length)return;redoS.push(snap());restore(hist.pop());changed();}
function redo(){if(RO()||!redoS.length)return;hist.push(snap());restore(redoS.pop());changed();}
let saveT=null,saving=false,pendingSave=false;
function changed(){render();renderPanel();renderCount();upd3D();if(!RO()){pendingSave=true;setStatus(t('saving'),'');clearTimeout(saveT);saveT=setTimeout(saveNow,1200);}}
function setStatus(txt,cls){const s=$('status');s.textContent=txt;s.className='status '+(cls||'');}
function idx(){try{return JSON.parse(localStorage.getItem('fp_idx')||'[]');}catch(e){return[];}}
function setIdx(a){localStorage.setItem('fp_idx',JSON.stringify(a));}
function saveLocal(){
 try{localStorage.setItem('fp_p_'+pid,JSON.stringify(st));}catch(e){toast('⚠ '+(LANG==='en'?'This device is full, the plan was not saved here':'Ruang peranti penuh, pelan tidak disimpan di sini'));}
 const a=idx().filter(x=>x.pid!==pid);a.unshift({pid,name:st.name,updated:Date.now(),cloud:cloud?{id:cloud.id,key:cloud.key,role:cloud.role}:null});setIdx(a.slice(0,60));localStorage.setItem('fp_cur',pid);}
async function saveNow(){
 clearTimeout(saveT);if(RO())return;saveLocal();
 if(!cloud){pendingSave=false;setStatus('✓ '+t('localOnly'),'ok');return;}
 if(saving){saveT=setTimeout(saveNow,800);return;}
 saving=true;pendingSave=false;
 try{const r=await Cloud.save(cloud.id,cloud.key,st.name,st);stamp=r;setStatus('✓ '+t('saved'),'ok');}
 catch(e){pendingSave=true;setStatus(e.code==='no_access'?'⚠ '+t('noAccess'):'⚠ '+t('offline'),'bad');}
 saving=false;}
setInterval(async()=>{ // pick up other people's changes
 if(!cloud||document.hidden||pendingSave||saving||drag)return;
 try{const s=await Cloud.stamp(cloud.id,cloud.key);if(stamp&&s&&s!==stamp&&new Date(s)>new Date(stamp)){const r=await Cloud.get(cloud.id,cloud.key);if(pendingSave||drag)return;loadData(r.data);stamp=r.updated_at;saveLocal();render();renderPanel();renderCount();renderPal();upd3D();toast(t('remoteNew'));}}catch(e){}
},10000);
function loadData(d){const n=newPlan();st=Object.assign(n,d||{});st.items=(st.items||[]).filter(i=>i&&i.id);st.groups=(st.groups||[]).filter(g=>g&&g.ids);st.lib=st.lib||[];
 for(const it of st.items){it.dim=it.dim||{on:1};it.rot=+it.rot||0;}
 sel=new Set([...sel].filter(id=>byId(id)));}

/* ================= edit actions ================= */
function nextName(pre){let m=0;const re=new RegExp('^'+pre+'(\\d+)$');for(const it of st.items){const r=re.exec(it.n||'');if(r)m=Math.max(m,+r[1]);}return pre+(m+1);}
function snapPos(it){if(!snapOn)return;const g=snapStep(),a=viewTh()!=null?th90(viewTh()):0,b=fbox(it,a);let dx=Math.round(b.x0/g)*g-b.x0,dy=Math.round(b.y0/g)*g-b.y0;if(a)[dx,dy]=rotXY(dx,dy,a);it.x+=dx;it.y+=dy;}
function adopt(h){for(const it of st.items){if(it===h||isHost(it)||it.p||it.src==='map'||groupOf(it.id))continue;if(inside(h,it.x,it.y))it.p=h.id;}}
function reparent(it){if(isHost(it))return;if(it.src==='map'){it.p=null;return;}const h=hostAt(it.x,it.y,it);it.p=h?h.id:null;}
function placeLayout(key,cx,cy){
 const L=layoutItems(key);if(!L.length)return;push();const made=[];
 for(const s of L){const d=CATALOG[s.t];const it={id:uid(),t:s.t,n:s.n||'',x:fm(cx+s.x),y:fm(cy+s.y),w:s.w,d:s.d,rot:s.rot||0,col:s.col||d.col,p:null,dim:{on:1}};
  for(const k of['sw','plat','dr','op','h'])if(s[k]!=null)it[k]=Array.isArray(s[k])?[...s[k]]:s[k];
  if(!s.n&&d.auto)it.n=nextName(d.auto);if(['chr','tbr'].includes(s.t)||s.nod)it.dim={on:0};st.items.push(it);made.push(it);}
 for(const it of made)if(!isHost(it))reparent(it);
 const top=made.filter(i=>!i.p),g={id:uid(),n:nm((Object.values(CATALOG).find(c=>c.lay===key)||CATALOG.sugg1).n),ids:top.map(i=>i.id),dim:{on:1}};st.groups.push(g);sel=new Set(g.ids);selG=g.id;
 changed();toast((LANG==='en'?'Layout placed: ':'Susun atur diletak: ')+made.length+(LANG==='en'?' items · drag to move, round handle to turn':' barang · seret untuk alih, pemegang bulat untuk pusing'));}
function addItem(type,x,y,tpl){
 if(RO())return;const d=CATALOG[type];if(!d)return;if(d.kind==='layout'){placeLayout(d.lay,x,y);return;}push();
 const it={id:uid(),t:type,n:'',x,y,w:d.w,d:d.d,rot:0,col:d.col,p:null,dim:{on:1}};
 if(tpl){it.n=tpl.n;it.w=tpl.w;it.d=tpl.d;it.col=tpl.col;it.h=tpl.h;}
 if(d.auto)it.n=nextName(d.auto);
 if(type==='label')it.n=LANG==='en'?'TEXT':'TEKS';
 if(type==='pin')it.n='360';
 if(d.plat!=null)it.plat=d.plat;if(d.sw!=null)it.sw=d.sw;
 if(d.kind==='walk'){it.ww=d.w;it.pts=[[0,-d.d/2],[0,d.d/2]];fixWalk(it);}
 if(viewTh()!=null&&Math.abs(viewTh())>.01)it.rot=fm(viewTh());
 snapPos(it);st.items.push(it);
 if(isHost(it))adopt(it);else reparent(it);
 sel=new Set([it.id]);selG=null;changed();}
function selItems(){return[...sel].map(byId).filter(Boolean);}
function topMovers(list){const ids=new Set(list.map(i=>i.id));return list.filter(i=>!(i.p&&ids.has(i.p)));}
function delSel(){
 if(RO()||!sel.size)return;const del=new Set(sel);for(const it of selItems())if(isHost(it))for(const k of kids(it))del.add(k.id);
 if(del.size>12&&!confirm(t('confirmDel',{n:del.size})))return;
 push();st.items=st.items.filter(i=>!del.has(i.id));
 for(const g of st.groups)g.ids=g.ids.filter(id=>!del.has(id));st.groups=st.groups.filter(g=>g.ids.length>1);
 sel.clear();selG=null;changed();}
function cloneItems(list,dx,dy){
 const map=new Map(),out=[];const all=[...list];for(const it of list)if(isHost(it))for(const k of kids(it))if(!all.includes(k))all.push(k);
 for(const it of all){const c=JSON.parse(JSON.stringify(it));c.id=uid();c.x+=dx;c.y+=dy;map.set(it.id,c.id);out.push(c);}
 for(const c of out){if(c.p&&map.has(c.p))c.p=map.get(c.p);if(D(c).auto&&/^B\d+$/.test(c.n||''))c.n='';}
 st.items.push(...out);for(const c of out){if(D(c).auto&&!c.n)c.n=nextName(D(c).auto);if(!isHost(c)&&!(c.p&&map.has(c.p)&&out.some(o=>o.id===c.p)))reparent(c);}
 return{out,map};}
function dupSel(){
 if(RO()||!sel.size)return;push();const list=topMovers(selItems()),b=unionBox(list.map(aabb));
 const dx=list.length===1&&list[0].rot%180===0?b.x1-b.x0:(b.x1-b.x0)+1,{out,map}=cloneItems(list,dx,0);
 if(selG){const g=st.groups.find(x=>x.id===selG);if(g){const ng={id:uid(),n:g.n,ids:g.ids.map(id=>map.get(id)).filter(Boolean),dim:{on:1}};st.groups.push(ng);selG=ng.id;}}
 sel=new Set(list.map(i=>map.get(i.id)));changed();}
function arrayCopy(nx,ny,gap){
 const it=selItems()[0];if(!it||RO())return;nx=clamp(nx|0,1,60);ny=clamp(ny|0,1,60);if(nx*ny<2)return;push();
 const r=it.rot*deg,c=Math.cos(r),s=Math.sin(r),sx=it.w+gap,sy=it.d+gap,made=[it.id];
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(!i&&!j)continue;const lx=i*sx,ly=j*sy,{out}=cloneItems([it],lx*c-ly*s,lx*s+ly*c);made.push(out[0].id);}
 sel=new Set(made);selG=null;changed();}
function groupSel(){
 if(RO())return;const list=selItems().filter(i=>!i.p);if(list.length<2)return;push();
 for(const g of st.groups)g.ids=g.ids.filter(id=>!list.some(i=>i.id===id));st.groups=st.groups.filter(g=>g.ids.length>1);
 const g={id:uid(),n:'',ids:list.map(i=>i.id),dim:{on:1}};st.groups.push(g);selG=g.id;sel=new Set(g.ids);changed();}
function ungroup(){if(RO()||!selG)return;push();st.groups=st.groups.filter(g=>g.id!==selG);selG=null;changed();}
function rotSel(a){if(RO())return;const list=topMovers(selItems());if(!list.length)return;push();
 for(const it of list){it.rot=((it.rot+a)%360+360)%360;if(isHost(it))for(const k of kids(it)){const r=a*deg,dx=k.x-it.x,dy=k.y-it.y;k.x=it.x+dx*Math.cos(r)-dy*Math.sin(r);k.y=it.y+dx*Math.sin(r)+dy*Math.cos(r);k.rot=((k.rot+a)%360+360)%360;}}
 changed();}
function selRecs(){const movers=topMovers(selItems()),recs=[],seen=new Set();
 for(const m of movers){if(!seen.has(m.id)){seen.add(m.id);recs.push({it:m,x:m.x,y:m.y,r:m.rot});}if(isHost(m))for(const k of kids(m))if(!seen.has(k.id)){seen.add(k.id);recs.push({it:k,x:k.x,y:k.y,r:k.rot});}}
 return{movers,recs};}
function applyRot(recs,c,a){const r=a*deg,co=Math.cos(r),si=Math.sin(r);for(const q of recs){const dx=q.x-c[0],dy=q.y-c[1];q.it.x=c[0]+dx*co-dy*si;q.it.y=c[1]+dx*si+dy*co;q.it.rot=((q.r+a)%360+360)%360;}}
function selCentre(movers){const b=unionBox(movers.map(aabb));return[(b.x0+b.x1)/2,(b.y0+b.y1)/2];}
function rotAll(a){if(RO())return;const{movers,recs}=selRecs();if(!movers.length)return;if(movers.length===1)return rotSel(a);push();applyRot(recs,selCentre(movers),a);for(const m of movers){if(isHost(m))adopt(m);else reparent(m);}changed();}
function nudge(dx,dy){if(RO())return;if(viewTh()!=null)[dx,dy]=rotXY(dx,dy,viewTh());const list=topMovers(selItems());if(!list.length)return;push();const mv=new Set();for(const it of list){mv.add(it);if(isHost(it))kids(it).forEach(k=>mv.add(k));}for(const it of mv){it.x+=dx;it.y+=dy;}list.forEach(reparent);changed();}

/* ================= pointer: pan, zoom, select, move, resize, rotate, size lines ================= */
const ptrs=new Map();let drag=null,pinch=null,tapInfo=null;
svg.addEventListener('pointerdown',e=>{
 try{svg.setPointerCapture(e.pointerId);}catch(er){}ptrs.set(e.pointerId,[e.clientX,e.clientY]);
 if(ptrs.size===2){if(drag&&drag.pre&&drag.changed){/* keep what was done */}drag=null;const[a,b]=[...ptrs.values()];pinch={ang:Math.atan2(b[1]-a[1],b[0]-a[0])/deg,r:cam.r,tw:false,d:Math.hypot(a[0]-b[0],a[1]-b[1]),s:cam.s,m:[(a[0]+b[0])/2,(a[1]+b[1])/2],c:{x:cam.x,y:cam.y}};render();return;}
 if(ptrs.size>2)return;
 const w=worldOf(e),ro=RO();
 if(cal){cal.pts.push(w);if(cal.pts.length===1){toast(t('calP2'));render();return;}finishCal();return;}
 if(geoDown(e,w))return;
 const tg=e.target.closest('[data-tag]');
 if(!ro&&tg&&e.button===0){const it=byId(tg.dataset.tag);if(it){const p=toL(it,w[0],w[1]),cur=it.tag||[0,+tg.dataset.ty];
   const ti={id:'tag:'+it.id,t:Date.now(),prev:tapInfo};tapInfo=ti;drag={m:'tag',it,off:[p[0]-cur[0],p[1]-cur[1]],pre:snap(),c0:[e.clientX,e.clientY],changed:false};return;}}
 const hh=e.target.closest('[data-h]'),dm=e.target.closest('[data-dim]'),gi=e.target.closest('[data-id]'),un=e.target.closest('[data-under]');
 if(e.button===1){drag={m:'vrot',x0:e.clientX,r0:cam.r};e.preventDefault();return;}
 if(e.button===2){drag={m:'pan',c0:[e.clientX,e.clientY],cam0:{x:cam.x,y:cam.y}};return;}
 if(!ro&&hh&&hh.dataset.h==='wall'){const it=byId([...sel][0]);if(it)toggleDoor(it,hh.dataset.p);return;}
 if(!ro&&hh&&/^w(pt|ext|seg)$/.test(hh.dataset.h)){const it=byId([...sel][0]);if(!it)return;const i=+hh.dataset.i,m=hh.dataset.h.slice(1);
  if(m==='pt'){const now=Date.now(),id='w'+it.id+':'+i;if(tapInfo&&tapInfo.id===id&&now-tapInfo.t<350&&it.pts.length>2){push();it.pts.splice(i,1);fixWalk(it);tapInfo=null;changed();return;}tapInfo={id,t:now};}
  drag={m:'walk',b:wStart(it,m,i),w0:w};render();return;}
 if(!ro&&hh&&hh.dataset.h==='mrot'){const{movers,recs}=selRecs();if(!movers.length)return;const b0=unionBox(movers.map(aabb)),c=[(b0.x0+b0.x1)/2,(b0.y0+b0.y1)/2];drag={m:'mrot',movers,recs,b0,c,a0:Math.atan2(w[1]-c[1],w[0]-c[0])/deg,a:0,pre:snap(),changed:false};render();return;}
 if(!ro&&hh){const it=byId([...sel][0]);if(!it)return;const pre=snap();
  if(hh.dataset.h==='size')drag={m:'size',it,A:toW(it,-it.w/2,-it.d/2),pre};
  else drag={m:'rot',it,rot0:it.rot,kids:kids(it).map(k=>[k,k.x,k.y,k.rot]),pre};return;}
 if(!ro&&dm){drag={m:'dim',ot:dm.dataset.ot,oid:dm.dataset.oid,which:dm.dataset.dim,pre:snap(),c0:[e.clientX,e.clientY]};tapInfo={id:'dim:'+dm.dataset.oid+':'+dm.dataset.dim,t:Date.now(),prev:tapInfo};return;}
 if(gi){const id=gi.dataset.id,it=byId(id);if(!it)return;
  const now=Date.now(),dbl=tapInfo&&tapInfo.id===id&&now-tapInfo.t<350;tapInfo={id,t:now};
  if(dbl&&K(it)==='pin'&&it.url){window.open(it.url,'_blank','noopener');return;}
  const g=!it.p&&groupOf(id);
  if(dbl&&g){inGroup=g.id;sel=new Set([id]);selG=null;render();renderPanel();}
  else if(e.shiftKey||e.ctrlKey||e.metaKey||multiOn){const ids=g&&inGroup!==g.id?g.ids:[id];const has=ids.every(x=>sel.has(x));ids.forEach(x=>has?sel.delete(x):sel.add(x));selG=null;render();renderPanel();return;}
  else if(!sel.has(id)){if(g&&inGroup!==g.id){sel=new Set(g.ids);selG=g.id;}else{sel=new Set([id]);selG=null;if(!g||inGroup!==g.id)inGroup=null;}render();renderPanel();}
  if(ro)return;
  const movers=topMovers(selItems()),recs=[];const seen=new Set();
  for(const m of movers){if(!seen.has(m.id)){seen.add(m.id);recs.push({it:m,x:m.x,y:m.y});}if(isHost(m))for(const k of kids(m))if(!seen.has(k.id)){seen.add(k.id);recs.push({it:k,x:k.x,y:k.y});}}
  const th=viewTh()!=null?th90(viewTh()):movers.length&&movers.every(m=>Math.abs(th90(m.rot-movers[0].rot))<.5)?th90(movers[0].rot):0;
  drag={m:'move',w0:w,movers,recs,th,box0:unionBox(movers.map(m=>fbox(m,th))),pre:snap(),changed:false};return;}
 if(!ro&&un){const U=st.under;drag={m:'under',w0:w,u0:[U.x,U.y],pre:snap()};return;}
 if((e.shiftKey||multiOn)&&!ro){drag={m:'box',a:w,b:w,base:new Set(sel)};return;}
 drag={m:'pan',c0:[e.clientX,e.clientY],cam0:{x:cam.x,y:cam.y},click:true};
});
svg.addEventListener('pointermove',e=>{
 if(tool&&!ptrs.size){geoHover(worldOf(e));return;}
 if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,[e.clientX,e.clientY]);
 if(pinch&&ptrs.size>=2){const[a,b]=[...ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const{W,H,L,T}=stageSize(),s0=pinch.s,r1=cam.r;cam.r=pinch.r;const[u0,v0]=unrot(pinch.m[0]-L-W/2,pinch.m[1]-T-H/2),wx=pinch.c.x+u0/s0,wy=pinch.c.y+v0/s0;cam.r=r1;
  let da=Math.atan2(b[1]-a[1],b[0]-a[0])/deg-pinch.ang;da=((da%360)+540)%360-180;if(!pinch.tw&&Math.abs(da)>12){pinch.tw=true;pinch.ang+=da;da=0;}if(pinch.tw)cam.r=pinch.r+da;
  cam.s=clamp(s0*d/pinch.d,.3,400);const[u,v]=unrot(m[0]-L-W/2,m[1]-T-H/2);cam.x=wx-u/cam.s;cam.y=wy-v/cam.s;render();return;}
 if(!drag)return;const w=worldOf(e),alt=e.altKey;
 const mark=()=>{if(!drag.changed){drag.changed=true;push(drag.pre);}};
 switch(drag.m){
  case 'pan':{const dx=e.clientX-drag.c0[0],dy=e.clientY-drag.c0[1];if(Math.abs(dx)+Math.abs(dy)>3)drag.click=false;const[u,v]=unrot(dx,dy);cam.x=drag.cam0.x-u/cam.s;cam.y=drag.cam0.y-v/cam.s;render();return;}
  case 'vrot':{let a=drag.r0+(e.clientX-drag.x0)*.4;if(e.shiftKey)a=Math.round(a/15)*15;turnView(a,true);return;}
  case 'box':case 'grab':drag.b=w;render();return;
  case 'move':{let dx=w[0]-drag.w0[0],dy=w[1]-drag.w0[1];if(!drag.changed&&Math.hypot(dx,dy)*cam.s<3)return;mark();
   const b0=drag.box0,th=drag.th||0;if(th)[dx,dy]=rotXY(dx,dy,-th);
   if(!alt){if(snapOn){const g=snapStep();dx=Math.round((b0.x0+dx)/g)*g-b0.x0;dy=Math.round((b0.y0+dy)/g)*g-b0.y0;}
    const thr=8/cam.s,mv=new Set(drag.recs.map(r=>r.it.id));let bx=null,by=null;
    const nb={x0:b0.x0+dx,x1:b0.x1+dx,y0:b0.y0+dy,y1:b0.y1+dy},F=st.field;
    const cands=st.items.filter(i=>!mv.has(i.id)&&!['road','lot'].includes(K(i))&&shown(i)&&(!th||Math.abs(th90(i.rot-th))<.5)).map(i=>fbox(i,th));
    for(const o of cands){const nearY=o.y1>nb.y0-4&&o.y0<nb.y1+4,nearX=o.x1>nb.x0-4&&o.x0<nb.x1+4;
     if(nearY)for(const a of[nb.x0,nb.x1])for(const v of[o.x0,o.x1]){const df=v-a;if(Math.abs(df)<thr&&(bx===null||Math.abs(df)<Math.abs(bx)))bx=df;}
     if(nearX)for(const a of[nb.y0,nb.y1])for(const v of[o.y0,o.y1]){const df=v-a;if(Math.abs(df)<thr&&(by===null||Math.abs(df)<Math.abs(by)))by=df;}}
    if(bx!==null)dx+=bx;if(by!==null)dy+=by;}
   if(th)[dx,dy]=rotXY(dx,dy,th);
   for(const r of drag.recs){r.it.x=r.x+dx;r.it.y=r.y+dy;}render();return;}
  case 'size':{mark();const it=drag.it,r=it.rot*deg,vx=w[0]-drag.A[0],vy=w[1]-drag.A[1];let lx=vx*Math.cos(r)+vy*Math.sin(r),ly=-vx*Math.sin(r)+vy*Math.cos(r);
   const g=alt||!snapOn?.01:snapStep();it.w=Math.max(.2,Math.round(lx/g)*g);it.d=Math.max(.1,Math.round(ly/g)*g);if(K(it)==='round'||K(it)==='tree')it.d=it.w;
   const c=toW({x:drag.A[0],y:drag.A[1],rot:it.rot},it.w/2,it.d/2);it.x=c[0];it.y=c[1];render();return;}
  case 'rot':{mark();const it=drag.it;let a=Math.atan2(w[1]-it.y,w[0]-it.x)/deg+90;a=e.shiftKey?Math.round(a/15)*15:Math.round(a);a=((a%360)+360)%360;it.rot=a;
   const da=(a-drag.rot0)*deg;for(const[k,x,y,r0]of drag.kids){const dx=x-it.x,dy=y-it.y;k.x=it.x+dx*Math.cos(da)-dy*Math.sin(da);k.y=it.y+dx*Math.sin(da)+dy*Math.cos(da);k.rot=((r0+a-drag.rot0)%360+360)%360;}render();return;}
  case 'tag':{if(!drag.changed&&Math.hypot(e.clientX-drag.c0[0],e.clientY-drag.c0[1])<3)return;mark();const p=toL(drag.it,w[0],w[1]);drag.it.tag=[fm(p[0]-drag.off[0]),fm(p[1]-drag.off[1])];render();return;}
  case 'dim':{if(!drag.changed&&Math.hypot(e.clientX-drag.c0[0],e.clientY-drag.c0[1])<3)return;mark();
   dimSet(drag.ot,drag.oid,drag.which,w);render();return;}
  case 'walk':wMove(drag.b,w,alt,10/cam.s,drag.w0);render();return;
  case 'mrot':{mark();let a=Math.atan2(w[1]-drag.c[1],w[0]-drag.c[0])/deg-drag.a0;a=e.shiftKey?Math.round(a/15)*15:Math.round(a);a=((a%360)+540)%360-180;drag.a=a;applyRot(drag.recs,drag.c,a);render();return;}
  case 'mapmove':geoMove(w);return;
  case 'under':{mark();st.under.x=drag.u0[0]+w[0]-drag.w0[0];st.under.y=drag.u0[1]+w[1]-drag.w0[1];render();return;}
 }
});
function endPtr(e){
 ptrs.delete(e.pointerId);
 if(pinch){if(ptrs.size<2)pinch=null;drag=null;return;}
 if(!drag)return;const d=drag;drag=null;
 if(d.m==='pan'&&d.click){if(sel.size||selG){sel.clear();selG=null;inGroup=null;render();renderPanel();}return;}
 if(d.m==='grab'){runGrab(d.a,d.b);return;}
 if(d.m==='box'){const B=vBounds([d.a,d.b]);sel=new Set(d.base);for(const it of st.items.filter(shown)){const[u,v]=toV([it.x,it.y]);if(u>=B.x0&&u<=B.x1&&v>=B.y0&&v<=B.y1)sel.add(it.id);}selG=null;render();renderPanel();return;}
 if(d.m==='dim'&&!d.changed){const ti=tapInfo,pv=ti&&ti.prev;if(pv&&pv.id===ti.id&&ti.t-pv.t<400){push();if(d.ot==='i'){const it=byId(d.oid);if(it)it.dim={...(it.dim||{}),on:0};}else{const g=st.groups.find(x=>x.id===d.oid);if(g)g.dim={...(g.dim||{}),on:0};}tapInfo=null;changed();}return;}
 if(d.m==='walk'){if(wEnd(d.b))changed();else render();return;}
 if(d.m==='tag'&&!d.changed){const ti=tapInfo,pv=ti&&ti.prev;if(d.it.tag&&pv&&pv.id===ti.id&&ti.t-pv.t<400){push();delete d.it.tag;tapInfo=null;changed();}return;}
 if(d.m==='dim')tapInfo=null;
 if(!d.changed){render();return;}
 if(d.m==='move'||d.m==='mrot'){for(const m of d.movers){if(isHost(m))adopt(m);else reparent(m);}}
 if(d.m==='size'&&isHost(d.it))adopt(d.it);
 changed();}
svg.addEventListener('pointerup',endPtr);svg.addEventListener('pointercancel',endPtr);
svg.addEventListener('wheel',e=>{e.preventDefault();const f=Math.exp(-e.deltaY*(e.deltaMode===1?.05:.0015));zoomAt(f,e.clientX,e.clientY);},{passive:false});
svg.addEventListener('contextmenu',e=>e.preventDefault());svg.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault();});svg.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault();});
window.addEventListener('resize',()=>{render();});
document.addEventListener('keydown',e=>{
 const tg=e.target;if(tg&&(tg.tagName==='INPUT'||tg.tagName==='TEXTAREA'||tg.tagName==='SELECT'))return;
 const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
 if(mod&&k==='z'&&!e.shiftKey){e.preventDefault();undo();}
 else if(mod&&(k==='y'||(k==='z'&&e.shiftKey))){e.preventDefault();redo();}
 else if(mod&&k==='d'){e.preventDefault();dupSel();}
 else if(mod&&k==='c'){if(sel.size){clip=JSON.stringify(topMovers(selItems()).flatMap(i=>[i,...(isHost(i)?kids(i):[])]));}}
 else if(mod&&k==='v'){if(clip&&!RO()){push();const list=JSON.parse(clip),map=new Map();for(const c of list){const n=uid();map.set(c.id,n);c.id=n;c.x+=2;c.y+=2;}for(const c of list)if(c.p)c.p=map.get(c.p)||null;st.items.push(...list);sel=new Set(list.filter(c=>!c.p||!list.some(o=>o.id===c.p)).map(c=>c.id));list.forEach(c=>{if(!c.p)reparent(c);});selG=null;changed();}}
 else if(mod&&k==='g'){e.preventDefault();e.shiftKey?ungroup():groupSel();}
 else if(k==='delete'||k==='backspace'){e.preventDefault();delSel();}
 else if(k==='escape'){sel.clear();selG=null;inGroup=null;cal=null;render();renderPanel();}
 else if(k==='r'&&!mod){rotAll(e.shiftKey?-90:90);}
 else if(k.startsWith('arrow')&&sel.size){e.preventDefault();const s=e.shiftKey?snapStep()*2:.1;nudge(k==='arrowleft'?-s:k==='arrowright'?s:0,k==='arrowup'?-s:k==='arrowdown'?s:0);}
});

/* ================= left: things to add ================= */
function allLib(){const m=new Map();for(const x of lib)m.set(x.id,x);for(const x of st.lib||[])if(!m.has(x.id))m.set(x.id,x);return[...m.values()];}
function renderPal(){
 document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.c===tab));
 let h='';
 if(tab==='mine'){
  const L=allLib();
  h+=L.length?'':`<p class="small">${LANG==='en'?'No boxes yet. Make your own below: it stays in this list for every plan.':'Belum ada. Buat kotak sendiri di bawah: ia kekal dalam senarai ini untuk semua pelan.'}</p>`;
  for(const x of L)h+=`<div class="it" data-tpl="${x.id}" role="button" tabindex="0"><span class="icw" style="--c:${esc(x.col)}"><img class="ic" src="assets/icons/${OWN_TYPE[x.kind]||'cbox'}.png" alt=""></span><div>${esc(x.n)}<small>${fmtWD(x.w,x.d)} · ${esc(nm(KIND_LABEL[x.kind]))}</small></div><button class="x" data-deltpl="${x.id}" title="${t('del')}">×</button></div>`;
  h+=`<div class="own"><div class="lbl">${LANG==='en'?'+ NEW BOX OF MY OWN':'+ KOTAK SENDIRI BARU'}</div>
  <div class="f"><input id="oN" placeholder="${LANG==='en'?'Name, e.g. Photo booth':'Nama, cth. Photo booth'}" maxlength="40"></div>
  <div class="row2"><div class="f u"><input id="oW" inputmode="decimal" value="${fmtN(3)}" aria-label="${t('width')}"><em>${uName()}</em></div><div class="f u"><input id="oD" inputmode="decimal" value="${fmtN(3)}" aria-label="${t('depth')}"><em>${uName()}</em></div></div>
  <div class="f"><select id="oK">${Object.keys(KIND_LABEL).map(k=>`<option value="${k}">${esc(nm(KIND_LABEL[k]))}</option>`).join('')}</select></div>
  <div class="row2"><div class="f u"><input id="oH" inputmode="decimal" value="${fmtN(2)}" aria-label="${t('h3d')}" title="${t('h3d')}"><em>${uName()}</em></div><div class="f"><input type="color" id="oC" value="#a855f7" style="width:100%"></div></div>
  <button class="btn p w" id="oAdd">${LANG==='en'?'Add to my list':'Tambah ke senarai'}</button></div>`;
 }else{
  let last='';for(const k in CATALOG){const d=CATALOG[k];if(d.cat!==tab)continue;if(d.grp!==last){last=d.grp;h+=`<div class="grp">${esc(nm(GROUPS[d.grp]))}</div>`;}
   h+=`<div class="it" data-type="${k}" role="button" tabindex="0"><img class="ic" src="assets/icons/${k}.png" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('i'),{style:'background:${d.col}'}))"><i hidden style="background:${d.kind==='mark'||d.kind==='park'?'transparent':d.col};${d.kind==='mark'||d.kind==='park'?'border:2px dashed '+d.col:''}"></i><div>${esc(nm(d.n))} ${['label','pin','fence','chairs','lamp'].includes(k)||d.kind==='label'||d.kind==='pin'?'':esc(fmtWD(d.w,d.d))}<small>${fmtA(d.w*d.d)}${d.host?' · '+(LANG==='en'?'can hold items':'boleh isi barang'):''}</small></div></div>`;}
 }
 $('pal').innerHTML=h;}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;tab=b.dataset.c;renderPal();});
let palDrag=null;
$('pal').addEventListener('pointerdown',e=>{
 if(e.target.closest('[data-deltpl]'))return;const el=e.target.closest('.it');if(!el||RO())return;
 palDrag={type:el.dataset.type,tpl:el.dataset.tpl,x:e.clientX,y:e.clientY,moved:false};});
document.addEventListener('pointermove',e=>{if(!palDrag)return;if(Math.hypot(e.clientX-palDrag.x,e.clientY-palDrag.y)>8){palDrag.moved=true;document.body.style.cursor='copy';}});
document.addEventListener('pointerup',e=>{
 if(!palDrag)return;const p=palDrag;palDrag=null;document.body.style.cursor='';
 const r=svg.getBoundingClientRect(),over=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
 let x=cam.x,y=cam.y;if(p.moved){if(!over)return;[x,y]=worldOf(e);}
 if(p.tpl){const tp=allLib().find(q=>q.id===p.tpl);if(tp)addItem(OWN_TYPE[tp.kind]||'cbox',x,y,tp);}else addItem(p.type,x,y);
 if(!p.moved)$('left').classList.remove('open');});
$('pal').addEventListener('click',e=>{
 const dl=e.target.closest('[data-deltpl]');if(dl){const id=dl.dataset.deltpl;lib=lib.filter(x=>x.id!==id);localStorage.setItem('fp_lib',JSON.stringify(lib));if((st.lib||[]).some(x=>x.id===id)&&!RO()){push();st.lib=st.lib.filter(x=>x.id!==id);changed();}renderPal();return;}
 if(e.target.id==='oAdd'){const n=$('oN').value.trim(),w=fromU(num($('oW').value)),d=fromU(num($('oD').value)),hh=fromU(num($('oH').value)),k=$('oK').value;
  if(!n){$('oN').focus();return;}if(!(w>0&&d>0)){$('oW').focus();return;}
  const tp={id:uid(),n:n.slice(0,40),w:fm(w),d:fm(d),h:k==='mark'?0:fm(hh>0?hh:2),col:$('oC').value,kind:k};
  lib.push(tp);localStorage.setItem('fp_lib',JSON.stringify(lib));if(!RO()){push();st.lib=[...(st.lib||[]),tp];changed();}renderPal();}});

/* ================= right: selected item / plan settings ================= */
const uIn=(id,m,lab)=>`<div class="f"><label>${lab}</label><div class="u"><input data-f="${id}" inputmode="decimal" value="${fmtN(m)}" ${RO()?'disabled':''}><em>${uName()}</em></div></div>`;
function swatches(cur){return`<div class="sw">${SWATCH.map(c=>`<button data-col="${c}" class="${c===cur?'on':''}" style="background:${c}" title="${c}"></button>`).join('')}<input type="color" data-f="col" value="${/^#[0-9a-f]{6}$/i.test(cur)?cur:'#ffffff'}" style="width:32px;height:24px"></div>`;}
function renderPanel(){
 const P=$('panel'),ro=RO(),dis=ro?'disabled':'';let h='';
 const items=selItems(),grp=selG&&st.groups.find(g=>g.id===selG);
 if(grp){h+=`<div class="sec">${t('groupOf')}</div><div class="f"><label>${t('name')}</label><input data-g="n" value="${esc(grp.n)}" ${dis} placeholder="${t('groupOf')}"></div>`;
  const F=groupFrame(grp.ids.map(byId).filter(Boolean))||{w:0,d:0};h+=`<div class="cnt"><span>${items.length} ${t('members')}</span><b>${fmtWD(F.w,F.d)}</b></div>`;
  h+=`<label class="chk"><input type="checkbox" data-g="dim" ${grp.dim?.on===0?'':'checked'} ${dis}> ${t('showDims')}</label>`;
  if(!ro)h+=`<div class="lbl">${t('rotAll')}</div><div class="btns"><button class="btn sm" data-a="rotA-90">⟲ 90°</button><button class="btn sm" data-a="rotA90">⟳ 90°</button><button class="btn sm" data-a="rotA180">180°</button></div><div class="row2"><div class="f"><label>${t('rotBy')}</label><div class="u"><input id="rotN" inputmode="numeric" value="45"><em>°</em></div></div><div class="f"><label>&nbsp;</label><button class="btn sm w" data-a="rotAN">${t('rotAll')}</button></div></div><div class="btns"><button class="btn sm" data-a="rotE90">⟳ ${t('rotEach')} 90°</button></div>`;
  if(!ro)h+=`<div class="btns"><button class="btn sm" data-a="resetdim">${t('resetDims')}</button></div><div class="btns"><button class="btn" data-a="ungroup">${t('ungroup')}</button><button class="btn" data-a="dup">⧉ ${t('dup')}</button><button class="btn red" data-a="del">🗑 ${t('del')}</button></div>`;
  h+=`<p class="small">${LANG==='en'?'Double-click one box to change only that box.':'Klik dua kali satu kotak untuk ubah kotak itu sahaja.'}</p>`;}
 else if(items.length===1){const it=items[0],d=D(it),k=K(it);
  h+=`<div class="sec">${t('secSel')}</div><div class="f"><label>${t('name')}</label><input data-f="n" value="${esc(it.n)}" placeholder="${esc(nm(d.n))}" ${dis} maxlength="60"></div>`;
  if(k==='marquee'){const mo=mqOpt(it),pn=mqPanels(it),nd=pn.filter(p=>p.door).length,no=pn.filter(p=>p.open).length;
   h+=`<div class="row2"><label class="chk"><input type="checkbox" data-f="platon" ${mo.plat>0?'checked':''} ${dis}> ${LANG==='en'?'Platform floor':'Lantai platform'}</label>${mo.plat>0?uIn('plat',mo.plat,LANG==='en'?'Platform height':'Tinggi platform'):'<div></div>'}</div>`;
   h+=`<div class="row2"><label class="chk"><input type="checkbox" data-f="sw" ${mo.sw?'checked':''} ${dis}> ${LANG==='en'?'Side walls':'Dinding sisi'}</label><div class="f"><label>${LANG==='en'?'Pole to pole':'Tiang ke tiang'}</label><select data-f="bay" ${dis}>${[5,3,4,6].map(v=>`<option value="${v}" ${v===mo.bay?'selected':''}>${fmtL(v)}</option>`).join('')}</select></div></div>`;
   if(mo.sw)h+=`<div class="cnt sub"><span>${LANG==='en'?'Wall panels':'Panel dinding'}</span><b>${pn.length-nd-no}</b></div><div class="cnt sub"><span>${LANG==='en'?'Doors':'Pintu'}</span><b>${nd}</b></div><div class="cnt sub"><span>${LANG==='en'?'Empty (open)':'Kosong (terbuka)'}</span><b>${no}</b></div><p class="small">${LANG==='en'?'Tap any 5 m wall (2D or 3D) to switch: wall → door → empty → wall.':'Ketik mana-mana dinding 5 m (2D atau 3D) untuk tukar: dinding → pintu → kosong → dinding.'}</p>`;}
  if(k==='shell'){const wl=it.wl??d.wl??'lbr',O=[['lbr',LANG==='en'?'3 walls (closed)':'3 dinding (tertutup)'],['lb',LANG==='en'?'Corner: back + left':'Sudut: belakang + kiri'],['br',LANG==='en'?'Corner: back + right':'Sudut: belakang + kanan'],['b',LANG==='en'?'Open: back wall only':'Terbuka: dinding belakang sahaja'],['',LANG==='en'?'No walls (island)':'Tiada dinding (pulau)']];
   h+=`<div class="f"><label>${LANG==='en'?'Walls':'Dinding'}</label><select data-f="wl" ${dis}>${O.map(([v,l])=>`<option value="${v}" ${v===wl?'selected':''}>${l}</option>`).join('')}</select></div>`;}
  if(d.cat==='tent')h+=`<div class="f"><label>${t('type')}</label><select data-f="k" ${dis}>${['marquee','arabian','pagoda','canopy'].map(x=>`<option value="${x}" ${x===k?'selected':''}>${esc(nm(CATALOG[{marquee:'mq10x10',arabian:'ar6',pagoda:'pg3',canopy:'cn3'}[x]].n))}</option>`).join('')}</select></div>`;
  else h+=`<div class="f"><label>${t('type')}</label><div class="small">${esc(nm(d.n))}${it.p?' · '+(LANG==='en'?'inside ':'dalam ')+esc(nameOf(byId(it.p)||{n:'?'})):''}${it.src==='map'?' · '+(it.sv==='img'?(LANG==='en'?'found in the satellite picture':'dikesan dari gambar satelit'):'© OpenStreetMap'):''}</div></div>`;
  if(k==='zone'){const P=polyL(it);let per=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];per+=Math.hypot(b[0]-a[0],b[1]-a[1]);}
   h+=`<div class="cnt"><span>${LANG==='en'?'Area':'Keluasan'}</span><b>${fmtA(polyArea(P))}</b></div><div class="cnt"><span>${LANG==='en'?'Perimeter':'Perimeter'}</span><b>${fmtL(per)}</b></div>`;}
  if(k==='road')h+=`<div class="row2">${uIn('ww',it.ww||6,LANG==='en'?'Road width':'Lebar jalan')}<div></div></div>`;
  if(k==='walk')h+=`<div class="row2">${uIn('ww',it.ww||1.2,t('width'))}<div class="f"><label>${LANG==='en'?'Length':'Panjang'}</label><div class="small"><b>${fmtL(walkLen(it))}</b> · ${(it.pts||[]).length-1} ${LANG==='en'?'pieces':'bahagian'}</div></div></div><p class="small">${LANG==='en'?'Pull the orange arrow at an end to build more. Drag a white corner to bend it, an orange square to slide a piece. Double-click a corner to remove it.':'Tarik anak panah oren di hujung untuk sambung. Seret bulatan putih untuk bengkok, petak oren untuk alih satu bahagian. Klik dua kali bulatan untuk buang.'}</p>`;
  else h+=`<div class="row2">${uIn('w',it.w,t('width'))}${uIn('d',it.d,t('depth'))}</div>`;
  h+=`<div class="row2"><div class="f"><label>${t('rot')}</label><div class="u"><input data-f="rot" inputmode="numeric" value="${fm(it.rot)}" ${dis}><em>°</em></div></div>${solid(it)||k==='truck'||k==='walk'?uIn('h',Hh(it),t('h3d')):'<div></div>'}</div>`;
  h+=`<div class="f"><label>${t('colour')}</label>${ro?'':swatches(it.col||d.col)}</div>`;
  if(k==='pin')h+=`<div class="f"><label>${t('link')}</label><input data-f="url" value="${esc(it.url||'')}" placeholder="https://zairul2462.github.io/site360/…" ${dis}></div>${it.url?`<button class="btn sm w" data-a="openurl">↗ ${t('open')}</button>`:''}`;
  if(isHost(it)){const ks=kids(it),c={};for(const x of ks){const key=nm(D(x).n)+' '+fmtWD(x.w,x.d);c[key]=(c[key]||0)+1;}
   h+=`<div class="f"><label>${t('inside')}</label>${ks.length?Object.entries(c).map(([a,b])=>`<div class="cnt sub"><span>${esc(a)}</span><b>×${b}</b></div>`).join(''):`<div class="small">${t('nothingInside')}</div>`}</div>`;}
  if(!['label','pin'].includes(k))h+=`<label class="chk"><input type="checkbox" data-f="dimon" ${it.dim?.on===0?'':'checked'} ${dis}> ${t('showDims')}</label>`;
  if(!ro){h+=`<div class="btns"><button class="btn sm" data-a="resetdim">${t('resetDims')}</button><button class="btn sm" data-a="rot90">⟳ 90°</button></div>`;
   h+=`<div class="btns"><button class="btn" data-a="dup">⧉ ${t('dup')}</button><button class="btn red" data-a="del">🗑 ${t('del')}</button></div>`;
   h+=`<div class="lbl">${t('array')}</div><div class="row3"><div class="f"><label>${t('across')}</label><input id="arX" inputmode="numeric" value="4"></div><div class="f"><label>${t('rows')}</label><input id="arY" inputmode="numeric" value="1"></div><div class="f"><label>${t('gap')} (${uName()})</label><input id="arG" inputmode="decimal" value="0"></div></div><button class="btn sm w" data-a="array">${t('make')}</button>`;}}
 else if(items.length>1){h+=`<div class="sec">${t('secSel')}</div><div class="cnt"><span>${items.length} ${t('nSel')}</span><b>${(()=>{const b=unionBox(items.map(aabb));return fmtWD(b.x1-b.x0,b.y1-b.y0);})()}</b></div>`;
  if(!ro)h+=`<div class="lbl">${t('rotAll')}</div><div class="btns"><button class="btn sm" data-a="rotA-90">⟲ 90°</button><button class="btn sm" data-a="rotA90">⟳ 90°</button><button class="btn sm" data-a="rotA180">180°</button></div><div class="row2"><div class="f"><label>${t('rotBy')}</label><div class="u"><input id="rotN" inputmode="numeric" value="45"><em>°</em></div></div><div class="f"><label>&nbsp;</label><button class="btn sm w" data-a="rotAN">${t('rotAll')}</button></div></div><div class="btns"><button class="btn sm" data-a="rotE90">⟳ ${t('rotEach')} 90°</button></div>`;
  if(!ro)h+=`<div class="btns"><button class="btn p" data-a="group">⛓ ${t('group')}</button></div><div class="btns"><button class="btn" data-a="dup">⧉ ${t('dup')}</button><button class="btn red" data-a="del">🗑 ${t('del')}</button></div><p class="small">${LANG==='en'?'Combine shows one size line for each box plus one for the whole group.':'Gabung tunjuk garis ukuran setiap kotak dan satu lagi untuk seluruh gabungan.'}</p>`;}
 else{const F=st.field,U=st.under;
  h+=`<div class="sec">${t('secPlan')}</div><div class="f"><label>${t('planName')}</label><input data-p="name" value="${esc(st.name)}" ${dis} maxlength="80"></div>`;
  if(ro)h+=`<p class="small">👁 ${t('viewOnly')}</p>`;
  h+=mapPanelHtml();
  if(!ro&&!st.geo){h+=`<div class="sec" style="margin-top:14px">${t('secUnder')}</div>`;
   if(!U||!U.src)h+=`<p class="small">${t('underHelp')}</p><button class="btn w" data-a="upload">🛰 ${t('upload')}</button>`;
   else h+=`${uIn('uw',U.w,t('imgWidth'))}<div class="f"><label>${t('opacity')}</label><input type="range" min="0.1" max="1" step="0.05" data-u="op" value="${U.op}"></div><div class="f"><label>${t('rot')}</label><div class="u"><input data-u="rot" inputmode="numeric" value="${fm(U.rot||0)}"><em>°</em></div></div>
    <div class="btns"><button class="btn sm" data-a="calib">📏 ${t('calib')}</button><button class="btn sm" data-a="lockimg">${U.lock?'✋ '+t('moveImg'):'🔒 '+t('lockImg')}</button></div><div class="btns"><button class="btn sm" data-a="upload">🛰 ${t('upload')}</button><button class="btn sm red" data-a="rmimg">${t('removeImg')}</button></div>`;}}
 P.innerHTML=h;if(V)V.showSel();}
$('panel').addEventListener('click',e=>{
 const b=e.target.closest('[data-a],[data-col]');if(!b||RO())return;
 if(b.dataset.col){const items=selItems();if(!items.length)return;push();items.forEach(i=>i.col=b.dataset.col);changed();return;}
 const a=b.dataset.a,it=selItems()[0];
 if(a==='del')delSel();else if(a==='dup')dupSel();else if(a==='group')groupSel();else if(a==='ungroup')ungroup();else if(a==='rot90')rotSel(90);
 else if(a.startsWith('rotA')&&a!=='rotAN')rotAll(+a.slice(4));else if(a==='rotAN')rotAll(num($('rotN').value)||0);else if(a==='rotE90')rotSel(90);
 else if(a==='array')arrayCopy(num($('arX').value),num($('arY').value),fromU(num($('arG').value)||0));
 else if(a==='openurl'&&it&&it.url)window.open(it.url,'_blank','noopener');
 else if(a==='resetdim'){push();if(selG){const g=st.groups.find(x=>x.id===selG);if(g)g.dim={on:1};}else if(it)it.dim={on:1};changed();}
 else if(a==='upload')$('fileImg').click();
 else if(a==='rmimg'){st.under=null;changed();}
 else if(a==='lockimg'){st.under.lock=!st.under.lock;changed();}
 else if(a==='calib'){cal={pts:[]};toast(t('calP1'));}});
$('panel').addEventListener('change',e=>{
 const el=e.target;if(RO())return;
 if(el.dataset.g){const g=st.groups.find(x=>x.id===selG);if(!g)return;push();if(el.dataset.g==='n')g.n=el.value.trim();else g.dim={...(g.dim||{}),on:el.checked?1:0};changed();return;}
 if(el.dataset.p==='name'){push();st.name=el.value.trim()||t('untitled');$('planName').textContent=st.name;changed();return;}
 if(el.dataset.u){const U=st.under;if(!U)return;if(el.dataset.u==='op')U.op=clamp(num(el.value),.05,1);else U.rot=num(el.value)||0;changed();return;}
 const f=el.dataset.f;if(!f)return;
 if(f==='fw'||f==='fd'){const v=fromU(num(el.value));if(!(v>=1&&v<=5000)){renderPanel();return;}push();st.field[f==='fw'?'w':'d']=fm(v);changed();return;}
 if(f==='uw'){const v=fromU(num(el.value));if(v>0){st.under.w=v;changed();}return;}
 const it=selItems()[0];if(!it)return;push();
 if(f==='n')it.n=el.value.trim();
 else if(f==='k'){if(el.value===D(it).kind)delete it.k;else it.k=el.value;}
 else if(f==='wl'){it.wl=el.value;}
 else if(f==='platon'){it.plat=el.checked?(it.platLast||.15):0;if(!el.checked)it.platLast=mqOpt({...it,plat:undefined}).plat||.15;}
 else if(f==='plat'){const v=fromU(num(el.value));if(v>=0&&v<=3)it.plat=fm(v);}
 else if(f==='sw'){it.sw=el.checked?1:0;}
 else if(f==='bay'){it.bay=+el.value;it.dr=[];it.op=[];}
 else if(f==='ww'&&K(it)==='road'){const v=fromU(num(el.value));if(v>=.5&&v<=60){const o=it.ww||6;it.ww=fm(v);it.w=fm(Math.max(v,it.w-o+v));it.d=fm(Math.max(v,it.d-o+v));}}
 else if(f==='ww'){const v=fromU(num(el.value));if(v>=.3&&v<=20){it.ww=fm(v);fixWalk(it);}}
 else if(f==='w'||f==='d'){const v=fromU(num(el.value));if(v>0){const A=toW(it,-it.w/2,-it.d/2);it[f]=fm(v);if(K(it)==='round'||K(it)==='tree'){it.w=it.d=fm(v);}const c=toW({x:A[0],y:A[1],rot:it.rot},it.w/2,it.d/2);it.x=c[0];it.y=c[1];if(isHost(it))adopt(it);}}
 else if(f==='rot'){const v=num(el.value);if(isFinite(v)){const a=((v%360)+360)%360,da=(a-it.rot)*deg;if(isHost(it))for(const k of kids(it)){const dx=k.x-it.x,dy=k.y-it.y;k.x=it.x+dx*Math.cos(da)-dy*Math.sin(da);k.y=it.y+dx*Math.sin(da)+dy*Math.cos(da);k.rot=((k.rot+a-it.rot)%360+360)%360;}it.rot=a;}}
 else if(f==='h'){const v=fromU(num(el.value));if(v>=0)it.h=fm(v);}
 else if(f==='col')it.col=el.value;
 else if(f==='url'){const v=el.value.trim();it.url=/^https?:\/\//i.test(v)?v:(v?'https://'+v:'');}
 else if(f==='dimon')it.dim={...(it.dim||{}),on:el.checked?1:0};
 changed();});
$('panel').addEventListener('input',e=>{const el=e.target;if(el.dataset.u==='op'&&st.under){st.under.op=clamp(num(el.value),.05,1);render();}});
function finishCal(){const[a,b]=cal.pts;cal=null;const dist=Math.hypot(b[0]-a[0],b[1]-a[1]);render();
 const v=prompt(t('calAsk',{u:uName()}));const real=fromU(num(v||''));if(!(real>0)||dist<1e-6){render();return;}
 const f=real/dist,U=st.under;U.x=a[0]+(U.x-a[0])*f;U.y=a[1]+(U.y-a[1])*f;U.w*=f;changed();}
$('fileImg').addEventListener('change',async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 const img=new Image();img.onload=()=>{const M=1800,sc=Math.min(1,M/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  const src=c.toDataURL('image/jpeg',.78),F=st.field,w=F.w*1.2;st.under={src,ar:c.width/c.height,w,x:F.w/2-w/2,y:F.d/2-w/(c.width/c.height)/2,rot:0,op:.7,lock:false};URL.revokeObjectURL(img.src);changed();toast(LANG==='en'?'Drag the image into place, then use Set scale':'Seret gambar ke tempatnya, kemudian guna Ukur skala');};
 img.src=URL.createObjectURL(file);});

/* ================= count list ================= */
function renderCount(){
 const its=st.items.filter(i=>i.src!=='map'),F=st.field,cats={tent:[],booth:[],area:[],misc:[],mine:[]};
 for(const it of its)(cats[D(it).cat]||cats.misc).push(it);
 const by=list=>{const m=new Map();for(const it of list){const key=(D(it).own||K(it)==='zone'?nameOf(it):nm(D(it).n))+' '+(K(it)==='zone'?fmtA(polyArea(polyL(it))):isWalk(it)?fmtL(walkLen(it))+' × '+fmtL(it.ww||1.2):fmtWD(it.w,it.d));m.set(key,(m.get(key)||0)+1);}return[...m.entries()].sort((a,b)=>b[1]-a[1]);};
 const sub=list=>by(list).map(([a,b])=>`<div class="cnt sub"><span>${esc(a)}</span><b>×${b}</b></div>`).join('');
 const tents=[...cats.tent,...cats.mine.filter(isHost)],mine=cats.mine.filter(i=>!isHost(i));
 const tArea=tents.reduce((s,i)=>s+i.w*i.d,0),fA=F.w*F.d;
 const used=its.filter(i=>!i.p&&!['label','pin','fence','pole'].includes(K(i))).reduce((s,i)=>s+i.w*i.d,0),pct=fA?Math.min(100,Math.round(used/fA*100)):0,bad=findBad().size;
 let h=`<div class="sec" style="margin-top:16px">${t('secCount')}</div>${its.length?(()=>{const b=workArea();return`<div class="cnt"><span>${LANG==='en'?'Whole layout':'Keseluruhan susun atur'}</span><b>${fmtWD(b.x1-b.x0,b.y1-b.y0)}</b></div>`;})():''}`;
 h+=`<div class="cnt"><span>${t('tents')}</span><b>${tents.length}</b></div>${sub(tents)}`;
 h+=`<div class="cnt"><span>${t('booths')}</span><b>${cats.booth.length}</b></div>${sub(cats.booth)}`;
 h+=`<div class="cnt"><span>${t('areas')}</span><b>${cats.area.length}</b></div>${sub(cats.area)}`;
 const oth=[...cats.misc,...mine];h+=`<div class="cnt"><span>${t('others')}</span><b>${oth.length}</b></div>${sub(oth)}`;
 h+=`<div class="cnt"><span>${t('tentArea')}</span><b>${fmtA(tArea)}</b></div>`;
 {const mq=tents.filter(i=>K(i)==='marquee');const pa=mq.filter(i=>mqOpt(i).plat>0).reduce((s,i)=>s+i.w*i.d,0);let wp=0,dp=0;for(const i of mq)if(mqOpt(i).sw)for(const p of mqPanels(i))p.door?dp++:p.open?0:wp++;
  if(pa)h+=`<div class="cnt sub"><span>${LANG==='en'?'Platform floor':'Lantai platform'}</span><b>${fmtA(pa)}</b></div>`;if(wp+dp)h+=`<div class="cnt sub"><span>${LANG==='en'?'Wall panels / doors':'Panel dinding / pintu'}</span><b>${wp} / ${dp}</b></div>`;}
 {const np=its.filter(i=>K(i)==='people').reduce((s,i)=>s+pplSpots(i).length,0);if(np)h+=`<div class="cnt"><span>${LANG==='en'?'People (scale figures)':'Orang (figura skala)'}</span><b>${np}</b></div>`;}
 if(bad)h+=`<div class="cnt warn"><span>⚠ ${bad} ${t('overlap')}</span></div>`;
 $('count').innerHTML=h;}

/* ================= 3D ================= */
let V=null,v3T=null;
async function viewer(){if(V)return V;try{const m=await import('./view3d.js?v=20261231e');V=m.createViewer();V.setApi(api3D);}catch(e){toast('3D: '+(e.message||e));throw e;}return V;}
function build3D(){if(!V)return;V.build({...st,items:st.items.filter(shown)},{pins:pins3D(),map:mapOn(),area:workArea(),key:pid});ground3D(V);}
const api3D={
 ro:()=>RO(),sel:()=>[...sel].filter(id=>byId(id)),
 centre:()=>selCentre(topMovers(selItems())),
 dragSet:()=>selRecs().recs.map(r=>r.it.id),
 pick(id,add){const it=byId(id);if(!it)return;const g=!it.p&&groupOf(id);
  if(add||multiOn){const ids=g&&inGroup!==g.id?g.ids:[id];const has=ids.every(x=>sel.has(x));ids.forEach(x=>has?sel.delete(x):sel.add(x));selG=null;}
  else if(!sel.has(id)){if(g&&inGroup!==g.id){sel=new Set(g.ids);selG=g.id;}else{sel=new Set([id]);selG=null;inGroup=null;}}
  render();renderPanel();V&&V.showSel();},
 clickEmpty(){if(!sel.size)return;sel.clear();selG=null;inGroup=null;render();renderPanel();V&&V.showSel();},
 snapD:(dx,dy,alt)=>{if(!snapOn||alt)return[dx,dy];const g=snapStep();return[Math.round(dx/g)*g,Math.round(dy/g)*g];},
 moveEnd(dx,dy){if(RO())return;const{movers,recs}=selRecs();if(!recs.length)return;push();for(const r of recs){r.it.x=fm(r.it.x+dx);r.it.y=fm(r.it.y+dy);}for(const m of movers){if(isHost(m))adopt(m);else reparent(m);}changed();},
 rotEnd(a){rotAll(a);},
 toggleDoor(id,k){const it=byId(id);if(it&&!RO())toggleDoor(it,k);},
 walk(id){const it=byId(id);if(!it||!isWalk(it))return null;return{P:walkWorld(it),ww:it.ww||1.2,h:Hh(it),col:it.col||D(it).col};},
 walkStart(id,m,i){const it=byId(id);return wStart(it,m,i);},
 walkMove(b,w,alt){return wMove(b,w,alt,.6,w);},
 walkEnd(b){if(wEnd(b))changed();else build3D();},
 dims(){return dimSpecs(22,.8,2.5).map(o=>({...o,ta:(o.pre||'')+fmtL(o.w),tb:(o.pre||'')+fmtL(o.d)}));},
 dimStart(){return snap();},
 dimMove(ot,oid,which,w){if(!RO())dimSet(ot,oid,which,w);},
 dimEnd(pre){push(pre);changed();}};
function upd3D(){if(!V||(view!=='3d'&&!showMini))return;clearTimeout(v3T);v3T=setTimeout(build3D,200);}
async function setView(v){
 view=v;document.body.classList.toggle('is3d',v==='3d');if(v==='3d'&&tool){tool=null;$('rulerBtn').classList.remove('on');$('areaBtn').classList.remove('on');$('grabBtn').classList.remove('on');}document.querySelectorAll('#segView button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
 $('v3').hidden=v!=='3d';
 if(v==='3d'){const vw=await viewer();vw.mount($('v3c'));build3D();}
 else{if(V){if(showMini){V.mount($('mini3d'));build3D();}else V.unmount();}render();}}
async function toggleMini(on){showMini=on;$('mini').hidden=!on;$('prevBtn').classList.toggle('on',on);if(on&&view==='2d'){const vw=await viewer();vw.mount($('mini3d'));build3D();}else if(!on&&V&&view==='2d')V.unmount();}
$('segView').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setView(b.dataset.v);});
$('prevBtn').onclick=()=>toggleMini(!showMini);$('miniX').onclick=()=>toggleMini(false);$('miniFull').onclick=()=>setView('3d');$('back2d').onclick=()=>setView('2d');
document.querySelector('.v3bar').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b&&V)V.preset(b.dataset.p);});
function syncHideIn(){document.querySelectorAll('.hiT').forEach(s=>s.textContent=t(hideIn?'showIn':'hideIn'));$('hideInBtn').classList.toggle('on',hideIn);$('hideIn3').classList.toggle('on',hideIn);}
$('hideInBtn').onclick=$('hideIn3').onclick=()=>{hideIn=!hideIn;if(hideIn){for(const id of[...sel]){const it=byId(id);if(it&&!shown(it))sel.delete(id);}}syncHideIn();render();renderPanel();if(V)build3D();};
syncHideIn();
$('roofBtn').onclick=()=>{if(!V)return;const off=V.toggleRoofs();$('roofBtn').classList.toggle('on',off);$('roofBtn').textContent=off?(LANG==='en'?'Show roof':'Tunjuk bumbung'):t('v3roof');};
$('lblBtn').onclick=()=>{if(!V)return;const on=V.toggleLabels();$('lblBtn').classList.toggle('on',on);};

/* ================= toolbar / header ================= */
$('zIn').onclick=()=>{const r=svg.getBoundingClientRect();zoomAt(1.25,r.left+r.width/2,r.top+r.height/2);};
$('zOut').onclick=()=>{const r=svg.getBoundingClientRect();zoomAt(.8,r.left+r.width/2,r.top+r.height/2);};
$('zPct').onclick=fitField;$('compass').onclick=()=>turnView(0,true);$('vrL').onclick=()=>turnView(-15);$('vrR').onclick=()=>turnView(15);$('fitBtn').onclick=fitField;
function syncTools(){syncHideIn();$('snapBtn').classList.toggle('on',snapOn);$('dimMode').textContent=t({auto:'dimAuto',all:'dimAll',none:'dimNone'}[dimMode]);
 document.querySelectorAll('#segUnit button').forEach(b=>b.classList.toggle('on',b.dataset.u===UNIT));
 document.querySelectorAll('#segLang button').forEach(b=>b.classList.toggle('on',b.dataset.l===LANG));
 document.querySelectorAll('#segView button').forEach(b=>b.classList.toggle('on',b.dataset.v===view));
 $('undoBtn').disabled=!hist.length;$('redoBtn').disabled=!redoS.length;}
$('multiBtn').onclick=()=>{multiOn=!multiOn;$('multiBtn').classList.toggle('on',multiOn);if(multiOn)toast(t('multiOn'));};
$('snapBtn').onclick=()=>{snapOn=!snapOn;localStorage.setItem('fp_snap',snapOn?'1':'0');syncTools();};
$('dimBtn').onclick=()=>{dimMode={auto:'all',all:'none',none:'auto'}[dimMode];localStorage.setItem('fp_dim',dimMode);syncTools();render();V&&V.showDims();};
$('segUnit').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;UNIT=b.dataset.u;localStorage.setItem('fp_unit',UNIT);refreshAll();});
$('segLang').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;LANG=b.dataset.l;localStorage.setItem('fp_lang',LANG);applyI18n();refreshAll();});
$('undoBtn').onclick=undo;$('redoBtn').onclick=redo;
$('mobAdd').onclick=()=>{$('left').classList.toggle('open');$('right').classList.remove('open');};
$('mobPanel').onclick=()=>{$('right').classList.toggle('open');$('left').classList.remove('open');};
function refreshAll(){syncTools();syncGeoTools();render();renderPanel();renderCount();renderPal();upd3D();$('planName').textContent=st.name;}
const _changed=changed;changed=function(){_changed();syncTools();syncGeoTools();};
function toast(msg){const el=$('toast');el.textContent=msg;el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,3200);}

/* menu */
$('menuBtn').onclick=e=>{e.stopPropagation();$('menu').hidden=!$('menu').hidden;};
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))$('menu').hidden=true;});
$('menu').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;$('menu').hidden=true;const m=b.dataset.m;
 if(m==='new'){if(!confirm(t('confirmNew')))return;saveNow();openNew(newPlan());}
 else if(m==='dup'){saveNow();const c=JSON.parse(JSON.stringify(st));c.name=st.name+(LANG==='en'?' (copy)':' (salinan)');openNew(c);}
 else if(m==='mine')showMine();
 else if(m==='export'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(st)],{type:'application/json'}));a.download=(st.name||'plan').replace(/[^\w\- ]+/g,'')+'.json';a.click();}
 else if(m==='import')$('fileJson').click();});
$('fileJson').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const d=JSON.parse(await f.text());if(!d||!Array.isArray(d.items))throw 0;saveNow();openNew(d);}catch(err){toast('⚠ JSON');}});
function openNew(data){cloud=null;stamp=null;pid='L'+uid();loadData(data);hist=[];redoS=[];sel.clear();selG=null;history.replaceState(null,'',location.pathname);saveLocal();fitField();refreshAll();setStatus('✓ '+t('localOnly'),'ok');}
function showMine(){
 const a=idx();let h=`<h2>${t('myPlans')}</h2><div class="plans">`;
 for(const x of a)h+=`<div class="it" data-open="${esc(x.pid)}"><i style="background:${x.cloud?'#22d3ee':'#a855f7'}"></i><div>${esc(x.name)}<small>${new Date(x.updated).toLocaleString(LANG==='en'?'en-GB':'ms-MY')} · ${x.cloud?(x.cloud.role==='owner'?'☁ '+(LANG==='en'?'online (owner)':'dalam talian (pemilik)'):x.cloud.role==='edit'?'☁ edit':'☁ '+t('viewOnly')):t('localOnly')}</small></div><button class="x" data-forget="${esc(x.pid)}" title="${t('del')}">×</button></div>`;
 h+=`</div><div class="btns"><button class="btn" data-close="1">${t('close')}</button></div>`;
 modal(h,box=>{box.addEventListener('click',e=>{const f=e.target.closest('[data-forget]');if(f){e.stopPropagation();if(f.dataset.forget===pid)return;setIdx(idx().filter(x=>x.pid!==f.dataset.forget));localStorage.removeItem('fp_p_'+f.dataset.forget);f.closest('.it').remove();return;}
  const o=e.target.closest('[data-open]');if(o){closeModal();saveNow();openPid(o.dataset.open);}});});}
function modal(html,init){$('mbox').innerHTML=html;$('modal').hidden=false;init&&init($('mbox'));}
function closeModal(){$('modal').hidden=true;}
$('modal').addEventListener('click',e=>{if(e.target.id==='modal'||e.target.closest('[data-close]'))closeModal();});
async function openPid(p){const e=idx().find(x=>x.pid===p);let d=null;try{d=JSON.parse(localStorage.getItem('fp_p_'+p)||'null');}catch(er){}
 pid=p;cloud=e&&e.cloud?{...e.cloud}:null;stamp=null;loadData(d||newPlan());hist=[];redoS=[];sel.clear();selG=null;applyRole();fitField();refreshAll();
 if(cloud)await pullCloud();else setStatus('✓ '+t('localOnly'),'ok');}
async function pullCloud(){try{const r=await Cloud.get(cloud.id,cloud.key);cloud.role=r.role;cloud.edit=r.edit;cloud.view=r.view;cloud.edit_on=r.edit_on;cloud.view_on=r.view_on;loadData(r.data);st.name=r.name||st.name;stamp=r.updated_at;applyRole();saveLocal();refreshAll();setStatus('✓ '+t('saved'),'ok');}
 catch(e){setStatus('⚠ '+(e.code==='no_access'?t('noAccess'):e.code==='no_db'?t('dbMissing'):t('offline')),'bad');if(e.code==='no_access')toast(t('noAccess'));}}
function applyRole(){document.body.classList.toggle('ro',RO());if(RO()){sel.clear();selG=null;}}

/* share */
const linkOf=k=>location.origin+location.pathname+'#p='+cloud.id+'.'+k;
function showShare(){
 let h=`<h2>${t('shareTitle')}</h2>`;
 if(!cloud){h+=`<p>${t('shareIntro')}</p><div class="btns"><button class="btn p" id="goOnline">☁ ${t('goOnline')}</button><button class="btn" data-close="1">${t('close')}</button></div><p class="small" id="shMsg"></p>`;}
 else{const row=(lab,k,tog,on)=>`<div class="lbl">${lab}</div><div class="lk"><input readonly value="${esc(linkOf(k))}"><button class="btn sm" data-copy="${esc(linkOf(k))}">${t('copy')}</button>${tog?`<button class="btn sm" data-tog="${tog}">${on?'● '+t('on'):'○ '+t('off')}</button>`:'<span></span>'}</div>`;
  if(cloud.role==='owner'){h+=row('✏️ '+t('editLink'),cloud.edit,'edit',cloud.edit_on!==false)+row('👁 '+t('viewLink'),cloud.view,'view',cloud.view_on!==false);
   h+=`<div class="btns"><button class="btn sm" id="resetLinks">↻ ${t('newLinks')}</button></div>`+row('🔑 '+t('ownerLink'),cloud.key,null);}
  else if(cloud.role==='edit'){h+=row('✏️ '+t('editLink'),cloud.key,null)+(cloud.view?row('👁 '+t('viewLink'),cloud.view,null):'');}
  else h+=row('👁 '+t('viewLink'),cloud.key,null);
  h+=`<div class="btns"><button class="btn" data-close="1">${t('close')}</button></div><p class="small" id="shMsg"></p>`;}
 modal(h,box=>{
  box.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copy);}catch(e){b.previousElementSibling.select();document.execCommand('copy');}b.textContent=t('copied');setTimeout(()=>b.textContent=t('copy'),1500);});
  const msg=x=>{const m=box.querySelector('#shMsg');if(m)m.textContent=x;};
  const go=box.querySelector('#goOnline');if(go)go.onclick=async()=>{go.disabled=true;msg(t('saving'));try{const r=await Cloud.create(st.name,st);cloud={id:r.id,key:r.owner,role:'owner',edit:r.edit,view:r.view,edit_on:true,view_on:true};stamp=r.updated_at;saveLocal();setStatus('✓ '+t('saved'),'ok');showShare();}catch(e){go.disabled=false;msg('⚠ '+(e.code==='no_db'?t('dbMissing'):e.code==='too_big'?(LANG==='en'?'Plan too big (make the satellite image smaller)':'Pelan terlalu besar (kecilkan gambar satelit)'):t('offline')));}};
  box.querySelectorAll('[data-tog]').forEach(b=>b.onclick=async()=>{const k=b.dataset.tog,on=!(cloud[k+'_on']!==false);try{const r=await Cloud.links(cloud.id,cloud.key,k==='edit'?on:null,k==='view'?on:null,false);Object.assign(cloud,r);saveLocal();showShare();}catch(e){msg('⚠ '+t('offline'));}});
  const rs=box.querySelector('#resetLinks');if(rs)rs.onclick=async()=>{try{const r=await Cloud.links(cloud.id,cloud.key,null,null,true);Object.assign(cloud,r);saveLocal();showShare();}catch(e){msg('⚠ '+t('offline'));}};});}
$('shareBtn').onclick=showShare;

/* PNG export */
$('pngBtn').onclick=async()=>{
 if(view==='3d'&&V){toast(t('saving'));const url=V.shot(3000);dl(url,'png');return;}
 const B=workArea(),F={w:Math.max(B.x1-B.x0,8),d:Math.max(B.y1-B.y0,6)},m=Math.max(F.w,F.d)*.06+4,ox=B.x0-m,oy=B.y0-m,PW=F.w+2*m,PH=F.d+2*m;let W=Math.max(2400,Math.round(PW*50));if(W*W*PH/PW>14e6)W=Math.floor(Math.sqrt(14e6*PW/PH));W=Math.max(1600,Math.min(8000,W));
 const sc=W/PW,Hh2=Math.round(PH*sc),hk=W/2400,head=Math.round(120*hk);
 const r0=cam.r;cam.r=0;const inner=scene(sc,false,{x0:ox,y0:oy,x1:ox+F.w+2*m,y1:oy+F.d+2*m}),title=(cam.r=r0,esc(st.name)),sub=esc((LANG==='en'?'Top view':'Pandangan atas')+' · '+fmtWD(F.w,F.d)+' · '+new Date().toLocaleDateString(LANG==='en'?'en-GB':'ms-MY')+(st.items.some(i=>i.src==='map'&&shown(i))?' · © OpenStreetMap':''));
 const doc=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh2+head}" viewBox="0 0 ${W} ${Hh2+head}" font-family="Inter,Segoe UI,Arial,sans-serif"><rect width="100%" height="${head}" fill="#0d0820"/><g transform="scale(${hk})"><text x="48" y="62" font-size="42" font-weight="800" fill="#ffffff">${title}</text><text x="48" y="100" font-size="24" fill="#b9addb">${sub}</text><text x="${fm(W/hk-48)}" y="70" font-size="30" font-weight="900" fill="#7df3ff" text-anchor="end" letter-spacing="4">FREEDOME PLANNER</text></g><svg x="0" y="${head}" width="${W}" height="${Hh2}" viewBox="${fm(ox)} ${fm(oy)} ${fm(F.w+2*m)} ${fm(F.d+2*m)}">${inner}</svg></svg>`;
 const img=new Image();img.onload=async()=>{const c=document.createElement('canvas');c.width=W;c.height=Hh2+head;const x=c.getContext('2d');x.fillStyle='#0d0820';x.fillRect(0,0,W,Hh2+head);if(mapOn()){toast(t('saving'));await mapToCanvas(x,{x0:ox,y0:oy,x1:ox+F.w+2*m,y1:oy+F.d+2*m},sc,0,head);}x.drawImage(img,0,0);try{dl(c.toDataURL('image/png'),'png');}catch(e){toast('⚠ PNG');}};
 img.onerror=()=>toast('⚠ PNG');img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(doc);};
/* screenshot: exactly what is on screen now (2D with its turn, zoom and map, or the 3D camera), saved sharp */
$('shotBtn').onclick=async()=>{
 if(view==='3d'&&V){toast(t('saving'));const r=$('v3').getBoundingClientRect();dl(V.shot(Math.min(4000,Math.round(r.width*2.5))),'png','-skrin');return;}
 const{W,H}=stageSize(),k=Math.min(3,Math.sqrt(14e6/(W*H))),c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);
 const x=c.getContext('2d');x.fillStyle='#0d0820';x.fillRect(0,0,c.width,c.height);
 const vr=viewRect(),M=new DOMMatrix().scale(k).translate(W/2,H/2).rotate(cam.r||0).scale(cam.s).translate(-cam.x,-cam.y);
 if(mapOn()){toast(t('saving'));await mapToCanvas(x,vr,cam.s*k,0,0,M);x.setTransform(1,0,0,1,0,0);}
 const vb=`${fm(cam.x-W/2/cam.s)} ${fm(cam.y-H/2/cam.s)} ${fm(W/cam.s)} ${fm(H/cam.s)}`;
 const doc=`<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}" viewBox="${vb}" font-family="Inter,Segoe UI,Arial,sans-serif"><g transform="${cam.r?`rotate(${fm(cam.r)} ${fm(cam.x)} ${fm(cam.y)})`:''}">${scene(cam.s,false,vr)}</g></svg>`;
 const img=new Image();img.onload=()=>{x.drawImage(img,0,0);try{dl(c.toDataURL('image/png'),'png','-skrin');toast(LANG==='en'?'Screenshot saved':'Tangkap skrin disimpan');}catch(e){toast('⚠ PNG');}};
 img.onerror=()=>toast('⚠ PNG');img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(doc);};
function dl(url,ext,suf){const a=document.createElement('a');a.href=url;a.download=(st.name||'plan').replace(/[^\w\- ]+/g,'').trim()+(suf||'')+'.'+ext;a.click();}

/* ================= first plan (example) ================= */
function demoPlan(){
 const p=newPlan(LANG==='en'?'Example: Field Carnival':'Contoh: Karnival Padang');p.field={w:120,d:80};const I=[];
 const add=(t,x,y,w,d,o)=>{const c=CATALOG[t],it={id:uid(),t,n:'',x:x+w/2,y:y+d/2,w,d,rot:0,col:c.col,p:null,dim:{on:1},...(o||{})};I.push(it);return it;};
 const A=add('mq20x30',8,8,30,20,{n:'Marquee A'});let b=1;
 for(let i=0;i<9;i++){add('sh3x3',9.5+i*3,8.5,3,3,{n:'B'+b++,p:A.id});}
 for(let i=0;i<9;i++){add('sh3x3',9.5+i*3,24.5,3,3,{n:'B'+b++,p:A.id,rot:180});}
 for(let i=0;i<4;i++){add('sh3x3',17+i*3,14,3,3,{n:'B'+b++,p:A.id,rot:180});add('sh3x3',17+i*3,17,3,3,{n:'B'+b++,p:A.id});}
 const pg=[];for(let i=0;i<5;i++)pg.push(add('pg5',44+i*5,8,5,5).id);
 add('ar6',44,20,6,6);
 const C=add('mq10x20',84,8,20,10,{n:LANG==='en'?'Food tent':'Khemah Makan'});
 for(let r=0;r<2;r++)for(let c=0;c<4;c++)add('tb6',86+c*4.5,10+r*5,1.83,.76,{p:C.id});
 add('stage',56,38,16,10);add('led',62,37.2,4,.4);add('crowd',56,50,16,8);
 const ft=[];for(let i=0;i<5;i++)ft.push(add('ft36',8+i*7,60,3,6).id);
 add('park',78,58,36,16);add('path',20,52,3,28);add('toilet',108,36,1.2,1.2);add('toilet',109.6,36,1.2,1.2);add('genset',108,24,3,1.5);
 add('gate',19,79,5,1);add('label',78,46,14,2.4,{n:LANG==='en'?'PARKING ENTRANCE':'MASUK PARKIR',col:'#ffd166'});
 p.items=I;p.groups=[{id:uid(),n:'Pagoda',ids:pg,dim:{on:1}},{id:uid(),n:'Food truck',ids:ft,dim:{on:1}}];return p;}

/* ================= start ================= */
async function start(){
 applyI18n();
 const m=/#p=([0-9a-f-]{36})\.([0-9a-f]{20,})/i.exec(location.hash);
 if(m){const id=m[1],key=m[2],e=idx().find(x=>x.cloud&&x.cloud.id===id);
  pid=e?e.pid:'C'+uid();let d=null;if(e){try{d=JSON.parse(localStorage.getItem('fp_p_'+pid)||'null');}catch(er){}}
  cloud={id,key,role:e&&e.cloud.key===key?e.cloud.role:'view'};loadData(d||newPlan());applyRole();
  requestAnimationFrame(()=>{fitField();refreshAll();});await pullCloud();
  if(cloud&&cloud.role==='owner')history.replaceState(null,'',location.pathname); // keep the owner key out of the address bar
  fitField();}
 else{const cur=localStorage.getItem('fp_cur');
  if(cur&&localStorage.getItem('fp_p_'+cur)){await openPid(cur);}
  else{pid='L'+uid();loadData(demoPlan());saveLocal();setStatus('✓ '+t('localOnly'),'ok');}}
 {const lk=(/[?&]layout=(\w+)/.exec(location.search)||[])[1],ly=lk&&LAYOUTS[lk],c=ly&&Object.values(CATALOG).find(x=>x.lay===lk);
  if(ly){const p=newPlan(nm(c.n).replace(/^Suggested layout: /,'').replace(/ \(.*$/,''));p.field={w:Math.ceil(ly.w+10),d:Math.ceil(ly.d+10)};openNew(p);placeLayout(lk,p.field.w/2,p.field.d/2);sel.clear();selG=null;refreshAll();}}
 requestAnimationFrame(()=>{fitField();refreshAll();});
}
document.addEventListener('DOMContentLoaded',start);
window.addEventListener('beforeunload',e=>{if(pendingSave){saveLocal();}});
if(/[?&]view=3d/.test(location.search))setTimeout(()=>setView('3d'),300);
