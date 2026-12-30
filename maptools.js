/* Freedome Planner: "Build from map".
   Drag a box on the map: buildings, roads and car parks come from OpenStreetMap (© OpenStreetMap contributors, ODbL),
   trees come from OpenStreetMap and from the green crowns found in the satellite picture.
   Everything made is a normal item with src:'map' (tap, move, turn, resize, delete). st.mapOrig keeps what the import
   first made, so Reset can put it back. Your own items are never touched. */
'use strict';
const OVP=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
async function overpass(q){let err=null;
 for(const u of OVP){try{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),30000);const r=await fetch(u,{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'},signal:ac.signal});clearTimeout(tm);
   if(r.ok)return await r.json();err=new Error('http '+r.status);}catch(e){err=e;}}
 throw err||new Error('net');}
function busy(msg){const el=$('toast');el.textContent=msg;el.hidden=false;clearTimeout(toast.t);}
const mapIts=()=>st.items.filter(i=>i.src==='map');

/* ---- shapes -> items ---- */
/* the smallest box around points, turned along one of the outline's sides (so a building's box sits square on it) */
function fitBox(P,closed){
 let best=null;const n=P.length,E=closed?n:n-1;
 for(let i=0;i<Math.max(1,E);i++){const p=P[i],q=P[(i+1)%n];if(!q)break;const L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<.3&&E>1)continue;
  const a=th90(Math.atan2(q[1]-p[1],q[0]-p[0])/deg),c=Math.cos(a*deg),s=Math.sin(a*deg);let u0=1e9,v0=1e9,u1=-1e9,v1=-1e9;
  for(const[x,y]of P){const u=x*c+y*s,v=-x*s+y*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  const ar=Math.max(u1-u0,.01)*Math.max(v1-v0,.01);if(!best||ar<best.ar)best={ar,a,u0,u1,v0,v1};}
 const{a,u0,u1,v0,v1}=best,c=Math.cos(a*deg),s=Math.sin(a*deg),uc=(u0+u1)/2,vc=(v0+v1)/2;
 return{rot:((a%360)+360)%360,x:uc*c-vc*s,y:uc*s+vc*c,eu:u1-u0,ev:v1-v0,loc:P.map(([x,y])=>[x*c+y*s-uc,-x*s+y*c-vc])};}
function mkPoly(t,P,o){const B=fitBox(P,true),w=Math.max(B.eu,.3),d=Math.max(B.ev,.3);
 return{id:uid(),t,n:o.n||'',x:fm(B.x),y:fm(B.y),w:fm(w),d:fm(d),rot:fm(B.rot),col:o.col||CATALOG[t].col,p:null,dim:{on:0},src:'map',sv:o.sv||'osm',pts:B.loc.map(([u,v])=>[fm(u/w),fm(v/d)]),...(o.h!=null?{h:fm(o.h)}:{})};}
function mkRoad(P,ww,n){let li=0,lb=0;for(let i=0;i<P.length-1;i++){const L=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);if(L>lb){lb=L;li=i;}}
 const B=fitBox([P[li],P[li+1],...P],false),eu=B.eu,ev=B.ev;
 return{id:uid(),t:'mroad',n:n||'',x:fm(B.x),y:fm(B.y),w:fm(eu+ww),d:fm(ev+ww),rot:fm(B.rot),col:CATALOG.mroad.col,p:null,dim:{on:0},src:'map',sv:'osm',ww:fm(ww),pts:B.loc.slice(2).map(([u,v])=>[eu>.01?fm(u/eu):0,ev>.01?fm(v/ev):0])};}
function mkTree(x,y,r,sv){const D=fm(clamp(2*r,1.5,22));return{id:uid(),t:'tree',n:'',x:fm(x),y:fm(y),w:D,d:D,rot:0,col:'#3f8f3a',p:null,dim:{on:0},src:'map',sv,h:fm(clamp(D*1.05+2,3.5,20))};}

/* ---- OpenStreetMap tags -> sizes ---- */
const RW={motorway:14,trunk:12,primary:10,secondary:8,tertiary:7,unclassified:6,residential:6,living_street:5,service:4,road:6,track:3,pedestrian:4,footway:2,path:1.5,cycleway:2,steps:2,bridleway:2,
 motorway_link:6,trunk_link:6,primary_link:6,secondary_link:6,tertiary_link:6};
const pnum=v=>{const n=parseFloat(String(v||'').replace(',','.'));return isFinite(n)&&n>0?n:null;};
function roadW(tg){const w=pnum(tg.width);if(w&&w<60)return w;const ln=pnum(tg.lanes);if(ln)return clamp(ln*3.3,3,30);return RW[tg.highway]||null;}
function bldH(tg){const h=pnum(tg.height)||pnum(tg['building:height']);if(h)return clamp(h,2,300);const lv=pnum(tg['building:levels']);if(lv)return clamp(lv*3.5+.5,3,300);
 const b=tg.building;if(['roof','carport','shed','kiosk','hut'].includes(b))return 3;if(['house','residential','detached','terrace','semidetached_house','bungalow'].includes(b))return 5;return 7;}

/* ---- Liang-Barsky: keep the parts of a line inside the box (view space) ---- */
function clipLine(P,B){const out=[];let cur=null;
 for(let i=0;i<P.length-1;i++){const[x0,y0]=P[i],[x1,y1]=P[i+1],dx=x1-x0,dy=y1-y0;let t0=0,t1=1,ok=true;
  for(const[p,q]of[[-dx,x0-B.x0],[dx,B.x1-x0],[-dy,y0-B.y0],[dy,B.y1-y0]]){if(Math.abs(p)<1e-12){if(q<0){ok=false;break;}}else{const r=q/p;if(p<0){if(r>t1){ok=false;break;}if(r>t0)t0=r;}else{if(r<t0){ok=false;break;}if(r<t1)t1=r;}}}
  if(!ok){if(cur){out.push(cur);cur=null;}continue;}
  const a=[x0+dx*t0,y0+dy*t0],b=[x0+dx*t1,y0+dy*t1];
  if(cur&&t0<1e-9)cur.push(b);else{if(cur)out.push(cur);cur=[a,b];}
  if(t1<1-1e-9){out.push(cur);cur=null;}}
 if(cur)out.push(cur);return out.filter(c=>c.length>=2);}

/* ---- trees in the satellite picture ----
   green + dark/rough pixels = tree crowns (mown grass is brighter and smooth); then the middle of each crown is found with a
   distance map, so a row of touching trees still gives one tree each. reg = field box, inBox(x,y) = inside the drawn box, skip = canvas with buildings/roads drawn */
async function findTrees(reg,inBox,skipDraw){
 const W0=reg.x1-reg.x0,H0=reg.y1-reg.y0,ppm=Math.min(3,1800/Math.max(W0,H0)),W=Math.round(W0*ppm),H=Math.round(H0*ppm);if(W<20||H<20)return[];
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#808080';x.fillRect(0,0,W,H);
 const op=st.geo.op;st.geo.op=1;try{await mapToCanvas(x,reg,ppm);}finally{st.geo.op=op;}
 let px;try{px=x.getImageData(0,0,W,H).data;}catch(e){return[];}
 const m=document.createElement('canvas');m.width=W;m.height=H;const mx=m.getContext('2d',{willReadFrequently:true});mx.setTransform(ppm,0,0,ppm,-reg.x0*ppm,-reg.y0*ppm);skipDraw(mx);
 const sk=mx.getImageData(0,0,W,H).data,N=W*H,gray=new Float32Array(N),veg=new Uint8Array(N);
 let vs=[];
 for(let i=0;i<N;i++){const r=px[i*4],g=px[i*4+1],b=px[i*4+2];gray[i]=(r+g+b)/3;const exg=2*g-r-b;if(exg>8&&g>=r&&g+12>=b)veg[i]=1;if(veg[i]&&(i%7===0))vs.push(gray[i]);}
 if(vs.length<50)return[];vs.sort((a,b)=>a-b);const med=vs[vs.length>>1];
 // local roughness: std of brightness in a ~1.6 m window (integral images)
 const rad=Math.max(2,Math.round(ppm*.8)),S=new Float64Array((W+1)*(H+1)),S2=new Float64Array((W+1)*(H+1));
 for(let y=0;y<H;y++){let a=0,a2=0;for(let xx=0;xx<W;xx++){const v=gray[y*W+xx];a+=v;a2+=v*v;S[(y+1)*(W+1)+xx+1]=S[y*(W+1)+xx+1]+a;S2[(y+1)*(W+1)+xx+1]=S2[y*(W+1)+xx+1]+a2;}}
 const box=(A,x0,y0,x1,y1)=>A[y1*(W+1)+x1]-A[y0*(W+1)+x1]-A[y1*(W+1)+x0]+A[y0*(W+1)+x0];
 let mask=new Uint8Array(N);
 for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++){const i=y*W+xx;if(!veg[i])continue;if(sk[i*4+3]>40)continue;
  const x0=Math.max(0,xx-rad),x1=Math.min(W,xx+rad+1),y0=Math.max(0,y-rad),y1=Math.min(H,y+rad+1),n=(x1-x0)*(y1-y0),mu=box(S,x0,y0,x1,y1)/n,sd=Math.sqrt(Math.max(0,box(S2,x0,y0,x1,y1)/n-mu*mu));
  if(sd>10||mu<med*.78)mask[i]=1;}
 // clean up: close small holes, then open to drop thin bits
 const I=new Int32Array((W+1)*(H+1));
 const morph=(M,r,grow)=>{for(let y=0;y<H;y++){let a=0;for(let xx=0;xx<W;xx++){a+=M[y*W+xx];I[(y+1)*(W+1)+xx+1]=I[y*(W+1)+xx+1]+a;}}
  const o=new Uint8Array(N);for(let y=0;y<H;y++){const y0=Math.max(0,y-r),y1=Math.min(H,y+r+1);for(let xx=0;xx<W;xx++){const x0=Math.max(0,xx-r),x1=Math.min(W,xx+r+1),sm=box(I,x0,y0,x1,y1);o[y*W+xx]=grow?(sm>0?1:0):(sm===(x1-x0)*(y1-y0)?1:0);}}return o;};
 const r1=Math.max(1,Math.round(ppm*.4));mask=morph(morph(mask,r1,1),r1,0);mask=morph(morph(mask,r1+1,0),r1+1,1);
 // distance to the crown edge (chamfer 3-4)
 const Dm=new Float32Array(N);for(let i=0;i<N;i++)Dm[i]=mask[i]?1e6:0;
 for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++){const i=y*W+xx;if(!Dm[i])continue;let v=Dm[i];if(xx>0)v=Math.min(v,Dm[i-1]+3);if(y>0){v=Math.min(v,Dm[i-W]+3);if(xx>0)v=Math.min(v,Dm[i-W-1]+4);if(xx<W-1)v=Math.min(v,Dm[i-W+1]+4);}if(xx===0||y===0||xx===W-1||y===H-1)v=Math.min(v,3);Dm[i]=v;}
 for(let y=H-1;y>=0;y--)for(let xx=W-1;xx>=0;xx--){const i=y*W+xx;if(!Dm[i])continue;let v=Dm[i];if(xx<W-1)v=Math.min(v,Dm[i+1]+3);if(y<H-1){v=Math.min(v,Dm[i+W]+3);if(xx<W-1)v=Math.min(v,Dm[i+W+1]+4);if(xx>0)v=Math.min(v,Dm[i+W-1]+4);}Dm[i]=v;}
 // crown middles: biggest first, each one keeps others out of its crown
 const minD=1.3*ppm*3,cand=[];for(let y=1;y<H-1;y++)for(let xx=1;xx<W-1;xx++){const i=y*W+xx,v=Dm[i];if(v<minD)continue;if(v>=Dm[i-1]&&v>=Dm[i+1]&&v>=Dm[i-W]&&v>=Dm[i+W])cand.push([v/3/ppm,xx,y]);}
 cand.sort((a,b)=>b[0]-a[0]);const out=[];
 for(const[r,xx,y]of cand){const fx=reg.x0+(xx+.5)/ppm,fy=reg.y0+(y+.5)/ppm;if(!inBox(fx,fy))continue;
  if(out.some(o=>Math.hypot(o[0]-fx,o[1]-fy)<Math.max(o[2],r)*1.15))continue;out.push([fx,fy,r]);if(out.length>=500)break;}
 return out.map(([fx,fy,r])=>[fx,fy,clamp(r*1.2,1,9)]);}

/* ---- the import ---- */
let grabBusy=false;
function grabSvg(px){const B=vBounds([drag.a,drag.b]),P=[[B.x0,B.y0],[B.x1,B.y0],[B.x1,B.y1],[B.x0,B.y1]].map(fromV),f=13*px,txt=fmtWD(B.x1-B.x0,B.y1-B.y0),c=fromV([(B.x0+B.x1)/2,B.y0]);
 return`<g pointer-events="none"><path d="M${P.map(q=>fm(q[0])+' '+fm(q[1])).join('L')}Z" fill="rgba(255,209,102,.12)" stroke="#ffd166" stroke-width="${fm(2*px)}" stroke-dasharray="${fm(7*px)} ${fm(4*px)}"/><text x="${fm(c[0])}" y="${fm(c[1]-f*.6)}" font-size="${fm(f)}" text-anchor="middle" fill="#ffd166" stroke="#07040f" stroke-width="${fm(3*px)}" paint-order="stroke" font-weight="800">🏙 ${txt}</text></g>`;}
async function runGrab(a,b){
 const B=vBounds([a,b]),bw=B.x1-B.x0,bh=B.y1-B.y0;render();
 if(bw<6||bh<6){toast(tx('Kotak terlalu kecil. Seret kotak yang lebih besar.','The box is too small. Drag a bigger box.'));return;}
 if(bw>1500||bh>1500){toast(tx('Kotak terlalu besar (maksimum 1.5 km). Seret kotak yang lebih kecil.','The box is too big (1.5 km at most). Drag a smaller box.'));return;}
 if(grabBusy)return;grabBusy=true;tool=null;$('grabBtn').classList.remove('on');
 try{
  const box=[[B.x0,B.y0],[B.x1,B.y0],[B.x1,B.y1],[B.x0,B.y1]].map(fromV),inBox=(x,y)=>{const[u,v]=toV([x,y]);return u>=B.x0&&u<=B.x1&&v>=B.y0&&v<=B.y1;};
  const L=box.map(p=>f2ll(p[0],p[1])),s=Math.min(...L.map(p=>p[0])),n=Math.max(...L.map(p=>p[0])),w=Math.min(...L.map(p=>p[1])),e=Math.max(...L.map(p=>p[1])),bb=[s,w,n,e].map(v=>v.toFixed(7)).join(',');
  busy('🏙 '+tx('Mencari bangunan dan jalan…','Looking for buildings and roads…'));
  let osm=null,osmErr=false;
  try{osm=await overpass(`[out:json][timeout:25];(way["building"](${bb});way["highway"](${bb});way["amenity"="parking"](${bb});node["natural"="tree"](${bb}););out tags geom;`);}catch(er){osmErr=true;}
  const made=[],blds=[],roads=[];let nb=0,nr=0,nt=0,np=0;
  for(const el of(osm&&osm.elements)||[]){const tg=el.tags||{};
   if(el.type==='node'){if(tg.natural==='tree'){const[x,y]=ll2f(el.lat,el.lon);if(inBox(x,y)){const r=(pnum(tg.diameter_crown)||6)/2;made.push(mkTree(x,y,r,'osm'));nt++;}}continue;}
   const G=(el.geometry||[]).filter(Boolean).map(g=>ll2f(g.lat,g.lon));if(G.length<2)continue;
   if(tg.building&&G.length>=4){const P=G.slice(0,-1),c=polyCentre(P);if(!inBox(c[0],c[1]))continue;const it=mkPoly('mbld',P,{n:tg.name||'',h:bldH(tg)});blds.push(P);made.push(it);nb++;}
   else if(tg.amenity==='parking'&&G.length>=4&&tg.parking!=='underground'&&tg.parking!=='multi-storey'){const P=G.slice(0,-1),c=polyCentre(P);if(!inBox(c[0],c[1]))continue;made.push(mkPoly('mlot',P,{n:tg.name||''}));np++;}
   else if(tg.highway){const ww=roadW(tg);if(!ww||tg.area==='yes'||/proposed|construction|platform|corridor|elevator/.test(tg.highway))continue;
    const V=G.map(toV);for(const piece of clipLine(V,B)){const P=piece.map(fromV);let len=0;for(let i=0;i<P.length-1;i++)len+=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);if(len<1)continue;
     made.push(mkRoad(P,ww,tg.name||''));roads.push([P,ww]);nr++;}}}
  // trees in the picture (not on buildings, roads or trees already found)
  busy('🌳 '+tx('Mencari pokok dalam gambar satelit…','Looking for trees in the satellite picture…'));
  const reg=unionBox([{x0:Math.min(...box.map(p=>p[0])),y0:Math.min(...box.map(p=>p[1])),x1:Math.max(...box.map(p=>p[0])),y1:Math.max(...box.map(p=>p[1]))}]);
  let found=[];try{found=await findTrees(reg,inBox,ctx=>{ctx.fillStyle='#000';ctx.strokeStyle='#000';ctx.lineJoin='round';ctx.lineCap='round';
   for(const P of blds){ctx.beginPath();P.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill();}
   for(const[P,ww]of roads){ctx.lineWidth=ww;ctx.beginPath();P.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();}});}catch(er){found=[];}
  const osmT=made.filter(i=>i.t==='tree');
  for(const[x,y,r]of found){if(osmT.some(o=>Math.hypot(o.x-x,o.y-y)<Math.max(o.w/2,r)))continue;made.push(mkTree(x,y,r,'img'));nt++;}
  if(!made.length){toast(osmErr?tx('⚠ Peta OpenStreetMap tidak dapat dibaca dan tiada pokok dijumpai. Cuba lagi sebentar.','⚠ Could not read OpenStreetMap and no trees were found. Try again in a moment.'):tx('Tiada bangunan, jalan atau pokok dijumpai dalam kotak itu.','No buildings, roads or trees found in that box.'));return;}
  push();
  // a new import of the same place replaces the map items that were there
  const old=new Set(mapIts().filter(i=>inBox(i.x,i.y)).map(i=>i.id));st.items=st.items.filter(i=>!old.has(i.id));
  st.mapOrig=(st.mapOrig||[]).filter(i=>!inBox(i.x,i.y));
  // trees: smallest first so big crowns sit on top; roads first so everything sits above them
  made.sort((p,q)=>({mroad:0,mlot:1,mbld:2,tree:3}[p.t]-{mroad:0,mlot:1,mbld:2,tree:3}[q.t])||(q.w-p.w));
  st.items.unshift(...made.filter(i=>i.t==='mroad'||i.t==='mlot'));st.items.push(...made.filter(i=>i.t!=='mroad'&&i.t!=='mlot'));
  st.mapOrig.push(...JSON.parse(JSON.stringify(made)));hideMap=false;sel.clear();selG=null;changed();syncMapTools();
  toast('🏙 '+[nb&&nb+' '+tx('bangunan','buildings'),nr&&nr+' '+tx('jalan','roads'),np&&np+' '+tx('parkir','car parks'),nt&&nt+' '+tx('pokok','trees')].filter(Boolean).join(' · ')+(osmErr?tx(' (OpenStreetMap tidak dapat dibaca: pokok sahaja)',' (could not read OpenStreetMap: trees only)'):''));}
 finally{grabBusy=false;}}

/* ---- hide / reset / remove ---- */
function syncMapTools(){if(!st)return;const n=mapIts().length,has=n>0||!!(st.mapOrig&&st.mapOrig.length);
 $('hideMapBtn').hidden=!n;$('resetMapBtn').hidden=!has;$('clearMapBtn').hidden=!n;$('osmCr').hidden=!n||hideMap;
 $('hideMapBtn').classList.toggle('on',hideMap);document.querySelectorAll('.hmT').forEach(s=>s.textContent=t(hideMap?'showMap':'hideMap'));}
$('grabBtn').onclick=()=>{if(view==='3d')return;if(!st.geo){toast(tx('Letak pelan di atas peta dahulu: panel kanan → Peta sebenar.','Put the plan on the map first: right panel → Real map.'));return;}
 if(!mapOn()){st.geo.on=1;changed();}setTool('grab');};
$('hideMapBtn').onclick=()=>{hideMap=!hideMap;if(hideMap)for(const id of[...sel]){const it=byId(id);if(it&&it.src==='map')sel.delete(id);}syncMapTools();render();renderPanel();if(V)build3D();};
$('resetMapBtn').onclick=()=>{if(RO()||!st.mapOrig)return;push();const ids=new Set(mapIts().map(i=>i.id));st.items=st.items.filter(i=>!ids.has(i.id));
 const back=JSON.parse(JSON.stringify(st.mapOrig));st.items.unshift(...back.filter(i=>i.t==='mroad'||i.t==='mlot'));st.items.push(...back.filter(i=>i.t!=='mroad'&&i.t!=='mlot'));
 for(const g of st.groups)g.ids=g.ids.filter(id=>!ids.has(id)||back.some(b=>b.id===id));st.groups=st.groups.filter(g=>g.ids.length>1);
 hideMap=false;sel.clear();selG=null;changed();syncMapTools();toast(tx('Item peta kembali seperti mula-mula','Map items are back as first built'));};
$('clearMapBtn').onclick=()=>{if(RO())return;const ids=new Set(mapIts().map(i=>i.id));if(!ids.size)return;
 if(!confirm(tx(`Buang ${ids.size} item peta? Barang anda sendiri tidak disentuh. (Boleh undo)`,`Remove ${ids.size} map items? Your own items are not touched. (You can undo)`)))return;
 push();st.items=st.items.filter(i=>!ids.has(i.id));for(const g of st.groups)g.ids=g.ids.filter(id=>!ids.has(id));st.groups=st.groups.filter(g=>g.ids.length>1);
 st.mapOrig=null;sel.clear();selG=null;changed();syncMapTools();};
{const _c=changed;changed=function(){_c();syncMapTools();};const _r=refreshAll;refreshAll=function(){_r();syncMapTools();};}

/* ---- the left panel can be made wider or narrower (drag its edge; double-click = hide / show) ---- */
(()=>{const g=$('lgrip'),mn=document.querySelector('main');let lw=+(localStorage.getItem('fp_lw')||0)||null,last=+(localStorage.getItem('fp_lwl')||250);
 const apply=()=>{if(lw==null)mn.style.removeProperty('--lw');else mn.style.setProperty('--lw',lw+'px');$('left').classList.toggle('shut',lw===0);g.classList.toggle('shut',lw===0);if(st)render();};
 apply();let st0=null;
 g.addEventListener('pointerdown',e=>{g.setPointerCapture(e.pointerId);st0={x:e.clientX,w:$('left').classList.contains('shut')?0:$('left').getBoundingClientRect().width,moved:false};});
 g.addEventListener('pointermove',e=>{if(!st0)return;const d=e.clientX-st0.x;if(Math.abs(d)>3)st0.moved=true;if(!st0.moved)return;let w=Math.round(st0.w+d);w=w<110?0:clamp(w,180,Math.min(600,innerWidth*.45));lw=w;if(w)last=w;apply();});
 g.addEventListener('pointerup',()=>{if(!st0)return;const mv=st0.moved;st0=null;if(!mv)return;localStorage.setItem('fp_lw',String(lw));localStorage.setItem('fp_lwl',String(last));});
 g.addEventListener('dblclick',()=>{lw=lw===0?last:0;localStorage.setItem('fp_lw',String(lw));apply();});})();
if(st)syncMapTools();
