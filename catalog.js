/* Freedome Planner: everything that can be placed. Sizes in metres. */
'use strict';
/* kind = how it is drawn (2D + 3D). cat = which tab. host = other things can go inside it. h = 3D height */
const CATALOG={
 // ---- tents
 mq10x10:{cat:'tent',kind:'marquee',n:{bm:'Marquee',en:'Marquee'},w:10,d:10,col:'#f2edff',h:3,host:1,grp:'marquee'},
 mq10x20:{cat:'tent',kind:'marquee',n:{bm:'Marquee',en:'Marquee'},w:20,d:10,col:'#f2edff',h:3,host:1,grp:'marquee'},
 mq15x30:{cat:'tent',kind:'marquee',n:{bm:'Marquee',en:'Marquee'},w:30,d:15,col:'#f2edff',h:3.5,host:1,grp:'marquee'},
 mq20x30:{cat:'tent',kind:'marquee',n:{bm:'Marquee',en:'Marquee'},w:30,d:20,col:'#f2edff',h:3.5,host:1,grp:'marquee'},
 mqp10:{cat:'tent',kind:'marquee',n:{bm:'Marquee + platform',en:'Marquee + platform'},w:10,d:10,col:'#f2edff',h:3,host:1,grp:'marquee',plat:.15,sw:0},
 mqp20:{cat:'tent',kind:'marquee',n:{bm:'Marquee + platform',en:'Marquee + platform'},w:20,d:10,col:'#f2edff',h:3,host:1,grp:'marquee',plat:.15,sw:0},
 mqpw:{cat:'tent',kind:'marquee',n:{bm:'Marquee + platform + dinding',en:'Marquee + platform + walls'},w:20,d:10,col:'#f2edff',h:3,host:1,grp:'marquee',plat:.15,sw:1},
 ar6:{cat:'tent',kind:'arabian',n:{bm:'Arabian',en:'Arabian'},w:6,d:6,col:'#ffe7b0',h:2.6,host:1,grp:'peak'},
 ar10:{cat:'tent',kind:'arabian',n:{bm:'Arabian',en:'Arabian'},w:10,d:10,col:'#ffe7b0',h:2.8,host:1,grp:'peak'},
 pg3:{cat:'tent',kind:'pagoda',n:{bm:'Pagoda',en:'Pagoda'},w:3,d:3,col:'#ffd6ec',h:2.5,host:1,grp:'peak'},
 pg5:{cat:'tent',kind:'pagoda',n:{bm:'Pagoda',en:'Pagoda'},w:5,d:5,col:'#ffd6ec',h:2.6,host:1,grp:'peak'},
 cn3:{cat:'tent',kind:'canopy',n:{bm:'Kanopi lipat',en:'Pop-up canopy'},w:3,d:3,col:'#4f7cff',h:2.4,host:1,grp:'peak'},
 // ---- inside tents
 sh3x3:{cat:'booth',kind:'shell',n:{bm:'Shell scheme',en:'Shell scheme'},w:3,d:3,col:'#22d3ee',h:2.5,auto:'B',grp:'shell'},
 sh3x2:{cat:'booth',kind:'shell',n:{bm:'Shell scheme',en:'Shell scheme'},w:3,d:2,col:'#22d3ee',h:2.5,auto:'B',grp:'shell'},
 sh3x3c:{cat:'booth',kind:'shell',n:{bm:'Shell scheme sudut',en:'Corner shell scheme'},w:3,d:3,col:'#22d3ee',h:2.5,auto:'B',grp:'shell',wl:'lb'},
 sh3x3o:{cat:'booth',kind:'shell',n:{bm:'Shell scheme terbuka',en:'Open shell scheme'},w:3,d:3,col:'#22d3ee',h:2.5,auto:'B',grp:'shell',wl:'b'},
 sh3x3n:{cat:'booth',kind:'shell',n:{bm:'Shell scheme tanpa dinding',en:'Shell scheme, no walls'},w:3,d:3,col:'#22d3ee',h:2.5,auto:'B',grp:'shell',wl:''},
 sh2x2:{cat:'booth',kind:'shell',n:{bm:'Shell scheme',en:'Shell scheme'},w:2,d:2,col:'#22d3ee',h:2.5,auto:'B',grp:'shell'},
 tb6:{cat:'booth',kind:'table',n:{bm:'Meja 6 kaki',en:'6 ft table'},w:1.83,d:.76,col:'#e3d3c2',h:.76,grp:'furn'},
 tbr:{cat:'booth',kind:'round',n:{bm:'Meja bulat',en:'Round table'},w:1.5,d:1.5,col:'#e3d3c2',h:.76,grp:'furn'},
 ctr:{cat:'booth',kind:'counter',n:{bm:'Kaunter',en:'Counter'},w:2,d:.6,col:'#a855f7',h:1,grp:'furn'},
 chr:{cat:'booth',kind:'chairs',n:{bm:'Kerusi (baris)',en:'Chairs (row)'},w:5,d:.5,col:'#b9addb',h:.9,grp:'furn'},
 // ---- areas (flat marks on the ground)
 mk3:{cat:'area',kind:'mark',n:{bm:'Petak',en:'Square'},w:3,d:3,col:'#22d3ee',h:0,grp:'mark'},
 park:{cat:'area',kind:'park',n:{bm:'Parkir',en:'Parking'},w:20,d:10,col:'#8a8fa3',h:0,grp:'mark'},
 crowd:{cat:'area',kind:'mark',n:{bm:'Penonton',en:'Audience'},w:12,d:8,col:'#5ef0a0',h:0,grp:'mark'},
 path:{cat:'area',kind:'path',n:{bm:'Laluan',en:'Walkway'},w:3,d:20,col:'#e9e2c9',h:0,grp:'mark'},
 wait:{cat:'area',kind:'mark',n:{bm:'Kawasan menunggu',en:'Waiting area'},w:6,d:4,col:'#7df3ff',h:0,grp:'mark'},
 queue:{cat:'area',kind:'mark',n:{bm:'Kawasan beratur',en:'Queue area'},w:6,d:3,col:'#ffd166',h:0,grp:'mark'},
 nogo:{cat:'area',kind:'mark',n:{bm:'Kawasan larangan',en:'No-go area'},w:6,d:6,col:'#ff3da5',h:0,grp:'mark'},
 // ---- vehicles (w = width, d = length; the front is at the top in 2D)
 ft36:{cat:'area',kind:'truck',n:{bm:'Food truck',en:'Food truck'},w:3,d:6,col:'#ff9a3d',h:2.7,grp:'veh'},
 bus40:{cat:'area',kind:'vehicle',vt:'bus',n:{bm:'Bas 40 kaki',en:'40 ft bus'},w:2.55,d:12.2,col:'#f5c542',h:3.8,grp:'veh'},
 busdd:{cat:'area',kind:'vehicle',vt:'dd',n:{bm:'Bas dua tingkat',en:'Double deck bus'},w:2.55,d:12,col:'#e23b3b',h:4.4,grp:'veh'},
 clinb:{cat:'area',kind:'vehicle',vt:'clinic',n:{bm:'Klinik bergerak (bas)',en:'Mobile clinic (bus)'},w:2.5,d:12,col:'#ffffff',h:3.8,grp:'veh'},
 clinv:{cat:'area',kind:'vehicle',vt:'clinic',n:{bm:'Klinik bergerak (van)',en:'Mobile clinic (van)'},w:2.2,d:6,col:'#ffffff',h:2.6,grp:'veh'},
 kitt:{cat:'area',kind:'vehicle',vt:'kitchen',n:{bm:'Dapur bergerak (treler)',en:'Mobile kitchen (trailer)'},w:2.5,d:6,col:'#ff9a3d',h:3,grp:'veh'},
 kitl:{cat:'area',kind:'vehicle',vt:'kitchen',n:{bm:'Dapur bergerak (lori)',en:'Mobile kitchen (lorry)'},w:2.5,d:10,col:'#ff9a3d',h:3.6,grp:'veh'},
 // ---- other
 stage:{cat:'misc',kind:'stage',n:{bm:'Pentas',en:'Stage'},w:8,d:6,col:'#c026d3',h:1,grp:'big'},
 led:{cat:'misc',kind:'screen',n:{bm:'Skrin LED',en:'LED screen'},w:4,d:.4,col:'#22d3ee',h:3,grp:'big'},
 toilet:{cat:'misc',kind:'box',n:{bm:'Tandas mudah alih',en:'Portable toilet'},w:1.2,d:1.2,col:'#5ef0a0',h:2.3,grp:'serv'},
 genset:{cat:'misc',kind:'box',n:{bm:'Genset',en:'Generator'},w:3,d:1.5,col:'#ffd166',h:1.8,grp:'serv'},
 bin:{cat:'misc',kind:'box',n:{bm:'Tong sampah',en:'Bin'},w:.6,d:.6,col:'#3fae6a',h:1,grp:'serv'},
 lamp:{cat:'misc',kind:'pole',n:{bm:'Tiang lampu',en:'Light pole'},w:.5,d:.5,col:'#ffd166',h:6,grp:'serv'},
 walk:{cat:'misc',kind:'walk',n:{bm:'Platform laluan',en:'Walkway platform'},w:1.2,d:6,col:'#c8a97e',h:.3,grp:'way'},
 gate:{cat:'misc',kind:'gate',n:{bm:'Pintu masuk',en:'Entrance'},w:5,d:1,col:'#5ef0a0',h:3.5,grp:'way'},
 fence:{cat:'misc',kind:'fence',n:{bm:'Pagar',en:'Fence'},w:10,d:.15,col:'#c9c3dd',h:1.2,grp:'way'},
 label:{cat:'misc',kind:'label',n:{bm:'Label teks',en:'Text label'},w:8,d:2,col:'#ffffff',h:0,grp:'way'},
 pin:{cat:'misc',kind:'pin',n:{bm:'Pin 360 (Site360)',en:'360 pin (Site360)'},w:1.6,d:1.6,col:'#ff3da5',h:2,grp:'way'},
 // ---- your own boxes (the size, name, colour and height are kept on each item)
 cbox:{cat:'mine',kind:'box',n:{bm:'Kotak sendiri',en:'My box'},w:3,d:3,col:'#a855f7',h:2,own:1},
 cmark:{cat:'mine',kind:'mark',n:{bm:'Tanda sendiri',en:'My mark'},w:3,d:3,col:'#22d3ee',h:0,own:1},
 ctent:{cat:'mine',kind:'marquee',n:{bm:'Khemah sendiri',en:'My tent'},w:10,d:10,col:'#f2edff',h:3,host:1,own:1}
};
const GROUPS={marquee:{bm:'MARQUEE (dinding terbuka)',en:'MARQUEE (open sides)'},peak:{bm:'ARABIAN / PAGODA / KANOPI',en:'ARABIAN / PAGODA / CANOPY'},
 shell:{bm:'SHELL SCHEME (masuk dalam khemah)',en:'SHELL SCHEME (goes inside a tent)'},furn:{bm:'PERABOT',en:'FURNITURE'},
 mark:{bm:'TANDA DI TANAH',en:'GROUND MARKS'},veh:{bm:'KENDERAAN',en:'VEHICLES'},big:{bm:'PENTAS & SKRIN',en:'STAGE & SCREEN'},serv:{bm:'KEMUDAHAN',en:'FACILITIES'},way:{bm:'LALUAN & LABEL',en:'WAYS & LABELS'}};
const KIND_LABEL={box:{bm:'Kotak (pepejal)',en:'Box (solid)'},mark:{bm:'Tanda lantai (rata)',en:'Floor mark (flat)'},marquee:{bm:'Khemah (boleh isi barang)',en:'Tent (can hold items)'}};
const OWN_TYPE={box:'cbox',mark:'cmark',marquee:'ctent'};
const SWATCH=['#f2edff','#ffd6ec','#ffe7b0','#22d3ee','#7df3ff','#a855f7','#c026d3','#ff3da5','#5ef0a0','#3fae6a','#ffd166','#ff9a3d','#4f7cff','#8a8fa3','#e3d3c2','#ffffff'];
/* solid things are checked for overlaps; flat marks are not */
function isSolid(d){return !['mark','path','park','label','pin','walk'].includes(d.kind);}
/* marquee options and its wall panels (one panel = pole to pole, usually 5 m) */
function mqOpt(it){const d=CATALOG[it.t]||{};return{plat:it.plat??d.plat??0,sw:it.sw??d.sw??0,bay:it.bay||d.bay||5,dr:it.dr||[]};}
function mqPanels(it){const o=mqOpt(it),hw=it.w/2,hd=it.d/2,out=[];
 const side=(k,L,f)=>{const n=Math.max(1,Math.round(L/o.bay)),s=L/n;for(let i=0;i<n;i++)out.push({k:k+i,a:f(i*s-L/2),b:f((i+1)*s-L/2),door:o.dr.includes(k+i)});};
 side('t',it.w,x=>[x,-hd]);side('b',it.w,x=>[x,hd]);side('l',it.d,y=>[-hw,y]);side('r',it.d,y=>[hw,y]);return out;}
window.CATALOG=CATALOG;window.mqOpt=mqOpt;window.mqPanels=mqPanels;
