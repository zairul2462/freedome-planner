/* Freedome Planner: everything that can be placed. Sizes in metres. */
'use strict';
/* kind = how it is drawn (2D + 3D). cat = which tab. host = other things can go inside it. h = 3D height */
const CATALOG={
 // ---- suggested layouts (placed as a whole group of real items)
 sugg3:{cat:'tent',kind:'layout',lay:'site3',n:{bm:'Suggested layout: Pelan 3 (marquee 75 × 20 m + platform, VIP & artis berdinding, Foodfest)',en:'Suggested layout: Plan 3 (75 × 20 m marquee + platform, walled VIP & artist tents, Foodfest)'},w:140,d:86,col:'#ff3da5',h:0,grp:'sugg'},
 sugg2:{cat:'tent',kind:'layout',lay:'site',n:{bm:'Suggested layout: Tapak penuh (pameran, pentas, sukan rakyat, kabin, medik, RELA)',en:'Suggested layout: Full site (exhibition, stage, sukan rakyat, cabins, medic, RELA)'},w:143,d:73,col:'#ff3da5',h:0,grp:'sugg'},
 sugg1:{cat:'tent',kind:'layout',lay:'exst',n:{bm:'Suggested layout: Pameran + Pentas',en:'Suggested layout: Exhibition + Stage'},w:75,d:20,col:'#ff3da5',h:0,grp:'sugg'},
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
 // ---- 10 x 10 ft service canopies (sym = the mark drawn on the roof)
 cnmed:{cat:'tent',kind:'canopy',sym:'medic',n:{bm:'Khemah medik 10 × 10 kaki',en:'Medic tent 10 × 10 ft'},w:3.048,d:3.048,col:'#ffffff',h:2.4,host:1,grp:'svc'},
 cnrela:{cat:'tent',kind:'canopy',sym:'rela',n:{bm:'Khemah RELA 10 × 10 kaki',en:'RELA tent 10 × 10 ft'},w:3.048,d:3.048,col:'#1e3a8a',h:2.4,host:1,grp:'svc'},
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
 sofa:{cat:'booth',kind:'sofa',n:{bm:'Sofa VIP',en:'VIP sofa'},w:2,d:.9,col:'#d9c3a5',h:.85,grp:'furn'},
 chr:{cat:'booth',kind:'chairs',n:{bm:'Kerusi (baris)',en:'Chairs (row)'},w:5,d:.5,col:'#b9addb',h:.9,grp:'furn'},
 // ---- areas (flat marks on the ground)
 mk3:{cat:'area',kind:'mark',n:{bm:'Petak',en:'Square'},w:3,d:3,col:'#22d3ee',h:0,grp:'mark'},
 park:{cat:'area',kind:'park',n:{bm:'Parkir',en:'Parking'},w:20,d:10,col:'#8a8fa3',h:0,grp:'mark'},
 crowd:{cat:'area',kind:'mark',n:{bm:'Penonton',en:'Audience'},w:12,d:8,col:'#5ef0a0',h:0,grp:'mark'},
 path:{cat:'area',kind:'path',n:{bm:'Laluan',en:'Walkway'},w:3,d:20,col:'#e9e2c9',h:0,grp:'mark'},
 wait:{cat:'area',kind:'mark',n:{bm:'Kawasan menunggu',en:'Waiting area'},w:6,d:4,col:'#7df3ff',h:0,grp:'mark'},
 queue:{cat:'area',kind:'mark',n:{bm:'Kawasan beratur',en:'Queue area'},w:6,d:3,col:'#ffd166',h:0,grp:'mark'},
 zone:{cat:'area',kind:'zone',n:{bm:'Tanda luas',en:'Area mark'},w:10,d:10,col:'#ffd166',h:0,grp:'mark'},
 emerg:{cat:'area',kind:'mark',n:{bm:'Laluan kecemasan',en:'Emergency route'},w:2,d:20,col:'#ff9a3d',h:0,grp:'mark'},
 gsarea:{cat:'area',kind:'mark',n:{bm:'Tapak genset',en:'Generator area'},w:5,d:6,col:'#22d3ee',h:0,grp:'mark'},
 nogo:{cat:'area',kind:'mark',n:{bm:'Kawasan larangan',en:'No-go area'},w:6,d:6,col:'#ff3da5',h:0,grp:'mark'},
 // ---- vehicles (w = width, d = length; the front is at the top in 2D)
 ft36:{cat:'area',kind:'truck',n:{bm:'Food truck',en:'Food truck'},w:3,d:6,col:'#ff9a3d',h:2.7,grp:'veh'},
 bus40:{cat:'area',kind:'vehicle',vt:'bus',n:{bm:'Bas 40 kaki',en:'40 ft bus'},w:2.55,d:12.2,col:'#f5c542',h:3.8,grp:'veh'},
 busdd:{cat:'area',kind:'vehicle',vt:'dd',n:{bm:'Bas dua tingkat',en:'Double deck bus'},w:2.55,d:12,col:'#e23b3b',h:4.4,grp:'veh'},
 clinb:{cat:'area',kind:'vehicle',vt:'clinic',n:{bm:'Klinik bergerak (bas)',en:'Mobile clinic (bus)'},w:2.5,d:12,col:'#ffffff',h:3.8,grp:'veh'},
 clinv:{cat:'area',kind:'vehicle',vt:'clinic',n:{bm:'Klinik bergerak (van)',en:'Mobile clinic (van)'},w:2.2,d:6,col:'#ffffff',h:2.6,grp:'veh'},
 kitt:{cat:'area',kind:'vehicle',vt:'kitchen',n:{bm:'Dapur bergerak (treler)',en:'Mobile kitchen (trailer)'},w:2.5,d:6,col:'#ff9a3d',h:3,grp:'veh'},
 kitl:{cat:'area',kind:'vehicle',vt:'kitchen',n:{bm:'Dapur bergerak (lori)',en:'Mobile kitchen (lorry)'},w:2.5,d:10,col:'#ff9a3d',h:3.6,grp:'veh'},
 // ---- nature
 tree:{cat:'area',kind:'tree',n:{bm:'Pokok',en:'Tree'},w:6,d:6,col:'#3f8f3a',h:8,grp:'nat'},
 // ---- made by "Build from map" (not in the add list): pts = outline, -0.5..0.5 of the size
 mbld:{cat:'map',kind:'bldg',n:{bm:'Bangunan',en:'Building'},w:10,d:10,col:'#d8cfc4',h:6},
 mroad:{cat:'map',kind:'road',n:{bm:'Jalan',en:'Road'},w:6,d:20,col:'#5b5f66',h:0},
 mlot:{cat:'map',kind:'lot',n:{bm:'Tempat letak kereta',en:'Car park'},w:20,d:10,col:'#8a8fa3',h:0},
 // ---- other
 stage:{cat:'misc',kind:'stage',n:{bm:'Pentas',en:'Stage'},w:8,d:6,col:'#c026d3',h:1,grp:'big'},
 spk:{cat:'misc',kind:'box',n:{bm:'Speaker (line array)',en:'Speaker (line array)'},w:.7,d:.7,col:'#1c1c22',h:2.2,grp:'big'},
 led:{cat:'misc',kind:'screen',n:{bm:'Skrin LED',en:'LED screen'},w:4,d:.4,col:'#22d3ee',h:3,grp:'big'},
 cab40:{cat:'misc',kind:'cabin',n:{bm:'Kabin modular 40 × 20 kaki',en:'Modular cabin 40 × 20 ft'},w:12.19,d:6.1,col:'#f5c542',h:2.9,grp:'serv'},
 cab10:{cat:'misc',kind:'cabin',n:{bm:'Kabin kecil 10 × 8 kaki',en:'Small cabin 10 × 8 ft'},w:3.05,d:2.44,col:'#2d2d38',h:2.6,grp:'serv'},
 toilet:{cat:'misc',kind:'box',n:{bm:'Tandas mudah alih',en:'Portable toilet'},w:1.2,d:1.2,col:'#5ef0a0',h:2.3,grp:'serv'},
 genset:{cat:'misc',kind:'box',n:{bm:'Genset',en:'Generator'},w:3,d:1.5,col:'#ffd166',h:1.8,grp:'serv'},
 bin:{cat:'misc',kind:'box',n:{bm:'Tong sampah',en:'Bin'},w:.6,d:.6,col:'#3fae6a',h:1,grp:'serv'},
 lamp:{cat:'misc',kind:'pole',n:{bm:'Tiang lampu',en:'Light pole'},w:.5,d:.5,col:'#ffd166',h:6,grp:'serv'},
 walk:{cat:'misc',kind:'walk',n:{bm:'Platform laluan',en:'Walkway platform'},w:1.2,d:6,col:'#c8a97e',h:.3,grp:'way'},
 exitd:{cat:'misc',kind:'gate',n:{bm:'Pintu keluar kecemasan',en:'Emergency exit'},w:3,d:.6,col:'#16a34a',h:2.6,grp:'way'},
 gate:{cat:'misc',kind:'gate',n:{bm:'Pintu masuk',en:'Entrance'},w:5,d:1,col:'#5ef0a0',h:3.5,grp:'way'},
 fence:{cat:'misc',kind:'fence',n:{bm:'Pagar',en:'Fence'},w:10,d:.15,col:'#c9c3dd',h:1.2,grp:'way'},
 arrow:{cat:'misc',kind:'arrow',n:{bm:'Anak panah',en:'Arrow'},w:6,d:1.4,col:'#ff3da5',h:0,grp:'way'},
 label:{cat:'misc',kind:'label',n:{bm:'Label teks',en:'Text label'},w:8,d:2,col:'#ffffff',h:0,grp:'way'},
 pin:{cat:'misc',kind:'pin',n:{bm:'Pin 360 (Site360)',en:'360 pin (Site360)'},w:1.6,d:1.6,col:'#ff3da5',h:2,grp:'way'},
 // ---- people, to see the real scale (one person needs about 0.6 x 0.6 m standing)
 ppl1:{cat:'misc',kind:'people',n:{bm:'Orang (1)',en:'Person (1)'},w:.6,d:.6,col:'#4f7cff',h:1.7,grp:'ppl'},
 ppl10:{cat:'misc',kind:'people',n:{bm:'Kumpulan 10 orang',en:'Group of 10 people'},w:3,d:1.2,col:'#4f7cff',h:1.7,grp:'ppl'},
 ppl50:{cat:'misc',kind:'people',n:{bm:'Orang ramai (50)',en:'Crowd (50)'},w:6,d:3,col:'#4f7cff',h:1.7,grp:'ppl'},
 // ---- your own boxes (the size, name, colour and height are kept on each item)
 cbox:{cat:'mine',kind:'box',n:{bm:'Kotak sendiri',en:'My box'},w:3,d:3,col:'#a855f7',h:2,own:1},
 cmark:{cat:'mine',kind:'mark',n:{bm:'Tanda sendiri',en:'My mark'},w:3,d:3,col:'#22d3ee',h:0,own:1},
 ctent:{cat:'mine',kind:'marquee',n:{bm:'Khemah sendiri',en:'My tent'},w:10,d:10,col:'#f2edff',h:3,host:1,own:1}
};
const GROUPS={sugg:{bm:'SUGGESTED LAYOUT',en:'SUGGESTED LAYOUT'},marquee:{bm:'MARQUEE (dinding terbuka)',en:'MARQUEE (open sides)'},peak:{bm:'ARABIAN / PAGODA / KANOPI',en:'ARABIAN / PAGODA / CANOPY'},
 shell:{bm:'SHELL SCHEME (masuk dalam khemah)',en:'SHELL SCHEME (goes inside a tent)'},furn:{bm:'PERABOT',en:'FURNITURE'},
 mark:{bm:'TANDA DI TANAH',en:'GROUND MARKS'},veh:{bm:'KENDERAAN',en:'VEHICLES'},big:{bm:'PENTAS & SKRIN',en:'STAGE & SCREEN'},serv:{bm:'KEMUDAHAN',en:'FACILITIES'},way:{bm:'LALUAN & LABEL',en:'WAYS & LABELS'},ppl:{bm:'ORANG (untuk lihat skala)',en:'PEOPLE (to see the scale)'},nat:{bm:'ALAM',en:'NATURE'},svc:{bm:'MEDIK & RELA (10 × 10 kaki)',en:'MEDIC & RELA (10 × 10 ft)'}};
const KIND_LABEL={box:{bm:'Kotak (pepejal)',en:'Box (solid)'},mark:{bm:'Tanda lantai (rata)',en:'Floor mark (flat)'},marquee:{bm:'Khemah (boleh isi barang)',en:'Tent (can hold items)'}};
const OWN_TYPE={box:'cbox',mark:'cmark',marquee:'ctent'};
const SWATCH=['#f2edff','#ffd6ec','#ffe7b0','#22d3ee','#7df3ff','#a855f7','#c026d3','#ff3da5','#5ef0a0','#3fae6a','#ffd166','#ff9a3d','#4f7cff','#8a8fa3','#e3d3c2','#ffffff'];
/* solid things are checked for overlaps; flat marks are not */
function isSolid(d){return !['mark','path','park','label','pin','walk','people','road','lot','zone','arrow'].includes(d.kind);}
/* outline of a map item in local metres (roads: centre line; the size includes the road width) */
function polyL(it){const P=it.pts||[],k=it.k||(CATALOG[it.t]||{}).kind;if(k==='zone'&&!P.length){const hw=it.w/2,hd=it.d/2;return[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]];}if(k==='road'){const ww=it.ww||6,sx=Math.max(it.w-ww,0),sy=Math.max(it.d-ww,0);return P.map(p=>[p[0]*sx,p[1]*sy]);}return P.map(p=>[p[0]*it.w,p[1]*it.d]);}
/* people: one spot every 0.6 m, slightly shuffled so it looks like a real crowd. Local metres around the item centre. */
function pplSpots(it){const nx=Math.max(1,Math.round(it.w/.6)),ny=Math.max(1,Math.round(it.d/.6)),sx=it.w/nx,sy=it.d/ny,out=[];let s=7;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280-.5;};
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(out.length>=4000)return out;out.push([-it.w/2+(i+.5)*sx+(nx>1?rnd()*sx*.35:0),-it.d/2+(j+.5)*sy+(ny>1?rnd()*sy*.35:0),rnd()]);}return out;}
/* marquee options and its wall panels (one panel = pole to pole, usually 5 m) */
function mqOpt(it){const d=CATALOG[it.t]||{};return{plat:it.plat??d.plat??0,sw:it.sw??d.sw??0,bay:it.bay||d.bay||5,dr:it.dr||[],op:it.op||[]};}
function mqPanels(it){const o=mqOpt(it),hw=it.w/2,hd=it.d/2,out=[];
 const side=(k,L,f)=>{const n=Math.max(1,Math.round(L/o.bay)),s=L/n;for(let i=0;i<n;i++)out.push({k:k+i,a:f(i*s-L/2),b:f((i+1)*s-L/2),door:o.dr.includes(k+i),open:o.op.includes(k+i)&&!o.dr.includes(k+i)});};
 side('t',it.w,x=>[x,-hd]);side('b',it.w,x=>[x,hd]);side('l',it.d,y=>[-hw,y]);side('r',it.d,y=>[hw,y]);return out;}
/* suggested layouts: items in metres from the layout's top-left corner (x0,y0 = item top-left) */
const LAYOUTS={exst:{w:75,d:20,items:(()=>{const L=[],A=(t,n,x0,y0,w,d,o={})=>L.push({t,n,x:x0+w/2,y:y0+d/2,w,d,rot:0,...o});
 const blue='#1f8a96',red='#ef4b4b';
 A('mq20x30','TENT 1: EXHIBITION ZONE',0,0,21.3,20,{sw:1,plat:.15,dr:['l1','l2','r1','r2'],host:1});
 A('sh3x3o','E-GAMES ZONE',.1,.1,6,6,{col:'#2b8fd6'});
 ['TBC','mbs','AKN'].forEach((n,i)=>A('sh3x3',n,6.2+i*3.05,.1,3,3,{col:blue}));
 A('sh3x3','BAHESS',15.3,.1,5.9,6,{col:red});A('sh3x3','MCMC',15.3,13.9,5.9,6,{col:red,rot:180});
 ['TBC','TBC','UMS','ZUS','ICU'].forEach((n,i)=>A('sh3x3',n,.1+i*3.05,16.9,3,3,{col:blue,rot:180}));
 A('mk3','SUKAN RAKYAT',3.6,8,8,4,{col:'#c9c3dd'});['Carrom','Chess','Dam','Congkak'].forEach((n,i)=>A('tbr',n,4.05+i*1.95,9.45,1.1,1.1,{}));
 A('path','WALKWAY / GAP',21.3,0,5,20,{});
 A('mq20x30','TENT 2: STAGE & CROWD ZONE',26.3,0,48.7,20,{sw:1,plat:.15,dr:['l1','l2'],host:1});
 A('crowd','CROWD AREA (KERUSI)',27.3,2,22,16,{col:'#f4a6a6'});
 for(let i=0;i<15;i++)for(const yc of[5.85,14.15])L.push({t:'chr',n:'',x:28.6+i*1.4,y:yc,w:6.5,d:.5,rot:270});
 A('mk3','FIRESIDE / VIP',49.8,2,8,16,{col:'#f7b6b6'});
 A('mk3','WING 3.9 m',64.2,0,9.1,3.9,{col:'#ff8a8a'});A('mk3','WING 3.9 m',64.2,16.1,9.1,3.9,{col:'#ff8a8a'});
 A('stage','MAIN STAGE',64.2,3.9,9.1,12.2,{h:1.2});
 L.push({t:'led',n:'LED',x:73.9,y:10,w:9,d:.4,rot:90});
 return L;})()}};
LAYOUTS.site=(()=>{const OX=55,OY=20.5,L=[],A=(t,n,x0,y0,w,d,o={})=>L.push({t,n,x:OX+x0+w/2,y:OY+y0+d/2,w,d,rot:0,...o});
 const blue='#1f8a96',red='#ef4b4b';
 // main marquee: exhibition (left) + stage, VIP & crowd (right), 5 m transition between
 A('mq20x30','TENT 1: EXHIBITION ZONE',0,0,21.3,20,{sw:1,plat:.15,dr:['l1','l2','r1','r2'],host:1});
 A('sh3x3o','E-GAMES ZONE',.1,.1,6,6,{col:'#2b6cd6'});
 ['TBC','AKN','ANN'].forEach((n,i)=>A('sh3x3',n,6.2+i*3.05,.1,3,3,{col:blue}));
 A('sh3x3','BAHESS',15.3,.1,5.9,6,{col:red});A('sh3x3','MCMC',15.3,13.9,5.9,6,{col:red,rot:180});
 ['TBG','TBC','UMS','ZUS','ICU'].forEach((n,i)=>A('sh3x3',n,.1+i*3.05,16.9,3,3,{col:blue,rot:180}));
 A('mk3','TRADITIONAL GAMES ISLAND',5.6,8,8,4,{col:'#f3d9a8'});['Carrom','Chess','Dam','Congkak'].forEach((n,i)=>A('tbr',n,6.05+i*1.95,9.45,1.1,1.1,{}));
 A('path','VIP WALKWAY / TRANSITION ZONE',21.3,0,5,20,{col:'#f4b6c2'});
 A('mq20x30','TENT 2: STAGE, VIP & CROWD ZONE',26.3,0,48.7,20,{sw:1,plat:.15,dr:['l1','l2','t1','b7'],host:1});
 A('crowd','SEATING BLOCKS (220-360 PAX)',27.3,2,21,16,{col:'#c9c3dd'});
 for(let i=0;i<14;i++)for(const yc of[5.85,14.15])L.push({t:'chr',n:'',x:OX+28.6+i*1.4,y:OY+yc,w:6.5,d:.5,rot:270});
 A('mk3','VIP SEATING AREA',49.8,2,8,16,{col:'#f7b6b6'});
 for(let i=0;i<5;i++){L.push({t:'sofa',n:'',x:OX+52,y:OY+3.8+i*3.1,w:2,d:.9,rot:270,nod:1});L.push({t:'tbr',n:'',x:OX+53.4,y:OY+3.8+i*3.1,w:.6,d:.6,rot:0});}
 A('mk3','WING 3.9 m',64.2,0,9.1,3.9,{col:'#ff8a8a'});A('mk3','WING 3.9 m',64.2,16.1,9.1,3.9,{col:'#ff8a8a'});
 A('stage','MAIN STAGE',64.2,3.9,9.1,12.2,{h:1.2});
 L.push({t:'led',n:'LED',x:OX+73.9,y:OY+10,w:9,d:.4,rot:90});
 L.push({t:'led',n:'LED',x:OX+72.4,y:OY+2,w:3,d:.4,rot:90});L.push({t:'led',n:'LED',x:OX+72.4,y:OY+18,w:3,d:.4,rot:90});
 L.push({t:'spk',n:'',x:OX+62.6,y:OY+1.4,w:.7,d:.7,rot:0,nod:1});L.push({t:'spk',n:'',x:OX+62.6,y:OY+18.6,w:.7,d:.7,rot:0,nod:1});
 A('exitd','EMERGENCY EXIT',32.1,-1.1,3,.6,{});
 A('label','CABLE ROUTING (OUTSIDE TENT)',44,-3.2,22,1.6,{col:'#ffd166'});
 A('gate','VIP & ARTIS ENTRANCE',60.1,20.3,2.5,.8,{});
 // around the marquee
 A('emerg','LALUAN KECEMASAN / EMERGENCY ROUTE',75.4,0,2,20,{});
 A('gsarea','TAPAK GENSET',77.9,-1,5,6,{});A('genset','',78.9,.3,3,1.5,{});
 A('gsarea','TAPAK GENSET',35,-20,8,4,{});A('genset','',37,-18.8,3,1.5,{});
 A('cnrela','RELA',24.3,-16.9,3.048,3.048,{});
 A('gate','ENTRANCE (5 M)',21.3,20.3,5,.8,{});
 A('path','WALKWAY',21.3,21.3,5,31,{});
 A('mq15x30','GTT / FR MARQUEE TENT',5.8,23,15,15,{host:1});
 A('cnmed','MEDIC',1.5,24.5,3.048,3.048,{});
 A('cab40','MODULAR SEKRETARIAT',8.6,38.6,12.19,6.1,{col:'#f5c542'});
 A('cnrela','RELA',4.6,40.1,3.048,3.048,{});
 A('mk3','SUKAN RAKYAT',27.8,23,30,20,{col:'#7fd8c4'});
 A('path','PATHWAY 2 M (6 FT)',59.8,21.1,2,13,{});
 A('cab40','MODULAR VIP',62.3,21.4,12.19,6.1,{col:'#3fae6a'});
 A('cab40','MODULAR ARTIS',62.3,28.1,12.19,6.1,{col:'#3fae6a'});
 A('cab10','PROP MAKANAN',75,23.2,3.05,2.44,{});A('cab10','WARDROBE ARTIS',75,29.9,3.05,2.44,{});
 // left: car park, medic, RELA
 A('park','PARKIR',-55,1.5,33,37,{});
 A('cnmed','MEDIC',-17.8,4.4,3.048,3.048,{});
 A('cnrela','RELA',-16.8,33.4,3.048,3.048,{});
 return{w:143,d:73,items:L};})();
/* plan 3 (from the user's site plan): one 75 x 20 m marquee on a platform, open sides; VIP + artis tents with platform and walls */
LAYOUTS.site3=(()=>{const OX=58,OY=33,L=[],A=(t,n,x0,y0,w,d,o={})=>L.push({t,n,x:OX+x0+w/2,y:OY+y0+d/2,w,d,rot:0,...o});
 const teal='#1f8a96',red='#e04848',U={nod:1};
 // the big marquee: 75 x 20 m, platform, no walls
 A('mq20x30','MARQUEE UTAMA (PLATFORM)',0,0,75,20,{sw:0,plat:.15,host:1});
 A('label','ZON PAMERAN',0,-4.4,27,2.2,{col:'#9db8ff'});A('label','ZON PENTAS & PENONTON',32,-4.4,43,2.2,{col:'#9db8ff'});
 // exhibition zone
 A('sh3x3o','E-GAMES',.2,.2,9,7,{col:'#2b6cd6'});
 ['TBC','MBS','AKM'].forEach((n,i)=>A('sh3x3',n,9.35+i*3.05,.2,3,3,{col:teal}));
 A('sh3x3','BHESS',18.6,.2,8.2,7,{col:red});
 A('mk3','SUKAN RAKYAT INDOOR',9.5,8.4,9,4.2,{col:'#f3d9a8'});['Carrom','Catur','Dam','Congkak'].forEach((n,i)=>A('tbr',n,9.95+i*2.1,9.95,1.1,1.1,{}));
 ['TBC','TBC','UMS','ZUS','ICU'].forEach((n,i)=>A('sh3x3',n,.2+i*3.05,16.8,3,3,{col:teal,rot:180}));
 A('sh3x3','MCMC',18.6,12.8,8.2,7,{col:red,rot:180});
 // 5 m walkway + FOH
 A('path','LALUAN (5 M)',27,0,5,20,{col:'#f4b6c2'});
 A('cbox','FOH',27.8,.6,3.4,2,{col:'#4a4a55',h:1.2});
 // seats, VIP, stage
 A('crowd','TEMPAT DUDUK',33,1.5,20,17,{col:'#c9c3dd'});
 for(let i=0;i<14;i++)for(const y0 of[2,12])A('chr','',33.8+i*1.35,y0+2.75,6,.5,{rot:270});
 A('mk3','VIP',54.6,1.5,4,17,{col:'#f7b6b6'});
 for(let i=0;i<5;i++)A('sofa','',55.6,3+i*3.1,2,.9,{rot:270,...U});
 A('stage','PENTAS UTAMA',62.3,4,10,12,{h:1.2});
 A('led','LED',68.3,9.8,9,.4,{rot:90});
 A('spk','',61.4,2.2,.7,.7,U);A('spk','',61.4,17.1,.7,.7,U);
 // doors and routes
 A('exitd','EXIT',33.2,-1.1,3,.6,{});
 A('gate','PINTU UTAMA',27,20.3,5,.8,{});
 A('gate','PINTU VIP / ARTIS',65.5,20.3,3,.8,{});
 A('emerg','LALUAN KECEMASAN',75.4,0,2,20,{});
 // generators + RELA at the top
 A('gsarea','GENERATOR',77.8,-8.4,5,7,{});A('genset','',78.8,-6.2,3,1.5,{rot:90});
 A('gsarea','GENERATOR',44.5,-32.5,8,4.5,{});A('genset','',47,-31,3,1.5,U);
 A('cnrela','RELA',33.5,-27.5,3.048,3.048,{});
 // below the marquee
 A('path','LALUAN VIP (5 M)',27,21.3,5,31.5,{col:'#c9c6bd'});
 A('cnmed','MEDIC',5.5,24.2,3.048,3.048,{});
 A('mq10x10','KHEMAH GTT & VR',16.3,22.4,10,10,{col:'#b57ee6',host:1});
 A('cab40','MODULAR SEKRETARIAT',14.2,33.4,12.19,6.1,{col:'#f5c542'});
 A('cnrela','RELA',10.6,34.9,3.048,3.048,{});
 A('mqpw','MODULAR VIP',33,27.9,10,5,{col:'#e8f7ea',sw:1,plat:.15,dr:['t0'],host:1});
 A('cab10','PREP MAKANAN',43.5,28.9,3.05,2.44,{});
 A('mqpw','MODULAR ARTIS',50.5,24.2,10,5,{col:'#e8f7ea',sw:1,plat:.15,dr:['t1'],host:1});
 A('cab10','WARDROBE ARTIS',61,25.2,3.05,2.44,{});
 // car park: Jualan Rahmah + Foodfest stalls, medic, RELA
 A('park','PARKIR',-58,-8,44,50,{});
 A('label','JUALAN RAHMAH',-33.5,-4.8,12.5,2,{col:'#ff6fa3'});
 for(let i=0;i<4;i++)A('cn3','',-33.5+i*3.15,-1.6,3,3,{col:'#d6336c',...U});
 for(const x0 of[-34.6,-31.55,-22.6,-19.55])for(let j=0;j<11;j++)A('cn3','',x0,4.5+j*3.05,3,3,{col:'#f5c542',...U});
 A('label','FOODFEST',-35,38.6,19.5,2.2,{col:'#ffd166'});
 A('cnmed','MEDIC',-15.3,-1.6,3.048,3.048,{});
 A('cnrela','RELA',-15.3,35,3.048,3.048,{});
 return{w:140,d:86,items:L};})();
function layoutItems(key){const Ly=LAYOUTS[key];return Ly?Ly.items.map(s=>({...s,x:s.x-Ly.w/2,y:s.y-Ly.d/2})):[];}
window.CATALOG=CATALOG;window.layoutItems=layoutItems;window.mqOpt=mqOpt;window.mqPanels=mqPanels;window.pplSpots=pplSpots;window.polyL=polyL;
