/* Freedome Planner: real map (Esri satellite, same as Site360), Site360 360 pins, ruler, draw field on map.
   st.geo = {lat,lng,ax,ay,rot,op,on}: the map point lat/lng sits at field point (ax,ay); the field is turned rot degrees clockwise on the map.
   Sizes stay true: 1 m in the plan = 1 m on the ground. */
'use strict';
const tx=(bm,en)=>LANG==='en'?en:bm;
const Geo={
 C:2*Math.PI*6378137,
 mpp(z,lat){return this.C*Math.cos(lat*Math.PI/180)/(256*2**z);},
 ll2px(lat,lng,z){const n=256*2**z,s=Math.sin(lat*Math.PI/180);return[(lng+180)/360*n,(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n];},
 px2ll(x,y,z){const n=256*2**z;return[Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI,x/n*360-180];},
 tile:(z,x,y)=>`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`
};
const mapOn=()=>!!(st&&st.geo&&st.geo.on!==0);
/* mercator pixels (zoom z) -> field metres, as an affine matrix [a,b,c,d,e,f]: x=a*u+c*v+e, y=b*u+d*v+f */
function m2fMat(z){const G=st.geo,[u0,v0]=Geo.ll2px(G.lat,G.lng,z),m=Geo.mpp(z,G.lat),t=G.rot*Math.PI/180,co=Math.cos(t),si=Math.sin(t);
 const a=m*co,c=m*si,b=-m*si,d=m*co;return[a,b,c,d,G.ax-u0*a-v0*c,G.ay-u0*b-v0*d];}
function f2m(x,y,z){const G=st.geo,[u0,v0]=Geo.ll2px(G.lat,G.lng,z),m=Geo.mpp(z,G.lat),t=G.rot*Math.PI/180,dx=x-G.ax,dy=y-G.ay;return[u0+(dx*Math.cos(t)-dy*Math.sin(t))/m,v0+(dx*Math.sin(t)+dy*Math.cos(t))/m];}
function f2ll(x,y){const[u,v]=f2m(x,y,21);return Geo.px2ll(u,v,21);}
function ll2f(lat,lng){const[u,v]=Geo.ll2px(lat,lng,21),M=m2fMat(21);return[M[0]*u+M[2]*v+M[4],M[1]*u+M[3]*v+M[5]];}
function localMat(M,bx,by){return[M[0],M[1],M[2],M[3],M[4]+M[0]*bx+M[2]*by,M[5]+M[1]*bx+M[3]*by];}
function zoomFor(mPerPx){return clamp(Math.round(Math.log2(Geo.C*Math.cos(st.geo.lat*Math.PI/180)/256/mPerPx)),3,19);}
function tileRange(z,x0,y0,x1,y1){const P=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(p=>f2m(p[0],p[1],z));const us=P.map(p=>p[0]),vs=P.map(p=>p[1]);
 return{tx0:Math.floor(Math.min(...us)/256),tx1:Math.floor(Math.max(...us)/256),ty0:Math.max(0,Math.floor(Math.min(...vs)/256)),ty1:Math.min(2**z-1,Math.floor(Math.max(...vs)/256))};}

/* ---------- 2D map layer (kept apart from the plan drawing so tiles are not reloaded on every move) ---------- */
let mapKey='';
function drawMap(){
 const g=$('mapG');if(!mapOn()){if(mapKey){g.innerHTML='';mapKey='';}return;}
 const{x0,y0,x1,y1}=viewRect();
 let z=zoomFor(1/cam.s),R=tileRange(z,x0,y0,x1,y1);
 while((R.tx1-R.tx0+1)*(R.ty1-R.ty0+1)>120&&z>3){z--;R=tileRange(z,x0,y0,x1,y1);}
 const G=st.geo,key=[z,R.tx0,R.tx1,R.ty0,R.ty1,G.lat,G.lng,G.ax,G.ay,G.rot,G.op].join('|');if(key===mapKey)return;mapKey=key;
 const M=localMat(m2fMat(z),R.tx0*256,R.ty0*256),n=2**z;let h='';
 for(let ty=R.ty0;ty<=R.ty1;ty++)for(let tx_=R.tx0;tx_<=R.tx1;tx_++){const wx=((tx_%n)+n)%n;h+=`<image href="${Geo.tile(z,wx,ty)}" x="${(tx_-R.tx0)*256}" y="${(ty-R.ty0)*256}" width="256.6" height="256.6" preserveAspectRatio="none"/>`;}
 g.setAttribute('transform',`matrix(${M.map(v=>+v.toFixed(9)).join(' ')})`);g.setAttribute('opacity',G.op??1);g.setAttribute('pointer-events','none');g.innerHTML=h;}
/* same map drawn into a canvas (for the 3D ground and PNG export). region in field metres, ppm = canvas pixels per metre */
function loadImg(src){return new Promise(r=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src;setTimeout(()=>r(null),12000);});}
async function mapToCanvas(ctx,reg,ppm,ox=0,oy=0,base){
 if(!mapOn())return false;let z=Math.min(19,zoomFor(1/ppm)+0),R=tileRange(z,reg.x0,reg.y0,reg.x1,reg.y1);
 while((R.tx1-R.tx0+1)*(R.ty1-R.ty0+1)>480&&z>3){z--;R=tileRange(z,reg.x0,reg.y0,reg.x1,reg.y1);}
 const M=localMat(m2fMat(z),R.tx0*256,R.ty0*256),n=2**z,jobs=[];
 for(let ty=R.ty0;ty<=R.ty1;ty++)for(let x=R.tx0;x<=R.tx1;x++){const wx=((x%n)+n)%n;jobs.push(loadImg(Geo.tile(z,wx,ty)).then(img=>({img,x,ty})));}
 const tiles=await Promise.all(jobs);ctx.save();ctx.globalAlpha=st.geo.op??1;
 if(base)ctx.setTransform(base);else ctx.setTransform(ppm,0,0,ppm,ox-reg.x0*ppm,oy-reg.y0*ppm);ctx.transform(M[0],M[1],M[2],M[3],M[4],M[5]);
 for(const t of tiles)if(t.img)ctx.drawImage(t.img,(t.x-R.tx0)*256,(t.ty-R.ty0)*256,256.6,256.6);
 ctx.restore();return true;}

/* ---------- tools: ruler, draw the field on the map, move the map ---------- */
let tool=null; // {k:'ruler'|'field', pts:[], cur:[x,y]}
let mapMove=false;
function setTool(k){tool=tool&&tool.k===k?null:(k?{k,pts:[],cur:null}:null);$('rulerBtn').classList.toggle('on',!!tool&&tool.k==='ruler');$('areaBtn').classList.toggle('on',!!tool&&tool.k==='area');$('grabBtn').classList.toggle('on',!!tool&&tool.k==='grab');for(const[b,k]of[['zoneBtn','zone'],['textBtn','text'],['arrowBtn','arrow']])$(b).classList.toggle('on',!!tool&&tool.k===k);
 if(tool&&tool.k==='zone')toast(tx('Ketik titik di sekeliling kawasan. Ketik titik pertama (atau klik dua kali) untuk tutup: tanda luas itu kekal di pelan. Esc = batal','Tap points around the area. Tap the first point (or double-click) to close it: the area mark stays on the plan. Esc = cancel'));
 if(tool&&tool.k==='text')toast(tx('Ketik di mana teks hendak diletak, kemudian taip teks di panel kanan','Tap where the text goes, then type it in the right panel'));
 if(tool&&tool.k==='arrow')toast(tx('Klik di pangkal anak panah, kemudian di hujungnya','Click where the arrow starts, then where it points'));
 if(tool&&tool.k==='grab')toast(tx('Seret satu kotak di atas peta. Bangunan, jalan dan pokok dalam kotak itu akan dibina. Esc = batal','Drag a box over the map. Buildings, roads and trees inside it will be built. Esc = cancel'));
 if(tool&&tool.k==='area')toast(tx('Ketik titik di sekeliling kawasan. Ketik titik pertama (atau klik dua kali) untuk tutup. Esc = tutup alat','Tap points around the area. Tap the first point (or double-click) to close it. Esc = close the tool'));
 if(tool&&tool.k==='ruler')toast(tx('Klik titik mula, kemudian titik akhir. Esc = tutup','Click a start point, then an end point. Esc = close'));
 if(tool&&tool.k==='field')toast(tx('Klik penjuru 1 padang, kemudian penjuru 2 (sisi lebar), kemudian satu titik di sisi bertentangan','Click field corner 1, then corner 2 (the width side), then a point on the opposite side'));render();}
function toolSvg(px){
 let g='';const col='#ffd166',f=12*px;
 if(tool&&(tool.k==='area'||tool.k==='zone')){const done=!tool.pts.length&&tool.done,P=done?[...tool.done]:[...tool.pts];if(!done&&tool.cur&&P.length)P.push(tool.cur);
  if(P.length>=2){const closed=done||P.length>=3,Q=closed?[...P,P[0]]:P;
   g+=`<path d="M${P.map(p=>fm(p[0])+' '+fm(p[1])).join('L')}${closed?'Z':''}" fill="${col}" fill-opacity="${closed?.18:0}" stroke="${col}" stroke-width="${fm(2.2*px)}" ${done?'':`stroke-dasharray="${fm(6*px)} ${fm(4*px)}"`} stroke-linejoin="round"/>`;
   let per=0;for(let i=0;i+1<Q.length;i++){const a=Q[i],b=Q[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1]);per+=d;if(d/px<46)continue;const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,txt=fmtL(d),w=txt.length*f*.56+f*.8;
    g+=`<rect x="${fm(mx-w/2)}" y="${fm(my-f*.8)}" width="${fm(w)}" height="${fm(f*1.6)}" rx="${fm(f*.4)}" fill="#07040f" fill-opacity=".85"/><text x="${fm(mx)}" y="${fm(my+f*.36)}" font-size="${fm(f*.92)}" text-anchor="middle" fill="${col}" font-weight="700">${txt}</text>`;}
   if(closed){const A=polyArea(P),c=polyCentre(P),F=f*1.5,t1='⬠ '+fmtA(A),t2=(LANG==='en'?'Perimeter ':'Perimeter ')+fmtL(per),w=Math.max(t1.length*F*.58,t2.length*f*.58)+F;
    g+=`<rect x="${fm(c[0]-w/2)}" y="${fm(c[1]-F*1.25)}" width="${fm(w)}" height="${fm(F*1.3+f*1.5)}" rx="${fm(F*.35)}" fill="#07040f" fill-opacity=".9" stroke="${col}" stroke-width="${fm(1.5*px)}"/><text x="${fm(c[0])}" y="${fm(c[1]-F*.1)}" font-size="${fm(F)}" text-anchor="middle" fill="${col}" font-weight="900">${t1}</text><text x="${fm(c[0])}" y="${fm(c[1]+f*1.1)}" font-size="${fm(f*.9)}" text-anchor="middle" fill="#fff" font-weight="600">${t2}</text>`;}}
  P.forEach((p,i)=>{g+=`<circle cx="${fm(p[0])}" cy="${fm(p[1])}" r="${fm((i===0&&!done&&P.length>=3?8:5)*px)}" fill="${i===0&&!done?'#fff':col}" stroke="#000" stroke-width="${fm(px)}"/>`;});}
 else if(tool){const P=tool.pts.length||!tool.done?[...tool.pts]:[...tool.done];if(tool.cur&&tool.pts.length&&P.length<(tool.k==='ruler'||tool.k==='arrow'?2:3))P.push(tool.cur);
  for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,txt=fmtL(d),w=txt.length*f*.6+f;
   g+=`<path d="M${fm(a[0])} ${fm(a[1])}L${fm(b[0])} ${fm(b[1])}" stroke="${col}" stroke-width="${fm(2.2*px)}" stroke-dasharray="${fm(6*px)} ${fm(4*px)}"/><rect x="${fm(mx-w/2)}" y="${fm(my-f*.85)}" width="${fm(w)}" height="${fm(f*1.7)}" rx="${fm(f*.4)}" fill="#07040f" stroke="${col}" stroke-width="${fm(px)}"/><text x="${fm(mx)}" y="${fm(my+f*.38)}" font-size="${fm(f)}" text-anchor="middle" fill="${col}" font-weight="800">${txt}</text>`;}
  if(tool.k==='field'&&P.length===3){const r=fieldFrom(P);if(r){const c=r.corners;g+=`<path d="M${c.map(p=>fm(p[0])+' '+fm(p[1])).join('L')}Z" fill="${col}" fill-opacity=".12" stroke="${col}" stroke-width="${fm(2*px)}"/>`;}}
  for(const p of P)g+=`<circle cx="${fm(p[0])}" cy="${fm(p[1])}" r="${fm(5*px)}" fill="${col}" stroke="#000" stroke-width="${fm(px)}"/>`;}
 return`<g pointer-events="none">${g}</g>`;}
function polyArea(P){let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1];}return Math.abs(a)/2;}
function polyCentre(P){let a=0,x=0,y=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],c=p[0]*q[1]-q[0]*p[1];a+=c;x+=(p[0]+q[0])*c;y+=(p[1]+q[1])*c;}if(Math.abs(a)<1e-9)return[P.reduce((s,p)=>s+p[0],0)/P.length,P.reduce((s,p)=>s+p[1],0)/P.length];return[x/(3*a),y/(3*a)];}
/* pin-point: a tap near an item corner, walkway corner or earlier point snaps right onto it */
function snapPt(w){const thr=10/cam.s;let best=null,bd=thr;const T=p=>{const d=Math.hypot(p[0]-w[0],p[1]-w[1]);if(d<bd){bd=d;best=[p[0],p[1]];}};
 for(const it of st.items){if(['label','pin'].includes(K(it)))continue;corners(it).forEach(T);if(K(it)==='walk')walkWorld(it).forEach(T);}
 if(tool)tool.pts.forEach(T);return best||w;}
function fieldFrom(P){const[A,B,Cc]=P,ux=B[0]-A[0],uy=B[1]-A[1],w=Math.hypot(ux,uy);if(w<.5)return null;const u=[ux/w,uy/w],nn=[-u[1],u[0]],dp=(Cc[0]-A[0])*nn[0]+(Cc[1]-A[1])*nn[1];if(Math.abs(dp)<.5)return null;
 const O=dp<0?[A[0]+nn[0]*dp,A[1]+nn[1]*dp]:A,d=Math.abs(dp),phi=Math.atan2(u[1],u[0]);
 return{O,w,d,phi,corners:[O,[O[0]+u[0]*w,O[1]+u[1]*w],[O[0]+u[0]*w+nn[0]*d,O[1]+u[1]*w+nn[1]*d],[O[0]+nn[0]*d,O[1]+nn[1]*d]]};}
function applyField(r){ // new field = the drawn rectangle; everything already placed stays on the same spot of the map
 push();const G=st.geo,ll=f2ll(r.O[0],r.O[1]),c=Math.cos(-r.phi),s=Math.sin(-r.phi),T=(x,y)=>{const dx=x-r.O[0],dy=y-r.O[1];return[dx*c-dy*s,dx*s+dy*c];};
 for(const it of st.items){const p=T(it.x,it.y);it.x=p[0];it.y=p[1];it.rot=((it.rot-r.phi*180/Math.PI)%360+360)%360;}
 st.field={w:fm(r.w),d:fm(r.d)};st.geo={...G,lat:ll[0],lng:ll[1],ax:0,ay:0,rot:((G.rot+r.phi*180/Math.PI)%360+360)%360};
 st.under=null;tool=null;fitField();changed();toast(tx('Padang ikut peta: ','Field from the map: ')+fmtWD(st.field.w,st.field.d));}
function geoDown(e,w){
 if(tool&&tool.k==='grab'){if(e.button===0)drag={m:'grab',a:w,b:w};return true;}
 if(tool&&tool.k==='text'){if(e.button===0)placeText(w);return true;}
 if(tool&&(tool.k==='area'||tool.k==='zone')){if(e.button!==0)return true;const p=e.altKey?w:snapPt(w),P=tool.pts,now=Date.now();
  if(!P.length)tool.done=null;
  const near0=P.length>=3&&Math.hypot(p[0]-P[0][0],p[1]-P[0][1])<12/cam.s,dbl=P.length>=3&&tool.lt&&now-tool.lt<350;
  if(near0||dbl){if(dbl&&!near0&&Math.hypot(p[0]-P[P.length-1][0],p[1]-P[P.length-1][1])>12/cam.s)P.push(p);if(tool.k==='zone'){makeZone(P.slice());return true;}tool.done=P.slice();tool.pts=[];tool.lt=0;toast('⬠ '+fmtA(polyArea(tool.done)));}
  else{if(!(P.length&&Math.hypot(p[0]-P[P.length-1][0],p[1]-P[P.length-1][1])<1e-6))P.push(p);tool.lt=now;}
  render();return true;}
 if(tool){if(e.button!==0)return true;w=e.altKey?w:snapPt(w);tool.pts.push(w);const need=tool.k==='ruler'||tool.k==='arrow'?2:3;
  if(tool.pts.length>=need){if(tool.k==='arrow'){makeArrow(tool.pts[0],tool.pts[1]);return true;}if(tool.k==='field'){const r=fieldFrom(tool.pts);if(r)applyField(r);else{tool.pts=[];toast(tx('Terlalu kecil, cuba lagi','Too small, try again'));}}else{tool.done=tool.pts.slice();tool.pts=[];}}
  render();return true;}
 const pin=e.target.closest('[data-s360]');if(pin){openPin(pin.dataset.s360);return true;}
 if(mapMove&&mapOn()&&!RO()&&!e.target.closest('[data-id],[data-h],[data-dim]')){drag={m:'mapmove',ll0:f2ll(w[0],w[1]),pre:snap(),changed:false};return true;}
 return false;}
function geoMove(w){ // keep the map point under the finger
 const G=st.geo,now=f2ll(w[0],w[1]);if(!drag.changed){drag.changed=true;push(drag.pre);}G.lat+=drag.ll0[0]-now[0];G.lng+=drag.ll0[1]-now[1];render();}
function geoHover(w){if(!tool)return false;tool.cur=snapPt(w);render();return true;}
document.addEventListener('keydown',e=>{if(e.key==='Backspace'&&tool&&tool.pts.length&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();e.stopImmediatePropagation();tool.pts.pop();render();return;}if(e.key==='Escape'&&(tool||mapMove)){tool=null;mapMove=false;render();renderPanel();syncGeoTools();}});

/* ---------- place the map ---------- */
function setGeo(lat,lng,keep){const F=st.field;push();const old=st.geo||{};
 st.geo={lat:+lat,lng:+lng,ax:keep&&old.ax!=null?old.ax:F.w/2,ay:keep&&old.ay!=null?old.ay:F.d/2,rot:old.rot||0,op:old.op??1,on:1};st.under=null;fitField();changed();syncGeoTools();}
function parseLL(q){q=q.trim();let m=/@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(q)||/[?&](?:q|query|ll|destination)=(-?\d+\.\d+)[, ]+(-?\d+\.\d+)/.exec(q)||/^(-?\d+\.\d+)\s*[, ]\s*(-?\d+\.\d+)$/.exec(q)||/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(q);return m?[+m[1],+m[2]]:null;}
async function searchPlace(q){
 const box=$('geoRes');if(!q.trim())return;const ll=parseLL(q);if(ll){setGeo(ll[0],ll[1]);return;}
 if(/goo\.gl|maps\.app/.test(q)){box.innerHTML=`<p class="small">${tx('Pautan pendek Google tidak boleh dibaca. Buka pautan itu, salin nombor koordinat (cth. 2.9612, 101.7570) dan tampal di sini.','Short Google links cannot be read. Open the link, copy the coordinates (e.g. 2.9612, 101.7570) and paste them here.')}</p>`;return;}
 box.innerHTML=`<p class="small">${t('saving').replace('…','')}…</p>`;
 try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&q='+encodeURIComponent(q),{headers:{'Accept-Language':LANG==='en'?'en':'ms,en'}});const a=await r.json();
  box.innerHTML=a.length?a.map(x=>`<button class="it" data-ga="pick" data-lat="${x.lat}" data-lng="${x.lon}"><i style="background:#22d3ee"></i><div>${esc(x.display_name.split(',').slice(0,3).join(','))}<small>${(+x.lat).toFixed(5)}, ${(+x.lon).toFixed(5)}</small></div></button>`).join(''):`<p class="small">${tx('Tiada hasil. Cuba nama lain, atau tampal koordinat.','No results. Try another name, or paste coordinates.')}</p>`;}
 catch(e){box.innerHTML=`<p class="small">⚠ ${t('offline')}</p>`;}}
function mapPanelHtml(){
 if(RO())return'';const G=st.geo;let h=`<div class="sec" style="margin-top:14px">🗺 ${tx('PETA SEBENAR','REAL MAP')}</div>`;
 if(!G){h+=`<p class="small">${tx('Letak pelan di atas peta satelit sebenar. Saiz kekal tepat (1 m = 1 m di tanah).','Put the plan on the real satellite map. Sizes stay true (1 m = 1 m on the ground).')}</p>
  <div class="row2" style="grid-template-columns:1fr auto"><input id="geoQ" placeholder="${tx('Nama tempat / koordinat / pautan Google Maps','Place name / coordinates / Google Maps link')}"><button class="btn sm" data-ga="search">🔍</button></div><div id="geoRes" style="margin-top:6px"></div>
  <div class="btns"><button class="btn sm" data-ga="s360">📷 ${tx('Tapak Site360','Site360 site')}</button><button class="btn sm" data-ga="me">📍 ${tx('Lokasi saya','My location')}</button></div>`;}
 else{h+=`<label class="chk"><input type="checkbox" data-geo="on" ${G.on!==0?'checked':''}> ${tx('Tunjuk peta','Show map')}</label>
  <div class="f"><label>${tx('Pusing pelan pada peta','Turn the plan on the map')}</label><div class="row2" style="grid-template-columns:1fr 74px"><input type="range" min="-180" max="180" step="0.5" data-geo="rot" value="${fm(((G.rot+180)%360+360)%360-180)}"><div class="u"><input data-geo="rotn" inputmode="decimal" value="${fm(((G.rot+180)%360+360)%360-180)}"><em>°</em></div></div></div>
  <div class="f"><label>${t('opacity')}</label><input type="range" min="0.2" max="1" step="0.05" data-geo="op" value="${G.op??1}"></div>
  <div class="btns"><button class="btn sm ${mapMove?'p':''}" data-ga="move">✋ ${tx('Alih peta','Move map')}</button></div>
  <p class="small" hidden>${tx('"Lukis padang" = klik 3 titik pada tepi padang sebenar; saiz padang dan arah diambil terus dari peta.','"Draw field" = click 3 points on the real field edge; the size and direction come straight from the map.')}</p>
  <div class="btns"><button class="btn sm" data-ga="relocate">📍 ${tx('Tukar lokasi','Change place')}</button><button class="btn sm red" data-ga="nomap">${tx('Buang peta','Remove map')}</button></div>
  <div id="geoReloc" hidden><div class="row2" style="grid-template-columns:1fr auto"><input id="geoQ" placeholder="${tx('Nama tempat / koordinat','Place name / coordinates')}"><button class="btn sm" data-ga="search">🔍</button></div><div id="geoRes" style="margin-top:6px"></div></div>`;}
 const S=st.s360;h+=`<div class="sec" style="margin-top:14px">📷 SITE360</div>`;
 if(S)h+=`<div class="cnt"><span>${esc(S.name)}</span><b>${S.pts.length} pin</b></div><label class="chk"><input type="checkbox" data-geo="s360on" ${S.on!==0?'checked':''}> ${tx('Tunjuk pin 360','Show 360 pins')}</label><div class="btns"><button class="btn sm" data-ga="s360">↻ ${tx('Kemas kini / tukar tapak','Refresh / change site')}</button><button class="btn sm red" data-ga="nos360">${tx('Buang','Remove')}</button></div>`;
 else h+=`<p class="small">${tx('Tunjuk pin foto 360 dari Site360 di atas pelan. Tekan pin untuk buka foto 360 itu.','Show your Site360 360-photo pins on the plan. Tap a pin to open that 360 photo.')}</p><button class="btn sm w" data-ga="s360">📷 ${tx('Sambung tapak Site360','Connect a Site360 site')}</button>`;
 return h;}
$('panel').addEventListener('click',e=>{
 const b=e.target.closest('[data-ga]');if(!b||RO())return;const a=b.dataset.ga;
 if(a==='search')searchPlace($('geoQ').value);
 else if(a==='pick')setGeo(b.dataset.lat,b.dataset.lng,!!st.geo);
 else if(a==='me'){if(!navigator.geolocation)return;navigator.geolocation.getCurrentPosition(p=>setGeo(p.coords.latitude,p.coords.longitude),()=>toast(tx('Lokasi tidak dapat dibaca','Could not read the location')),{enableHighAccuracy:true,timeout:10000});}
 else if(a==='move'){mapMove=!mapMove;syncGeoTools();renderPanel();if(mapMove)toast(tx('Seret peta supaya padang duduk di tempat sebenar. Esc = siap','Drag the map so the field sits in the right place. Esc = done'));}
 else if(a==='field')setTool('field');
 else if(a==='relocate'){$('geoReloc').hidden=false;$('geoQ').focus();}
 else if(a==='nomap'){push();st.geo=null;mapMove=false;changed();syncGeoTools();}
 else if(a==='s360')pickS360();
 else if(a==='nos360'){push();st.s360=null;changed();}});
$('panel').addEventListener('keydown',e=>{if(e.target.id==='geoQ'&&e.key==='Enter'){e.preventDefault();searchPlace(e.target.value);}});
function rotGeo(v){const G=st.geo;if(!G||!isFinite(v))return;const c=[cam.x,cam.y],ll=f2ll(c[0],c[1]);G.ax=c[0];G.ay=c[1];G.lat=ll[0];G.lng=ll[1];G.rot=((v%360)+360)%360;render();}
$('panel').addEventListener('input',e=>{const el=e.target,k=el.dataset.geo;if(!k||!st.geo||RO())return;
 if(k==='rot'){rotGeo(num(el.value));const n=document.querySelector('[data-geo="rotn"]');if(n)n.value=el.value;}
 else if(k==='op'){st.geo.op=clamp(num(el.value),.1,1);render();}});
$('panel').addEventListener('change',e=>{const el=e.target,k=el.dataset.geo;if(!k||RO())return;
 if(k==='on'){push();st.geo.on=el.checked?1:0;changed();syncGeoTools();}
 else if(k==='s360on'){push();st.s360.on=el.checked?1:0;changed();}
 else if(k==='rotn'){push();rotGeo(num(el.value));changed();}
 else if(k==='rot'||k==='op'){push();changed();}});
function syncGeoTools(){for(const[b,k]of[['rulerBtn','ruler'],['areaBtn','area'],['grabBtn','grab'],['zoneBtn','zone'],['textBtn','text'],['arrowBtn','arrow']])$(b).classList.toggle('on',!!tool&&tool.k===k);$('mapBtn').hidden=!st.geo;$('mapBtn').classList.toggle('on',mapOn());$('s360Btn').hidden=!st.s360;$('s360Btn').classList.toggle('on',!!(st.s360&&st.s360.on!==0));$('stage').classList.toggle('mapmove',mapMove);}
$('rulerBtn').onclick=()=>setTool('ruler');$('zoneBtn').onclick=()=>setTool('zone');$('textBtn').onclick=()=>setTool('text');$('arrowBtn').onclick=()=>setTool('arrow');
/* made by the tools: area mark (outline stays, shows its area), text label, arrow */
function endTool(id){tool=null;['zoneBtn','textBtn','arrowBtn','rulerBtn','areaBtn'].forEach(b=>$(b).classList.remove('on'));sel=new Set([id]);selG=null;changed();}
function makeZone(P){if(P.length<3||polyArea(P)<.05){toast(tx('Terlalu kecil','Too small'));tool.pts=[];render();return;}push();
 const B=fitBox(P,true),w=Math.max(B.eu,.3),d=Math.max(B.ev,.3),n=st.items.filter(i=>K(i)==='zone').length+1;
 const it={id:uid(),t:'zone',n:tx('Kawasan ','Area ')+n,x:fm(B.x),y:fm(B.y),w:fm(w),d:fm(d),rot:fm(B.rot),col:CATALOG.zone.col,p:null,dim:{on:0},pts:B.loc.map(([u,v])=>[fm(u/w),fm(v/d)])};
 st.items.push(it);endTool(it.id);toast('⬠ '+it.n+': '+fmtA(polyArea(polyL(it))));}
function makeArrow(a,b){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.4){tool.pts=[];toast(tx('Terlalu pendek','Too short'));render();return;}push();
 const it={id:uid(),t:'arrow',n:'',x:fm((a[0]+b[0])/2),y:fm((a[1]+b[1])/2),w:fm(L),d:fm(clamp(L*.22,.5,4)),rot:fm(((Math.atan2(b[1]-a[1],b[0]-a[0])/deg)%360+360)%360),col:CATALOG.arrow.col,p:null,dim:{on:0}};
 st.items.push(it);endTool(it.id);}
function placeText(w){push();const f=clamp(26/cam.s,.4,20),it={id:uid(),t:'label',n:tx('TEKS','TEXT'),x:fm(w[0]),y:fm(w[1]),w:fm(f*6),d:fm(f*1.6),rot:fm(((-cam.r)%360+360)%360),col:'#ffffff',p:null,dim:{on:1}};
 st.items.push(it);endTool(it.id);if(innerWidth<=820)$('right').classList.add('open');setTimeout(()=>{const n=document.querySelector('#panel [data-f="n"]');if(n){n.focus();n.select();}},30);}$('areaBtn').onclick=()=>setTool('area');
$('mapBtn').onclick=()=>{if(!st.geo)return;st.geo.on=st.geo.on===0?1:0;changed();syncGeoTools();};
$('s360Btn').onclick=()=>{if(!st.s360)return;st.s360.on=st.s360.on===0?1:0;changed();syncGeoTools();};

/* ---------- Site360 (same Supabase project and same web address, so the Site360 login is shared) ---------- */
const S360={url:'https://bkjsprihnjauwkwvikao.supabase.co',key:'sb_publishable_OteYDXojTIvCY7cC8TTX1g_jb6EdWqZ',sk:'sb-bkjsprihnjauwkwvikao-auth-token',page:location.origin+'/site360/'};
async function s360Token(){
 let s=null;try{s=JSON.parse(localStorage.getItem(S360.sk)||'null');}catch(e){}
 if(!s||!s.access_token)return null;
 if(s.expires_at&&s.expires_at*1000<Date.now()+60000){
  try{const r=await fetch(S360.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:S360.key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.refresh_token})});
   if(!r.ok)return null;const n=await r.json();if(!n.expires_at&&n.expires_in)n.expires_at=Math.floor(Date.now()/1000)+n.expires_in;localStorage.setItem(S360.sk,JSON.stringify(n));s=n;}catch(e){return null;}}
 return s.access_token;}
async function s360Get(path){const tk=await s360Token();if(!tk){const e=new Error('login');e.code='login';throw e;}
 const r=await fetch(S360.url+'/rest/v1/'+path,{headers:{apikey:S360.key,Authorization:'Bearer '+tk}});if(!r.ok){const e=new Error(await r.text());e.code=r.status;throw e;}return r.json();}
async function pickS360(){
 modal(`<h2>📷 Site360</h2><p class="small">${t('saving').replace('…','')}…</p>`);
 let sites;try{sites=await s360Get('sites?select=id,name,visit_date,share_token&order=visit_date.desc.nullslast');}
 catch(e){modal(`<h2>📷 Site360</h2><p>${e.code==='login'?tx('Log masuk Site360 dahulu dalam pelayar ini, kemudian tekan butang ini sekali lagi.','Sign in to Site360 in this browser first, then press this button again.'):'⚠ '+esc(e.message).slice(0,200)}</p><div class="btns"><a class="btn p" href="${S360.page}" target="_blank" rel="noopener">${tx('Buka Site360','Open Site360')}</a><button class="btn" data-close="1">${t('close')}</button></div>`);return;}
 modal(`<h2>📷 ${tx('Pilih tapak Site360','Pick a Site360 site')}</h2><div class="plans">${sites.map(s=>`<div class="it" data-site="${s.id}"><i style="background:#ff3da5"></i><div>${esc(s.name)}<small>${s.visit_date||''}${s.share_token?' · '+tx('ada pautan kongsi','has a share link'):''}</small></div></div>`).join('')||`<p class="small">${tx('Tiada tapak.','No sites.')}</p>`}</div><p class="small">${tx('Pelan ini akan simpan tajuk dan kedudukan pin sahaja. Foto 360 dibuka terus dalam pelan ini; orang lain yang buka pelan boleh lihat foto jika tapak itu ada pautan kongsi Site360.','This plan keeps only the pin titles and places. The 360 photos open right here in the plan; other people opening the plan can see them if that site has a Site360 share link.')}</p><div class="btns"><button class="btn" data-close="1">${t('close')}</button></div>`,box=>{
  box.addEventListener('click',async e=>{const it=e.target.closest('[data-site]');if(!it)return;const s=sites.find(x=>x.id===it.dataset.site);
   try{const ph=await s360Get('photos?select=id,title,lat,lng,heading,path,start_view&site_id=eq.'+s.id+'&lat=not.is.null&order=created_at');
    push();st.s360={site:s.id,name:s.name,share:s.share_token||null,on:1,pts:ph.map(p=>({id:p.id,t:p.title||'360',lat:p.lat,lng:p.lng,h:p.heading||0,path:p.path,sv:p.start_view||0}))};
    if(!st.geo&&ph.length){const la=ph.reduce((a,p)=>a+p.lat,0)/ph.length,ln=ph.reduce((a,p)=>a+p.lng,0)/ph.length;closeModal();setGeo(la,ln);}else{closeModal();changed();}
    syncGeoTools();toast(`📷 ${s.name}: ${ph.length} pin`);}catch(er){toast('⚠ '+(er.message||'').slice(0,120));}});});}
function pinsSvg(px){
 const S=st.s360;if(!S||S.on===0||!st.geo)return'';let g='';const r=7*px,f=11*px,showT=px<.35;
 for(const p of S.pts){const[x,y]=ll2f(p.lat,p.lng);
  g+=`<g data-s360="${esc(p.id)}" style="cursor:pointer"><circle cx="${fm(x)}" cy="${fm(y)}" r="${fm(r*1.9)}" fill="#000" fill-opacity="0"/><circle cx="${fm(x)}" cy="${fm(y)}" r="${fm(r)}" fill="#ff3da5" stroke="#fff" stroke-width="${fm(2*px)}"/><circle cx="${fm(x)}" cy="${fm(y)}" r="${fm(r*.4)}" fill="#fff"/>${showT?`<text x="${fm(x)}" y="${fm(y-r*1.6)}" font-size="${fm(f)}" text-anchor="middle" fill="#fff" font-weight="700" paint-order="stroke" stroke="#07040f" stroke-width="${fm(3*px)}" pointer-events="none">${esc(p.t)}</text>`:''}</g>`;}
 return g;}
/* 360 photo opens inside the planner (read only: nothing in Site360 is changed) */
let PANO=null,panoIdx=0;
async function signPano(path,tk){const r=await fetch(S360.url+'/storage/v1/object/sign/panos/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',headers:{apikey:S360.key,Authorization:'Bearer '+(tk||S360.key),'Content-Type':'application/json'},body:JSON.stringify({expiresIn:3600})});
 if(!r.ok)throw new Error(r.status===400||r.status===403||r.status===404?'no_access':'net');const j=await r.json();return S360.url+'/storage/v1'+(j.signedURL||j.signedUrl);}
function panoMsg(h){const m=$('panoMsg');m.innerHTML=h||'';m.hidden=!h;}
async function openPin(id){
 const S=st.s360;if(!S)return;const i=S.pts.findIndex(x=>x.id===id);if(i<0)return;panoIdx=i;const p=S.pts[i];
 $('pano').hidden=false;$('panoT').textContent=p.t;$('panoN').textContent=(i+1)+' / '+S.pts.length;panoMsg('<p>'+t('saving').replace('…','')+'…</p>');
 try{
  if(!PANO){const m=await import('./pano.js?v=20261231c');PANO=m.createPano($('panoC'));}
  const tk=await s360Token();let path=p.path,sv=p.sv||0;
  if(tk&&!path){const r=await s360Get('photos?select=path,start_view&id=eq.'+encodeURIComponent(p.id));if(r[0]){path=r[0].path;sv=r[0].start_view||0;}}
  if(!path)throw new Error('no_path');
  const url=await signPano(path,tk);if(panoIdx!==i)return;await PANO.load(url,sv);if(panoIdx!==i)return;panoMsg('');}
 catch(e){if(panoIdx!==i)return;panoMsg('<p>'+(e.message==='no_access'||e.message==='no_path'?tx('Foto ini tidak boleh dibuka. Log masuk Site360 dalam pelayar ini, atau minta pemilik hidupkan pautan kongsi Site360 untuk tapak ini.','This photo cannot be opened. Sign in to Site360 in this browser, or ask the owner to turn on the Site360 share link for this site.'):'⚠ '+t('offline'))+'</p>');}}
function stepPano(d){const S=st.s360;if(!S||!S.pts.length)return;openPin(S.pts[(panoIdx+d+S.pts.length)%S.pts.length].id);}
function closePano(){$('pano').hidden=true;panoIdx=-1;}
$('panoX').onclick=closePano;$('panoPrev').onclick=()=>stepPano(-1);$('panoNext').onclick=()=>stepPano(1);
document.addEventListener('keydown',e=>{if($('pano').hidden)return;if(e.key==='Escape')closePano();else if(e.key==='ArrowLeft')stepPano(-1);else if(e.key==='ArrowRight')stepPano(1);});
function pins3D(){const S=st.s360;if(!S||S.on===0||!st.geo)return[];return S.pts.map(p=>{const[x,y]=ll2f(p.lat,p.lng);return{x,y,t:p.t};});}
/* 3D ground made from the map (cached until the map or the field changes) */
let groundKey='',groundJob=0;
/* the 3D map ground: a sharp piece under the plan, then wider, softer pieces out to ~3 km so the map runs to the horizon */
async function ground3D(vw){
 if(!mapOn()){if(groundKey){groundKey='';vw.setGround(null);}return;}
 const A=workArea(),G=st.geo,q=v=>Math.round(v/20)*20,sz=Math.max(A.x1-A.x0,A.y1-A.y0);
 const L=[{m:Math.max(60,sz*.6),px:4096,cap:3.3},{m:Math.max(450,sz*2),px:2048,cap:1.2},{m:3000,px:2048,cap:.4}];
 const regs=L.map(l=>({x0:q(A.x0-l.m),y0:q(A.y0-l.m),x1:q(A.x1+l.m),y1:q(A.y1+l.m)}));
 const key=[G.lat,G.lng,G.ax,G.ay,G.rot,G.op,regs[0].x0,regs[0].y0,regs[0].x1,regs[0].y1].join('|');
 if(key===groundKey)return;groundKey=key;const job=++groundJob;
 for(let i=0;i<L.length;i++){const reg=regs[i],W=reg.x1-reg.x0,H=reg.y1-reg.y0,ppm=Math.min(L[i].cap,L[i].px/Math.max(W,H)),c=document.createElement('canvas');c.width=Math.round(W*ppm);c.height=Math.round(H*ppm);
  const ctx=c.getContext('2d');ctx.fillStyle='#6f8a5a';ctx.fillRect(0,0,c.width,c.height);
  await mapToCanvas(ctx,reg,ppm);if(groundJob!==job||groundKey!==key)return;vw.setGround(c,reg,i);}}
