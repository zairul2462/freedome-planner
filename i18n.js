/* Freedome Planner: words in BM and EN, plus metre / feet display */
'use strict';
const I18N={
bm:{
 app:'PERANCANG ACARA',untitled:'Pelan baru',
 v2d:'2D',v3d:'3D',undo:'Undo',redo:'Redo',share:'Kongsi',exportPng:'Eksport PNG',menu:'Menu',
 tabTent:'Khemah',tabBooth:'Booth',tabArea:'Kawasan',tabMisc:'Lain',
 addHint:'Klik untuk tambah di tengah, atau seret ke padang',
 hint:'Butang tengah tetikus / pusing 2 jari = pusing pandangan · Roda / cubit = zum · seret ruang kosong = gerak · Shift + seret (atau ☑ Pilih banyak) = pilih banyak · pemegang bulat = pusing bebas (Shift = 15°) · seret garis ukuran = alih · klik dua kali garis = sorok',
 fit:'Muat semua',grid:'Snap',hideIn:'Sorok isi khemah',showIn:'Tunjuk isi khemah',shot:'Tangkap skrin',dims:'Garis ukuran',dimAuto:'Auto',dimAll:'Semua',dimNone:'Tiada',
 under:'Gambar satelit',preview3d:'Pratonton 3D',full:'Besarkan',
 secSel:'DIPILIH',secPlan:'PELAN',secCount:'KIRAAN',secUnder:'GAMBAR SATELIT',
 name:'Nama',type:'Jenis',width:'Lebar',depth:'Panjang',rot:'Pusing',colour:'Warna',
 inside:'Dalam khemah ini',nothingInside:'Kosong',link:'Pautan (Site360 / 360)',open:'Buka',
 showDims:'Tunjuk garis ukuran',resetDims:'Tetap semula garis',
 dup:'Salin',del:'Padam',group:'Gabung',ungroup:'Pisah',array:'Salin berulang',across:'Melintang',rows:'Baris',gap:'Jarak',make:'Buat',
 nSel:'barang dipilih',multi:'Pilih banyak',rotAll:'Pusing semua',rotEach:'Pusing setiap satu',rotBy:'Pusing (darjah)',multiOn:'Pilih banyak: ketik barang untuk tambah/buang, seret di ruang kosong untuk pilih kawasan',groupOf:'Gabungan',members:'barang',
 field:'Padang',fieldSize:'Saiz padang',planName:'Nama pelan',
 tents:'Khemah',booths:'Booth',areas:'Kawasan bertanda',others:'Lain-lain',tentArea:'Luas khemah',used:'Padang digunakan',overlap:'bertindih / luar padang',
 upload:'Muat naik gambar',calib:'Ukur skala',moveImg:'Alih gambar',lockImg:'Kunci gambar',opacity:'Kelegapan',imgWidth:'Lebar gambar',removeImg:'Buang gambar',
 calP1:'Klik titik pertama pada gambar',calP2:'Klik titik kedua',calAsk:'Jarak sebenar antara 2 titik ini (dalam {u})?',
 underHelp:'Ambil gambar skrin peta satelit tapak (Google Maps), muat naik, kemudian guna "Ukur skala" pada sesuatu yang anda tahu panjangnya.',
 saved:'Disimpan',saving:'Menyimpan…',localOnly:'Disimpan dalam peranti ini',offline:'Tiada sambungan, disimpan dalam peranti',viewOnly:'Lihat sahaja',
 shareTitle:'Kongsi pelan',shareIntro:'Simpan pelan ini dalam talian untuk dapat pautan. Sesiapa yang ada pautan boleh buka.',
 goOnline:'Simpan dalam talian',editLink:'Pautan boleh edit',viewLink:'Pautan lihat sahaja',ownerLink:'Pautan pemilik (simpan sendiri, jangan kongsi)',
 copy:'Salin',copied:'Disalin',on:'Hidup',off:'Mati',newLinks:'Tukar pautan baru',close:'Tutup',
 dbMissing:'Pangkalan data belum disediakan. Jalankan fail SQL "SETUP Planner (Supabase).sql" dahulu.',
 noAccess:'Pautan ini tidak sah atau sudah dimatikan oleh pemilik.',
 newPlan:'Pelan baru',myPlans:'Pelan saya',dupPlan:'Salin pelan ini',exportJson:'Simpan fail (.json)',importJson:'Buka fail (.json)',
 confirmNew:'Mula pelan baru? Pelan ini kekal dalam "Pelan saya".',confirmDel:'Padam {n} barang?',
 remoteNew:'Pelan dikemas kini oleh orang lain, versi terbaru dimuatkan',
 v3top:'Atas',v3angle:'Sudut',v3eye:'Paras mata',v3labels:'Label',v3roof:'Sorok bumbung',v3back:'Kembali ke 2D',
 total:'Jumlah',free:'kosong',none:'Tiada',h3d:'Tinggi 3D',ruler:'Ukur',area:'Luas',map:'Peta',catEdit:'Sunting',catDraw:'Lukis',zoneT:'Tanda luas',textT:'Teks',arrowT:'Anak panah',catMeasure:'Ukur',catMap:'Peta',catView:'Paparan',grab:'Bina dari peta',hideMap:'Sorok item peta',showMap:'Tunjuk item peta',resetMap:'Reset peta',clearMap:'Buang item peta',addTitle:'TAMBAH BARANG'
},
en:{
 app:'EVENT PLANNER',untitled:'New plan',
 v2d:'2D',v3d:'3D',undo:'Undo',redo:'Redo',share:'Share',exportPng:'Export PNG',menu:'Menu',
 tabTent:'Tents',tabBooth:'Booths',tabArea:'Areas',tabMisc:'Other',
 addHint:'Click to add in the middle, or drag onto the field',
 hint:'Middle mouse / 2-finger twist = turn the view · Wheel / pinch = zoom · drag empty space = move · Shift + drag (or ☑ Select many) = select many · round handle = rotate freely (Shift = 15°) · drag a size line = move it · double-click a line = hide',
 fit:'Fit all',grid:'Snap',hideIn:'Hide tent contents',showIn:'Show tent contents',shot:'Screenshot',dims:'Size lines',dimAuto:'Auto',dimAll:'All',dimNone:'None',
 under:'Satellite image',preview3d:'3D preview',full:'Enlarge',
 secSel:'SELECTED',secPlan:'PLAN',secCount:'COUNT',secUnder:'SATELLITE IMAGE',
 name:'Name',type:'Type',width:'Width',depth:'Length',rot:'Rotate',colour:'Colour',
 inside:'Inside this tent',nothingInside:'Empty',link:'Link (Site360 / 360)',open:'Open',
 showDims:'Show size lines',resetDims:'Reset lines',
 dup:'Copy',del:'Delete',group:'Combine',ungroup:'Split',array:'Repeat copy',across:'Across',rows:'Rows',gap:'Gap',make:'Make',
 nSel:'items selected',multi:'Select many',rotAll:'Rotate all',rotEach:'Rotate each',rotBy:'Rotate (degrees)',multiOn:'Select many: tap items to add/remove, drag on empty space to select an area',groupOf:'Group',members:'items',
 field:'Field',fieldSize:'Field size',planName:'Plan name',
 tents:'Tents',booths:'Booths',areas:'Marked areas',others:'Other',tentArea:'Tent area',used:'Field used',overlap:'overlapping / outside field',
 upload:'Upload image',calib:'Set scale',moveImg:'Move image',lockImg:'Lock image',opacity:'Opacity',imgWidth:'Image width',removeImg:'Remove image',
 calP1:'Click the first point on the image',calP2:'Click the second point',calAsk:'Real distance between these 2 points (in {u})?',
 underHelp:'Take a screenshot of the site from a satellite map (Google Maps), upload it, then use "Set scale" on something whose length you know.',
 saved:'Saved',saving:'Saving…',localOnly:'Saved on this device',offline:'No connection, saved on this device',viewOnly:'View only',
 shareTitle:'Share plan',shareIntro:'Save this plan online to get links. Anyone with a link can open it.',
 goOnline:'Save online',editLink:'Can edit link',viewLink:'View only link',ownerLink:'Owner link (keep it, do not share)',
 copy:'Copy',copied:'Copied',on:'On',off:'Off',newLinks:'Make new links',close:'Close',
 dbMissing:'The database is not set up yet. Run the SQL file "SETUP Planner (Supabase).sql" first.',
 noAccess:'This link is not valid or the owner turned it off.',
 newPlan:'New plan',myPlans:'My plans',dupPlan:'Copy this plan',exportJson:'Save file (.json)',importJson:'Open file (.json)',
 confirmNew:'Start a new plan? This plan stays in "My plans".',confirmDel:'Delete {n} items?',
 remoteNew:'Someone else updated the plan, the newest version is loaded',
 v3top:'Top',v3angle:'Angle',v3eye:'Eye level',v3labels:'Labels',v3roof:'Hide roof',v3back:'Back to 2D',
 total:'Total',free:'free',none:'None',h3d:'3D height',ruler:'Measure',area:'Area',map:'Map',catEdit:'Edit',catDraw:'Draw',zoneT:'Area mark',textT:'Text',arrowT:'Arrow',catMeasure:'Measure',catMap:'Map',catView:'View',grab:'Build from map',hideMap:'Hide map items',showMap:'Show map items',resetMap:'Reset map',clearMap:'Remove map items',addTitle:'ADD ITEMS'
}};
let LANG=localStorage.getItem('fp_lang')||'bm';
let UNIT=localStorage.getItem('fp_unit')||'m';
const FT=3.28084;
function t(k,vars){let s=(I18N[LANG]&&I18N[LANG][k])??I18N.bm[k]??k;if(vars)for(const v in vars)s=s.replace('{'+v+'}',vars[v]);return s;}
function nm(o){return o?(o[LANG]||o.bm):'';}
function applyI18n(root){root=root||document;document.documentElement.lang=LANG==='en'?'en':'ms';
 root.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));
 root.querySelectorAll('[data-tt]').forEach(e=>e.title=t(e.dataset.tt));
 root.querySelectorAll('[data-tp]').forEach(e=>e.placeholder=t(e.dataset.tp));}
/* length: metres in, text out */
function trimN(v,dp){return(+v.toFixed(dp)).toString();}
function toU(m){return UNIT==='ft'?m*FT:m;}
function fromU(v){return UNIT==='ft'?v/FT:v;}
function uName(){return UNIT==='ft'?'ft':'m';}
function fmtL(m){return UNIT==='ft'?trimN(m*FT,1)+' ft':trimN(m,2)+' m';}
function fmtN(m){return UNIT==='ft'?trimN(m*FT,1):trimN(m,2);}
function fmtWD(w,d){return fmtN(w)+' × '+fmtN(d)+' '+uName();}
function fmtA(m2){const v=UNIT==='ft'?m2*FT*FT:m2;return Math.round(v).toLocaleString('en-US')+(UNIT==='ft'?' ft²':' m²');}
window.fpLang=()=>LANG;
