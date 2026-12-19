/* =======================================================================
   STAR FORGE: BUILD IT
   The second way to play. Instead of picking finished parts, you make them:
   raw materials -> tools -> ship parts -> one ship -> fly it to a planet.
   Each planet hands over new materials, and those unlock the recipes for the
   next part of the ship and the next trip.

   - Recipes follow real logic (magnet + copper wire = motor, motor +
     propeller = thruster), and every finished item pops up one line on how
     it works, read aloud.
   - Every item is a few bricks snapped together, and a ship part looks the
     same in the recipe card as it does bolted onto the ship.
   - Building is dragging: the recipe card shows faded shadows of what goes
     in, you drag the matching piece out of your bin onto each shadow, and the
     last one snaps the new item out. Stuck for a few seconds and the right
     piece wiggles.
   - The flight between planets is the original game's flight. This file
     plugs into it through ALT (see index.html) and never changes it.
   ======================================================================= */
(function(){
'use strict';

/* ---------- bricks ---------- */
const K={grey:'#9BA19D',dgrey:'#6C6E68',black:'#1B2A34',white:'#F4F4F4',silver:'#A5A9B4',
 blue:'#0055BF',red:'#C91A09',dred:'#7B1C10',yel:'#F2CD37',org:'#FE8A18',tan:'#DEC69C',
 wood:'#7A5230',lwood:'#A8743F',copper:'#B8663A',copperL:'#DB8A52',iron:'#8A929C',ironL:'#AEB6BF',
 coal:'#222527',coalL:'#3C4043',glass:'#AEEFEC',ice:'#BDEBFF',ti:'#C9D6E8',tiD:'#93A6C2',
 rust:'#B5401C',rustL:'#D2652F',sand:'#E2CB96',sandL:'#EFDDB0',navy:'#1E3E78',tblue:'#7FD3F5',
 o2:'#2F6FD6',holo:'#8FD3FF'};
const B=(x,z,w,d,y,h,c,o)=>bx(x,z,w,d,y,h,c,undefined,o);
const S=(x,z,w,d,y,h,dir,c,o)=>sl(x,z,w,d,y,h,dir,c,undefined,o);
const CY=(x,z,r,y,h,c,o)=>cyl(x,z,r,y,h,c,undefined,o);
const GL={r:'glass'};
// a round bar lying along z: centre (x, y) in studs, radius in studs. tube()
// takes its height in plates, which squashes a circle into an ellipse.
const ZT=(x,yS,r,z,len,c,o)=>px(ring(0,0,r,(o&&o.n)||14).map(q=>[x+q[0],(yS+q[1])/0.4]),z,len,c,undefined,
  Object.assign({ax:'z',studs:false,smooth:true},o));
// a flat shape standing upright (x, y in studs), thin along z
const UP=(pts,z,th,c,o)=>px(pts.map(q=>[q[0],q[1]/0.4]),z,th,c,undefined,Object.assign({ax:'z',studs:false},o));
// shift bricks: dx, dz in studs, dy in plates
const mv=(ps,dx,dy,dz)=>ps.map(p=>{const q=Object.assign({},p);delete q._g;delete q._bb;delete q._g3;
  if((p.ax||'y')==='y'){q.pts=p.pts.map(a=>[a[0]+dx,a[1]+dz]);q.y=p.y+dy;}
  else{q.pts=p.pts.map(a=>[a[0]+dx,a[1]+dy]);q.y=p.y+dz;}
  if(p.figAt)q.figAt=[p.figAt[0]+dx,p.figAt[1]+dz,p.figAt[2]+dy];
  return q;});

/* ---------- what everything looks like ---------- */
const rock=(c1,c2)=>[B(-1,-1,2,2,0,4,c1),S(-2,-1,1,2,0,3,'w',c1),S(1,-1,1,2,0,3,'e',c2),
  S(-1,-2,2,1,0,3,'n',c2),S(-1,1,2,1,0,3,'s',c1),B(-1,-1,1,1,4,2,c2)];
const pile=(c1,c2)=>[B(-2,-2,4,4,0,1,c1),B(-1,-1,2,2,1,2,c2),S(-2,-1,1,2,1,2,'w',c1),S(1,-1,1,2,1,2,'e',c1),
  S(-1,-2,2,1,1,2,'n',c2),S(-1,1,2,1,1,2,'s',c1),CY(0,0,0.95,3,2,c2,{ts:0.22,n:10})];
const ingot=(c1,c2)=>[B(-2,-1,4,2,0,3,c1),S(-2,-1,1,2,3,2,'w',c1),B(-1,-1,2,2,3,2,c2),S(1,-1,1,2,3,2,'e',c1)];
const gasTank=(c1,band)=>[CY(0,0,1.2,0,7,c1,{n:16}),CY(0,0,1.24,4.6,1.2,band,{n:16}),
  CY(0,0,0.45,7,1.2,K.dgrey,{n:10}),B(-0.8,-0.2,1.6,0.4,8.2,0.6,K.red,{studs:false})];
function coil(){const o=[];for(let i=0;i<22;i++){const a=i/8*Math.PI*2;
  o.push(CY(Math.cos(a)*1.35,Math.sin(a)*1.35,0.5,i*0.3,1.1,i%3===2?K.copper:K.org,{n:8}));}return o;}
// a motor lying along z, shaft out the back (+z), its own magnet showing red at the front
const motorAt=(x,yS,z)=>[B(x-1,z-1.6,2,3.2,0,1,K.dgrey),
  ZT(x,yS,1.5,z-2,4,K.silver),ZT(x,yS,1.56,z-0.9,1.8,K.org),ZT(x,yS,1.4,z-2.4,0.4,K.red),
  ZT(x,yS,0.32,z+2,1.3,K.dgrey,{n:10})];
// a two-blade wooden propeller standing upright, painted tips, hub on the shaft
function propAt(x,yS,z){
  const bl=s=>[[-0.32,0.45*s],[0.32,0.45*s],[0.6,2.45*s],[-0.52,2.45*s]];
  const tip=s=>[[0.6,2.45*s],[0.32,3.05*s],[-0.25,3.05*s],[-0.52,2.45*s]];
  // tilted, so face-on it reads as a propeller and not a stick
  const A=0.62,ca=Math.cos(A),sa=Math.sin(A);
  const at=ps=>ps.map(q=>[x+q[0]*ca-q[1]*sa,yS+q[0]*sa+q[1]*ca]);
  return [UP(at(bl(1)),z,0.35,K.lwood),UP(at(bl(-1)),z,0.35,K.lwood),
    UP(at(tip(1)),z,0.35,K.yel),UP(at(tip(-1)),z,0.35,K.yel),ZT(x,yS,0.5,z-0.35,1.05,K.dgrey,{n:10})];
}
// a titanium capsule
const tankAt=(x,yS,z0,front)=>[ZT(x,yS,1.1,z0,5,K.ti),ZT(x,yS,1.13,z0+1.1,0.5,K.tiD),ZT(x,yS,1.13,z0+3.4,0.5,K.tiD),
  ...(front===false?[]:[ZT(x,yS,0.45,z0-0.6,0.6,K.ti,{ts:2.4})]),ZT(x,yS,1.1,z0+5,0.6,K.ti,{ts:0.4})];
const barrelAt=(x,yS,z0)=>[ZT(x,yS,0.5,z0,6,K.dgrey,{n:12}),ZT(x,yS,0.58,z0+0.6,0.4,K.silver,{n:12}),
  ZT(x,yS,0.58,z0+4.6,0.4,K.silver,{n:12}),ZT(x,yS,0.62,z0-0.4,0.4,K.black,{n:12})];
const lightningBolt=(z)=>UP([[-0.25,3.2],[0.55,3.2],[0.15,2.2],[0.65,2.2],[-0.45,0.4],[-0.1,1.7],[-0.6,1.7]],z,0.3,K.yel);

/* The ship. Nose at small z, tail at large z, the same frame as the original
   game, so the flight camera, hitbox and exhaust all work unchanged.
     cockpit -3..7 | hull 6..18 | thruster 18..24 behind the hull
     rocket on top of the hull, wings either side, blaster on the left wing,
     super magnet on the right, the force shield on the nose, the mega
     booster pods slung under the wings. */
const SHIP={
 hull:[B(-3,6,6,12,0,1,K.dgrey),B(-3,7,6,10,1,3,K.white),B(-3,17,6,1,1,4,K.dgrey),
   B(-3,7,2,10,4,1,K.white),B(-1,7,2,10,4,1,K.blue),B(1,7,2,10,4,1,K.white),
   B(-3.3,8,0.3,8,2.5,1.5,K.blue,{studs:false}),B(3,8,0.3,8,2.5,1.5,K.blue,{studs:false}),
   B(-2,16,1,1,5,1,K.red),B(1,16,1,1,5,1,K.red)],
 cockpit:[B(-2,1,4,6,0,4,K.white),S(-2,-2,4,3,0,4,'n',K.white),B(-1,-3,2,1,0,3,K.dgrey),
   B(-2.3,2,0.3,4,1.5,1.5,K.blue,{studs:false}),B(2,2,0.3,4,1.5,1.5,K.blue,{studs:false}),
   S(-2,1.5,4,2,4,4,'n',K.glass,GL),B(-2,3.5,4,3,4,4,K.glass,{r:'glass',studs:false}),
   ...pilotAt(0,5,4,PILOTS[0])],
 thruster:[...motorAt(0,1.6,20),...propAt(0,1.6,23.3)],
 rocket:[B(-0.75,12,1.5,2.5,5,0.6,K.dgrey,{studs:false}),...tankAt(0,3.3,10.6,false),
   ZT(0,3.3,0.2,8.6,2,K.red,{ts:5.5}),ZT(0,3.3,0.75,15.6,1.1,K.dgrey,{ts:1.45}),
   px([[1.05,13.6],[2.4,15.8],[2.4,16.5],[1.05,15.6]],7.6,0.5,K.red,undefined,{studs:false}),
   px([[-1.05,15.6],[-2.4,16.5],[-2.4,15.8],[-1.05,13.6]],7.6,0.5,K.red,undefined,{studs:false}),
   S(-0.12,13.4,0.24,2.4,10.8,3.4,'n',K.red)],
 wings:[...mirX([px([[-3,8],[-3,17],[-10,18.5],[-10,14.5]],1,1,K.blue),B(-10.6,14.4,0.6,4.2,1,2,K.red,{studs:false})]),
   B(-3,10,6,4,1,1,K.dgrey,{studs:false})],
 blaster:mv([B(-1,-1,2,5.5,0,1,K.dgrey),...barrelAt(0,0.9,-3.5),CY(0,3.5,0.95,1,4,K.white,{n:14}),
   CY(0,3.5,0.7,5,0.6,K.tblue,{n:14})],-7,2,13),
 shield:mv([ZT(0,0,0.55,0,0.8,K.dgrey,{n:12}),ZT(0,0,0.9,-0.9,0.9,K.org),ZT(0,0,0.97,-1.15,0.25,K.red),
   ZT(0,0,0.3,-2.3,1.15,K.tblue,{r:'glass',ts:3.6}),ZT(0,0,0.13,-2.5,0.2,K.yel,{n:8})],0,1.5,-3.8),
 supermagnet:mv([B(0,1,1,3,0,3,K.red),B(2,1,1,3,0,3,K.red),B(0,4,3,1,0,3,K.red),
   B(0,0,1,1,0,3,K.silver),B(2,0,1,1,0,3,K.silver),B(1,4,1,1,3,1,K.yel)],5.5,2,13.5),
 booster:[...[5.5,-5.5].flatMap(x=>[ZT(x,-0.6,1.0,12,7,K.white),ZT(x,-0.6,1.03,13.4,0.8,K.org),
   ZT(x,-0.6,1.03,16.6,0.8,K.org),ZT(x,-0.6,0.2,10.4,1.6,K.org,{ts:5}),ZT(x,-0.6,0.7,19,1.0,K.black,{ts:1.4})]),
   B(-5.5,15,11,1.5,-2.6,1.4,K.dgrey,{studs:false})],
};
// exhaust: where it comes out and what colour. A propeller blows air, not fire.
const AIR={glow:'#BFE6FF',flame:'#FFFFFF',flame2:'#CFEFFF'},HOT={glow:'#FFB040',flame:'#FFF6D0',flame2:'#FF8A2A'};
const NOZZLES={thruster:[{x:0,y:4,z:23.8,r:9,pal:AIR}],rocket:[{x:0,y:8.25,z:16.8,r:8}],
  booster:[{x:5.5,y:-1.5,z:20.1,r:9,pal:HOT},{x:-5.5,y:-1.5,z:20.1,r:9,pal:HOT}]};

/* ---------- items ---------- */
// kind: raw (found), tool (made once, used again and again), bit (made, used up), part (goes on the ship)
const ITEMS={
 iron:{name:'Iron',kind:'raw',model:ingot(K.iron,K.ironL)},
 copper:{name:'Copper',kind:'raw',model:rock(K.copper,K.copperL)},
 wood:{name:'Wood',kind:'raw',model:[ZT(0,1.1,1.1,-2.5,5,K.wood),ZT(0,1.1,0.92,-2.62,0.14,K.tan),
   ZT(0,1.1,0.92,2.48,0.14,K.tan),ZT(0,1.1,0.32,-2.7,0.1,K.lwood,{n:10})]},
 sand:{name:'Sand',kind:'raw',model:pile(K.sand,K.sandL)},
 coal:{name:'Coal',kind:'raw',model:[...rock(K.coal,K.coalL),B(1,1,1,1,0,2,K.coalL)]},
 magnet:{name:'Magnet',kind:'raw',model:[B(-2,-1,3,2,0,3,K.grey),B(1,-1,1,2,0,3,K.red)]},
 ice:{name:'Ice',kind:'raw',model:[B(-1,-1,2,2,0,6,K.ice,GL),B(1,-1,1,1,0,3,K.ice,GL),B(-2,0,1,1,0,3,K.ice,GL),B(-1,-1,1,1,6,3,K.ice,GL)]},
 titanium:{name:'Titanium',kind:'raw',model:[...rock(K.grey,'#B4B8B2'),CY(-0.3,-0.3,0.6,4,4.5,K.ti,{n:6,ts:0.35}),
   CY(0.7,0.5,0.45,3,3.5,K.tiD,{n:6,ts:0.35})]},
 rust:{name:'Red dust',kind:'raw',model:pile(K.rust,K.rustL)},
 dryice:{name:'Dry ice',kind:'raw',model:[CY(0,0,2.3,0,0.5,'#DDEBF5',{r:'glass',n:16}),B(-1,-1,2,2,0,4,K.white),
   B(1,-1,1,1,0,2,'#E2EAEF'),B(-2,0,1,1,0,2,'#E2EAEF'),B(-1,0,1,1,4,2,K.white)]},
 lightning:{name:'Lightning',kind:'raw',model:[CY(0,0,1.6,0,1,K.dgrey,{n:16}),CY(0,0,1.5,1,7,'#D8F0FF',{r:'glass',n:16}),
   CY(0,0,1.65,8,1.2,K.dgrey,{n:16}),lightningBolt(-0.15)]},
 hydrogen:{name:'Hydrogen',kind:'raw',model:gasTank(K.white,K.org)},
 ringice:{name:'Ring ice',kind:'raw',model:(function(){const o=[];for(let i=0;i<6;i++){const a=-0.9+i*0.36;
   o.push(B(Math.sin(a)*3.2-0.7,3.2-Math.cos(a)*3.2-0.7,1.4,1.4,0,i%2?3:2,i%3?'#E8F7FF':'#CDEBFF',{r:'glass',studs:false}));}return o;})()},

 hammer:{name:'Hammer',kind:'tool',model:[B(0,-1,1,5,0,2,K.lwood),B(-0.1,4,1.2,1.6,0,2.2,K.red,{studs:false}),
   B(-1,-3,3,2,0,4,K.dgrey),B(2,-3,0.5,2,0.5,3,K.silver,{studs:false})]},
 solar:{name:'Solar panel',kind:'tool',model:[B(-0.5,-0.5,1,1,0,2,K.dgrey),B(-3,-2,6,4,2,1,K.silver),
   ...[0,1,2].flatMap(i=>[0,1].map(j=>B(-2.8+i*2,-1.8+j*2,1.6,1.6,3,0.4,K.navy,{studs:false})))]},

 glass:{name:'Glass',kind:'bit',model:[B(-2.5,-0.5,5,1,0,1,K.dgrey),B(-2.5,-0.5,0.6,1,1,8,K.dgrey,{studs:false}),
   B(1.9,-0.5,0.6,1,1,8,K.dgrey,{studs:false}),B(-2.5,-0.5,5,1,9,1,K.dgrey),
   B(-1.9,-0.2,3.8,0.4,1,8,K.glass,{r:'glass',studs:false})]},
 wire:{name:'Copper wire',kind:'bit',model:coil()},
 motor:{name:'Motor',kind:'bit',model:motorAt(0,1.6,0)},
 propeller:{name:'Propeller',kind:'bit',model:propAt(0,3.1,0)},
 fuel:{name:'Rocket fuel',kind:'bit',model:[B(-1.5,-0.75,3,1.5,0,7,K.red,{studs:false}),
   B(-1.2,-0.3,0.4,0.6,7,1.5,K.dred,{studs:false}),B(0,-0.3,0.4,0.6,7,1.5,K.dred,{studs:false}),
   B(-1.2,-0.3,1.6,0.6,8.5,0.6,K.dred,{studs:false}),CY(1.0,0,0.35,7,1.6,K.yel,{n:10})]},
 tank:{name:'Fuel tank',kind:'bit',model:tankAt(0,1.1,-2.5)},
 barrel:{name:'Barrel',kind:'bit',model:barrelAt(0,0.6,-3)},
 oxygen:{name:'Oxygen',kind:'bit',model:gasTank(K.o2,K.white)},

 hull:{name:'Hull',kind:'part'},cockpit:{name:'Cockpit',kind:'part'},thruster:{name:'Thruster',kind:'part'},
 rocket:{name:'Rocket',kind:'part'},wings:{name:'Wings',kind:'part'},blaster:{name:'Blaster',kind:'part'},
 shield:{name:'Force shield',kind:'part'},supermagnet:{name:'Super magnet',kind:'part'},booster:{name:'Mega booster',kind:'part'},
};
for(const id in SHIP)ITEMS[id].model=SHIP[id];
// shown front-on rather than from the usual three-quarter angle
ITEMS.cockpit.front=true;ITEMS.propeller.yaw=0.35;ITEMS.thruster.yaw=2.4;ITEMS.glass.yaw=0.4;
ITEMS.lightning.yaw=0.25;ITEMS.shield.yaw=-2.3;

/* ---------- the trips ----------
   Each trip is built where you are, then flown to the next world, which
   hands over the materials the next trip needs. Copper, iron, sand, coal and
   magnets all come from Earth at the start; the rest you have to go and get. */
const START_BIN={iron:5,wood:4,sand:2,coal:2,copper:3,magnet:3};
const WORLDS=[
 {id:'earth',name:'Earth'},
 {id:'moon',name:'the Moon',title:'THE MOON',a:'#EDEDE6',b:'#5E5E58',c:'#ABABA3',craters:1,
  land:'LANDED ON THE MOON!',fact:'The Moon has ice hiding in deep craters where sunlight never reaches!',find:{ice:1,titanium:2}},
 {id:'mars',name:'Mars',title:'MARS',a:'#FFB08A',b:'#5E1A06',c:'#C9512A',craters:1,
  land:'LANDED ON MARS!',fact:'Mars is red because its dust is full of rust! Its ice caps have dry ice too.',find:{rust:1,dryice:1}},
 {id:'jupiter',name:'Jupiter',title:'JUPITER',a:'#F6E2C6',b:'#7E5034',c:'#D9A57A',bands:7,spot:'#C0583A',scoop:true,
  land:'MADE IT TO JUPITER!',fact:'Jupiter has no ground to land on. It is a giant ball of gas, so big that 1,300 Earths could fit inside!',
  find:{lightning:2,hydrogen:1}},
 {id:'saturn',name:'Saturn',title:'SATURN',a:'#FFF0C8',b:'#7E602A',c:'#E3C27A',bands:5,ring:1,scoop:true,
  land:'MADE IT TO SATURN!',fact:'Saturn\u2019s rings are billions of chunks of ice. Some are tiny as sand, some as big as a house!',find:{ringice:1}},
 {id:'neptune',name:'Neptune',title:'NEPTUNE',a:'#B4DCFF',b:'#0B2A6B',c:'#2F6FD6',bands:3,final:true,
  land:'YOU MADE IT TO NEPTUNE!',fact:'Neptune has the fastest winds in the whole solar system, faster than a jet plane!',find:{}},
];
const R=(out,ins,fact)=>({out,ins,fact});
const TRIPS=[
 [R('hammer',['iron','wood'],'A long handle makes the heavy head swing faster, so it hits harder!'),
  R('hull',['iron','iron','hammer'],'Hammer iron into flat plates and join them up. A hull keeps the air in and space out.'),
  R('glass',['sand','coal'],'Burn coal to get sand hotter than lava, and it melts into see-through glass!'),
  R('cockpit',['glass','wood'],'A round glass bubble is stronger than a flat window. The curve spreads the push all around.'),
  R('wire',['copper','hammer'],'Electricity flows through copper like water through a hose.'),
  R('motor',['magnet','wire'],'Electricity in the coil turns it into a magnet too. The magnets push and pull, and round it spins!'),
  R('propeller',['wood','wood'],'The Wright brothers glued layers of wood together for their propellers. Each blade is a little spinning wing.'),
  R('thruster',['motor','propeller'],'The motor spins the propeller and the blades shove air backward. Push air back, go forward!')],
 [R('wire',['copper','hammer'],'Copper is in almost every wire in your house.'),
  R('solar',['sand','wire'],'Solar panels are made of silicon, which comes from sand! Sunlight knocks tiny electrons loose and makes electricity.'),
  R('fuel',['ice','solar'],'Melt the ice and zap the water with electricity. It splits into hydrogen and oxygen: real rocket fuel!'),
  R('tank',['titanium','hammer'],'Titanium is as strong as steel but much lighter. Perfect for rockets!'),
  R('rocket',['fuel','tank'],'There is no air in space to push on. A rocket blasts hot gas out the back, and that shove sends you forward!')],
 [R('iron',['rust','coal'],'Rust is iron stuck to oxygen. Heat it with coal and the coal grabs the oxygen, leaving iron!'),
  R('wings',['iron','iron','hammer'],'Air on Mars is super thin, so anything that flies there needs big wings or really fast blades.'),
  R('barrel',['iron','hammer'],'A long, smooth barrel lets the gas push the shot for longer, so it flies faster.'),
  R('blaster',['barrel','dryice'],'Dry ice skips melting. It turns straight into gas that puffs up 800 times bigger. Pow!')],
 [R('wire',['copper','hammer'],'Copper wire is inside every motor, speaker and phone.'),
  R('shield',['magnet','wire','lightning'],'Earth has an invisible magnetic shield that pushes away harmful wind from the Sun. Now your ship has one too!'),
  R('supermagnet',['magnet','lightning'],'Scientists think lightning turned rocks into the very first magnets people ever found!')],
 [R('tank',['titanium','hammer'],'Titanium does not rust, so it stays strong for years out in space.'),
  R('oxygen',['ringice','solar'],'Melt the ice and zap it with electricity to get oxygen, the stuff fire needs to burn.'),
  R('booster',['hydrogen','oxygen','tank'],'Hydrogen and oxygen burn into plain water vapour. The Space Shuttle\u2019s main engines used them!')],
];
const ART={hammer:'a',hull:'a',cockpit:'a',motor:'a',propeller:'a',thruster:'a',wire:'',glass:'',solar:'a',
  fuel:'',tank:'a',rocket:'a',iron:'',wings:'',barrel:'a',blaster:'a',shield:'a',supermagnet:'a',oxygen:'',booster:'a'};
const PARTS_ALL=TRIPS.flat().filter(r=>ITEMS[r.out].kind==='part').map(r=>r.out);

/* ---------- progress, kept between visits ---------- */
const SAVE_KEY='sf-buildit-v1';
let St=null;
const fresh=()=>({v:1,trip:0,step:0,bin:Object.assign({},START_BIN),parts:[],phase:'build',fresh:[],saved:0});
function load(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
  if(s&&s.v===1&&s.bin&&Array.isArray(s.parts))return s;}catch(e){}return null;}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(St));}catch(e){}}
const has=id=>!!St&&St.parts.indexOf(id)>=0;
const recipes=()=>TRIPS[St.trip]||[];
const recipe=()=>recipes()[St.step]||null;
const dest=()=>WORLDS[Math.min(WORLDS.length-1,St.trip+1)];

/* ---------- sound and voice ---------- */
const pickSound=()=>pluck(720,0,0.09,0.1);
const nopeSound=()=>tone({f:330,f2:220,d:0.22,v:0.11,t:'triangle',send:0.15});
const popSound=()=>{tone({f:380,f2:1250,d:0.16,v:0.18,send:0.2});noise({f:2600,q:1.5,d:0.06,v:0.32,send:0.1});
  [784,988,1319].forEach((f,i)=>bell(f,0.12+i*0.07,0.08,0.45));};
// the facts are read aloud: he is seven and the sentences are long
function say(text){
  if(MUTED||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);
    u.rate=0.95;u.pitch=1.1;u.lang='en-US';speechSynthesis.speak(u);}catch(e){}
}
const hush=()=>{try{if(window.speechSynthesis)speechSynthesis.cancel();}catch(e){}};

/* ---------- pictures of items ---------- */
const PIC=new Map();
function thumb(id){
  let u=PIC.get(id);if(u)return u;
  const it=ITEMS[id],ps=it.model,f=thumbForge();
  if(f){try{
    f.setShip(ps,THEMES[0]);
    f.yaw=it.front?Math.PI-0.42:(it.yaw!==undefined?it.yaw:0.62);f.pitch=it.front?0.3:0.5;f.zoom=0.98;
    f.render(120,120,2,0);u=f.renderer.domElement.toDataURL();PIC.set(id,u);return u;}catch(e){TFORGE_DEAD=true;TFORGE=null;}}
  // no WebGL: the flat renderer. Not kept while the 3D one may still arrive.
  const N=110,cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d');
  const yaw=0.62,cs=Math.cos(yaw),sn=Math.sin(yaw);let ax=1e9,bx2=-1e9,ay=1e9,by=-1e9;
  try{for(const q of ps)for(const v of pieceGeom(q).V){const z=prj(v,cs,sn);
      if(z[0]<ax)ax=z[0];if(z[0]>bx2)bx2=z[0];if(z[1]<ay)ay=z[1];if(z[1]>by)by=z[1];}
    const sc=Math.min((N-12)/Math.max(1,bx2-ax),(N-12)/Math.max(1,by-ay));
    g.save();g.translate(N/2-(ax+bx2)*0.5*sc,N/2-(ay+by)*0.5*sc);g.scale(sc,sc);
    drawPieces(g,ps,THEMES[0],yaw);g.restore();}catch(e){}
  u=cv.toDataURL();if(TFORGE_DEAD||window.__mkForge||window.__forgeErr)PIC.set(id,u);
  return u;
}

/* ---------- the ship on the bench ----------
   Parts still to make on this trip stand in as see-through blue bricks, so
   the one ship you are building is always there to see. The camera frames
   the whole of this trip's ship, so it never moves as parts arrive. */
let hold=null;                     // a part on its way up to the ship, not landed yet
const ghost=ps=>ps.filter(p=>!p.fig).map(p=>{const q=Object.assign({},p,{c:K.holo,r:'glass'});
  delete q._g;delete q._bb;delete q._g3;return q;});
const tripParts=()=>recipes().filter(r=>ITEMS[r.out].kind==='part').map(r=>r.out);
const built=()=>St.parts.filter(id=>id!==hold);
function benchModel(){
  let out=[];for(const id of built())out=out.concat(SHIP[id]);
  if(St.phase!=='done')for(const id of tripParts())if(!built().includes(id))out=out.concat(ghost(SHIP[id]));
  return out;
}
function frameModel(){
  let out=[];const ids=new Set(St.parts.concat(St.phase==='done'?[]:tripParts()));
  for(const id of ids)out=out.concat(SHIP[id]);return out;
}
const flightModel=()=>{let out=[];for(const id of St.parts)out=out.concat(SHIP[id]);return out;};
let WF=null,WF_DEAD=false,wfKey='',wfFrame='',wfAnim=false,wdpr=0,benchYaw=0.75,spinV=0,benchDrag=null;
function wf(){
  if(WF||WF_DEAD)return WF;if(!window.__mkForge)return null;
  try{WF=window.__mkForge(document.createElement('canvas'),{blit:true,zoom:0.8});
    WF.onLand=pt=>{clackSound();if(pt&&shipBox)burst(shipBox.x+pt.x*shipBox.w,shipBox.y+pt.y*shipBox.h,26);};}
  catch(e){WF_DEAD=true;}
  return WF;
}
let shipBox=null;
function drawBench(r){
  const f=wf();
  if(f){
    if(!wdpr)wdpr=Math.min(2,DPR||1);
    try{
      const fk=St.trip+'|'+St.phase+'|'+St.parts.length;
      if(fk!==wfFrame){wfFrame=fk;f.setFrame(frameModel());}
      const k=built().join(',')+'|'+St.trip+'|'+St.phase;
      if(k!==wfKey){wfKey=k;f.setShip(benchModel(),THEMES[0],wfAnim);wfAnim=false;}
      f.yaw=benchYaw;f.pitch=0.42;f.render(r.w,r.h,wdpr,0);
      ctx.drawImage(f.renderer.domElement,r.x,r.y,r.w,r.h);return;
    }catch(e){WF_DEAD=true;WF=null;}
  }
  // the flat renderer
  const ps=benchModel();if(!ps.length)return;
  const q=Math.round(benchYaw*24)/24,sp=sprite('bi'+wfKey+'_'+q.toFixed(3),ps,THEMES[0],q,1.5,true,false);
  if(!sp||sp.empty)return;
  const sc=Math.min(r.w*0.86/sp.w,r.h*0.8/sp.h);
  ctx.save();ctx.translate(r.x+r.w/2,r.y+r.h/2);ctx.scale(sc,sc);ctx.translate(-(sp.ox+sp.w/2),-(sp.oy+sp.h/2));
  ctx.drawImage(sp.cv,sp.ox,sp.oy,sp.w,sp.h);ctx.restore();
}
function burst(x,y,n){
  const cols=['#FFD23F','#ffffff','#9FF3EE','#FF8FB8'];
  for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=2+Math.random()*4.4;
    sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1.5,r:2+Math.random()*2.6,life:30+Math.random()*18,max:48,c:cols[i%4],rot:Math.random()*3});}
  sparks.push({ring:1,x,y,r:6,life:15,max:15});
}

/* ---------- the workshop screen ---------- */
let filled=[],busy=false,drag=null,lastAct=0,hintOn=false,factNow=null,cardEnter=true;
const HINT_MS=5000;
const avail=id=>(St.bin[id]||0)-filled.filter(x=>x===id).length;
function binOrder(){
  const ids=Object.keys(ITEMS).filter(id=>(St.bin[id]||0)>0&&ITEMS[id].kind!=='part');
  const rank={raw:0,tool:1,bit:2};
  return ids.sort((a,b)=>rank[ITEMS[a].kind]-rank[ITEMS[b].kind]);
}
function tileHTML(id){
  const it=ITEMS[id],n=St.bin[id]||0,a=avail(id);
  return '<button class="bt pe'+(a<=0?' empty':'')+(St.fresh.indexOf(id)>=0?' new':'')+'" data-id="'+id+'">'+
    (it.kind==='tool'?'<span class="tl">🔧</span>':'')+
    '<img src="'+thumb(id)+'" alt="">'+(n>1?'<b class="n">×'+a+'</b>':'')+
    '<span class="nm">'+it.name+'</span></button>';
}
function route(){
  const d=dest(),rs=recipes();
  const dots=rs.map((r,i)=>'<i class="'+(i<St.step?'on':i===St.step&&St.phase==='build'?'now':'')+'"></i>').join('');
  return '<small>'+(St.trip===0?'FROM EARTH':'FROM '+WORLDS[St.trip].title)+'</small>NEXT STOP: '+d.title+
    (rs.length?'<span class="bi-dots">'+dots+'</span>':'');
}
function cardHTML(){
  if(St.phase==='ready'){
    return '<div class="bi-ct">Your ship is <b>READY!</b></div>'+
      '<button id="biGo" class="cta go pe bi-go">🚀 FLY TO '+dest().title+'!</button>';
  }
  const r=recipe();if(!r)return '';
  const it=ITEMS[r.out],art=ART[r.out]!==undefined?ART[r.out]:'a';
  const slots=r.ins.map((id,i)=>'<div class="slot'+(filled[i]?' full':'')+'" data-i="'+i+'">'+
     '<img class="'+(filled[i]?'':'sh')+'" src="'+thumb(id)+'" alt="">'+
     (ITEMS[id].kind==='tool'?'<span class="kp">🔧</span>':'')+'</div>').join('<span class="op">+</span>');
  return '<div class="bi-ct">Make '+(art?art+' ':'')+'<b>'+it.name.toUpperCase()+'</b>'+
      (it.kind==='part'?' <span class="pt">for the ship</span>':'')+'</div>'+
    '<div class="bi-row">'+slots+'<span class="op">=</span>'+
      '<div id="biOut" class="slot out"><img class="sh" src="'+thumb(r.out)+'" alt=""></div></div>'+
    (St.trip===0&&St.step===0?'<div class="bi-sub">Drag pieces from your bin onto the shadows 👆</div>':'');
}
function factHTML(){
  if(!factNow)return '';
  return '<img src="'+thumb(factNow.id)+'" alt=""><div class="ft"><b>'+ITEMS[factNow.id].name.toUpperCase()+'!</b>'+
    factNow.text+'</div><button class="say pe" aria-label="read it">🔊</button>';
}
function render(){
  if(scene!==SCENE.CRAFT)return;
  if(St.phase==='build'&&!recipe())St.phase='ready';
  const r=recipe();
  if(!busy)filled=r?new Array(r.ins.length).fill(null):[];
  hintOn=false;
  const tiles=binOrder().map(tileHTML).join('');
  ui.innerHTML='<div class="bi-ws">'+
    '<div class="bi-top"><button id="biHome" class="pill pe" aria-label="home">🏠</button>'+
      '<div class="bi-where">'+route()+'</div><div class="pills">'+muteBtn()+'</div></div>'+
    '<div class="bi-main">'+
      '<div id="biShip" class="bi-ship pe"><div id="biFact" class="bi-fact'+(factNow?' show':'')+'">'+factHTML()+'</div></div>'+
      '<div class="bi-side">'+
        '<div id="biCard" class="bi-card'+(cardEnter?' enter':'')+'">'+cardHTML()+'</div>'+
        (tiles?'<div id="biBin" class="bi-bin"><div class="bi-bl">YOUR BIN</div><div class="bi-tiles">'+tiles+'</div></div>':'')+
      '</div></div>'+
    '<div class="bid">'+BUILD_ID+'</div></div>';
  cardEnter=false;
  document.getElementById('biHome').onclick=()=>{tapSound();leave();};
  wireMute();
  const go=document.getElementById('biGo');if(go)go.onclick=()=>launch();
  wireFact();
  ui.querySelectorAll('.bt').forEach(b=>{b.onpointerdown=tileDown;b.onpointermove=tileMove;
    b.onpointerup=tileUp;b.onpointercancel=tileCancel;});
  const sh=document.getElementById('biShip');
  sh.onpointerdown=e=>{if(e.target.closest('.bi-fact'))return;benchDrag={x:e.clientX,id:e.pointerId};spinV=0;
    try{sh.setPointerCapture(e.pointerId);}catch(_){}};
  sh.onpointermove=e=>{if(!benchDrag||benchDrag.id!==e.pointerId)return;const dx=e.clientX-benchDrag.x;
    benchDrag.x=e.clientX;benchYaw+=dx*0.012;spinV=dx*0.012;};
  sh.onpointerup=sh.onpointercancel=()=>{benchDrag=null;};
  lastAct=performance.now();
}
function wireFact(){
  const fb=document.getElementById('biFact');if(!fb)return;
  fb.onclick=()=>{if(factNow)say(ITEMS[factNow.id].name+'! '+factNow.text);};
}
function showFact(id,text){
  factNow={id,text,t:performance.now()};
  const fb=document.getElementById('biFact');
  if(fb){fb.className='bi-fact';void fb.offsetWidth;fb.className='bi-fact show';fb.innerHTML=factHTML();wireFact();}
  say(ITEMS[id].name+'! '+text);
}
function refreshTiles(){
  ui.querySelectorAll('.bt').forEach(b=>{const id=b.dataset.id,a=avail(id),n=St.bin[id]||0;
    b.classList.toggle('empty',a<=0);const c=b.querySelector('.n');if(c)c.textContent='×'+a;
    if(n<=1&&c)c.remove();});
}

/* ---------- dragging pieces out of the bin ---------- */
const slotEls=()=>[...ui.querySelectorAll('.slot:not(.out)')];
function slotAt(x,y){
  const els=slotEls();let best=-1,bd=1e9;
  els.forEach((el,i)=>{const r=el.getBoundingClientRect(),m=18;
    if(x>=r.left-m&&x<=r.right+m&&y>=r.top-m&&y<=r.bottom+m){
      const d=Math.hypot(x-(r.left+r.width/2),y-(r.top+r.height/2));if(d<bd){bd=d;best=i;}}});
  return best;
}
const firstEmptyFor=id=>{const r=recipe();if(!r)return -1;
  for(let i=0;i<r.ins.length;i++)if(!filled[i]&&r.ins[i]===id)return i;return -1;};
function placeGhost(g,x,y){g.style.transform='translate('+(x-g._s/2)+'px,'+(y-g._s/2)+'px) scale(1.12)';}
function tileDown(e){
  if(busy||St.phase!=='build'||drag)return;
  const b=e.currentTarget,id=b.dataset.id;
  if(avail(id)<=0){b.classList.remove('no');void b.offsetWidth;b.classList.add('no');return;}
  e.preventDefault();audio();
  try{b.setPointerCapture(e.pointerId);}catch(_){}
  const im=b.querySelector('img').getBoundingClientRect();
  const g=document.createElement('img');g.src=thumb(id);g.className='bi-drag';
  g._s=Math.max(64,im.width*1.3);g.style.width=g.style.height=g._s+'px';
  document.body.appendChild(g);
  drag={id,b,g,x0:e.clientX,y0:e.clientY,moved:false,pid:e.pointerId};
  placeGhost(g,e.clientX,e.clientY);b.classList.add('lift');pickSound();
}
function tileMove(e){
  if(!drag||e.pointerId!==drag.pid)return;
  if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>9)drag.moved=true;
  placeGhost(drag.g,e.clientX,e.clientY);
  const hit=drag.moved?slotAt(e.clientX,e.clientY):-1;
  slotEls().forEach((el,i)=>el.classList.toggle('hov',i===hit&&!filled[i]));
}
function tileCancel(e){if(!drag||e.pointerId!==drag.pid)return;const d=drag;drag=null;sendBack(d);}
function tileUp(e){
  if(!drag||e.pointerId!==drag.pid)return;
  const d=drag;drag=null;slotEls().forEach(el=>el.classList.remove('hov'));
  const r=recipe();let si=-1;
  if(!d.moved){                                          // a tap: it goes where it fits
    si=firstEmptyFor(d.id);
    if(si<0){nope(d,-1);return;}
  }else{
    const hit=slotAt(e.clientX,e.clientY);
    if(hit<0){sendBack(d);return;}
    if(r.ins[hit]===d.id)si=filled[hit]?firstEmptyFor(d.id):hit;
    if(si<0){nope(d,filled[hit]?-1:hit);return;}
  }
  placeInto(si,d);
}
function sendBack(d,cb){
  d.b.classList.remove('lift');
  const r=d.b.querySelector('img').getBoundingClientRect(),g=d.g;
  g.style.transition='transform .28s cubic-bezier(.3,1.4,.5,1)';
  g.style.transform='translate('+(r.left+r.width/2-g._s/2)+'px,'+(r.top+r.height/2-g._s/2)+'px) scale(.8)';
  setTimeout(()=>{g.remove();if(cb)cb();},290);
}
function nope(d,slotIx){
  nopeSound();
  if(slotIx>=0){const el=slotEls()[slotIx];if(el){el.classList.remove('bad');void el.offsetWidth;el.classList.add('bad');}}
  sendBack(d,()=>{d.b.classList.remove('no');void d.b.offsetWidth;d.b.classList.add('no');});
}
function placeInto(si,d){
  const el=slotEls()[si];if(!el){sendBack(d);return;}
  filled[si]=d.id;d.b.classList.remove('lift');
  const fi=St.fresh.indexOf(d.id);if(fi>=0){St.fresh.splice(fi,1);d.b.classList.remove('new');}
  clearHint();lastAct=performance.now();refreshTiles();
  const r=el.getBoundingClientRect(),g=d.g;
  g.style.transition='transform .16s ease-out';
  g.style.transform='translate('+(r.left+r.width/2-g._s/2)+'px,'+(r.top+r.height/2-g._s/2)+'px) scale('+(r.width/g._s*0.9)+')';
  const done=filled.every(Boolean);
  if(done)busy=true;
  setTimeout(()=>{
    g.remove();el.classList.add('full');const im=el.querySelector('img');if(im)im.classList.remove('sh');
    clackSound();burst(r.left+r.width/2,r.top+r.height/2,10);
    if(done)setTimeout(make,240);
  },165);
}
function clearHint(){hintOn=false;ui.querySelectorAll('.bi-hint,.bi-want').forEach(el=>el.classList.remove('bi-hint','bi-want'));}
function tickHint(now){
  if(St.phase!=='build'||busy||drag||hintOn||now-lastAct<HINT_MS)return;
  const r=recipe();if(!r)return;
  const i=filled.findIndex(x=>!x);if(i<0)return;
  const t=ui.querySelector('.bt[data-id="'+r.ins[i]+'"]'),s=slotEls()[i];
  if(t)t.classList.add('bi-hint');if(s)s.classList.add('bi-want');hintOn=true;
}

/* ---------- the last piece goes in: POP ---------- */
function make(){
  const r=recipe(),out=document.getElementById('biOut');if(!r||!out){busy=false;return;}
  const o=out.getBoundingClientRect(),ox=o.left+o.width/2,oy=o.top+o.height/2;
  slotEls().forEach(el=>{const im=el.querySelector('img');if(!im)return;const q=im.getBoundingClientRect();
    im.style.transition='transform .3s ease-in,opacity .3s';
    im.style.transform='translate('+(ox-(q.left+q.width/2))+'px,'+(oy-(q.top+q.height/2))+'px) scale(.35)';
    im.style.opacity='0';});
  whooshSound();
  setTimeout(()=>{
    out.classList.add('made');const im=out.querySelector('img');if(im)im.classList.remove('sh');
    popSound();burst(ox,oy,30);
    // into the book: what went in is used up, tools go back in the bin
    for(const id of r.ins)if(ITEMS[id].kind!=='tool'){St.bin[id]--;if(St.bin[id]<=0)delete St.bin[id];}
    const part=ITEMS[r.out].kind==='part';
    if(part){St.parts.push(r.out);hold=r.out;}else St.bin[r.out]=(St.bin[r.out]||0)+1;
    St.step++;if(!recipe())St.phase='ready';
    save();
    showFact(r.out,r.fact);
    setTimeout(()=>deliver(r.out,part),950);
  },320);
}
function flyTo(src,toRect,scale,then){
  const q=src.getBoundingClientRect(),c=document.createElement('img');
  c.src=src.src;c.className='bi-fly';
  c.style.left=q.left+'px';c.style.top=q.top+'px';c.style.width=q.width+'px';c.style.height=q.height+'px';
  document.body.appendChild(c);void c.offsetWidth;
  c.style.transform='translate('+(toRect.left+toRect.width/2-(q.left+q.width/2))+'px,'+
    (toRect.top+toRect.height/2-(q.top+q.height/2))+'px) scale('+scale+')';
  c.style.opacity=scale<0.5?'0.2':'1';
  setTimeout(()=>{c.remove();if(then)then();},560);
}
function deliver(id,part){
  const out=document.getElementById('biOut'),im=out&&out.querySelector('img');
  const next=()=>{busy=false;cardEnter=true;render();};
  if(!im){hold=null;next();return;}
  if(part){
    const sb=document.getElementById('biShip').getBoundingClientRect();
    flyTo(im,sb,0.4,()=>{hold=null;wfAnim=true;whooshSound();});    // lands on the ship with a clack
    im.style.opacity='0';
    setTimeout(next,620);
  }else{
    // draw the bin with the new item in it first, so there is a tile to fly to
    busy=false;filled=[];cardEnter=true;
    const keep=im.cloneNode();const q=im.getBoundingClientRect();
    render();busy=true;
    const t=ui.querySelector('.bt[data-id="'+id+'"]');
    keep.style.cssText='position:fixed;left:'+q.left+'px;top:'+q.top+'px;width:'+q.width+'px;height:'+q.height+'px;z-index:49';
    document.body.appendChild(keep);
    if(t){const ti=t.querySelector('img');ti.style.opacity='0';
      flyTo(keep,ti.getBoundingClientRect(),0.75,()=>{ti.style.opacity='1';t.classList.add('arrive');busy=false;lastAct=performance.now();});
      keep.remove();}
    else{keep.remove();busy=false;}
  }
}

/* ---------- each frame ---------- */
function draw(){
  drawSky('build',[[0,'#101d47'],[0.55,'#0a1230'],[1,'#060a1c']],0.12);
  for(const s of stars){s.y+=0.15+s.z*0.3;s.tw+=0.05;if(s.y>H){s.y=0;s.x=Math.random()*W;}
    ctx.fillStyle='rgba(255,255,255,'+(0.2+s.z*0.5)*(0.6+0.4*Math.sin(s.tw))+')';
    ctx.beginPath();ctx.arc(s.x,s.y,s.s*0.7,0,7);ctx.fill();}
  if(!benchDrag){if(Math.abs(spinV)>0.0005){benchYaw+=spinV;spinV*=0.95;}else benchYaw+=0.0035;}
  const el=document.getElementById('biShip');
  if(el){const r=el.getBoundingClientRect();
    if(r.width>40&&r.height>40){
      shipBox={x:r.left,y:r.top,w:r.width,h:r.height};
      // a soft pool of light for it to stand in
      const cx=r.left+r.width/2,cy=r.top+r.height*0.66,pr=Math.min(r.width*0.42,r.height*0.7);
      const pg=ctx.createRadialGradient(cx,cy,4,cx,cy,pr);
      pg.addColorStop(0,'rgba(120,180,255,0.20)');pg.addColorStop(1,'rgba(120,180,255,0)');
      ctx.save();ctx.translate(cx,cy);ctx.scale(1,0.34);ctx.fillStyle=pg;ctx.beginPath();ctx.arc(0,0,pr,0,7);ctx.fill();ctx.restore();
      drawBench(shipBox);
    }}
  drawSparks();
  const now=performance.now();
  tickHint(now);
  if(factNow&&now-factNow.t>14000&&!busy){factNow=null;const fb=document.getElementById('biFact');if(fb)fb.className='bi-fact';}
}

/* ---------- flying between worlds ---------- */
const BLASTER=Math.max(0,DEFENSES.findIndex(d=>d.name==='Blaster'));
let keep=null;                      // the original game's settings, put back on the way out
function launch(){
  audio();hush();factNow=null;
  level=St.trip+1;flyMode='easy';chosenGadget='nova';
  chosenPower=has('supermagnet')?'magnet':'none';
  Object.assign(ship,{body:-1,wings:-1,cockpit:-1,engine:-1,tail:-1,pilot:-1,theme:0,
    defense:has('blaster')?BLASTER:-1});
  startMission();
}
const IMPL={
  pieces:flightModel,
  key:()=>St.parts.join(','),
  nozzles:()=>St.parts.flatMap(id=>NOZZLES[id]||[]),
  // on the landing screen it is the world you just reached, not the next one
  planet:()=>scene===SCENE.FLY&&fly&&fly.over&&fly.win&&St.trip>0?WORLDS[St.trip]:dest(),
  label:()=>'TO '+dest().title,
  tune(f){
    const th=has('booster')?2.2:has('rocket')?1.6:1;
    f.glide=6.4*(0.84+th*0.15);
    if(has('shield')){f.shield+=2;f.maxShield+=2;}
  },
  end(){fly.win?arrive():crashed();},
  after(){
    if(!fly.win){launch();return;}
    if(St.phase==='done')return;
    toBench();
  },
  draw,
};
function arrive(){
  const got=dest();
  St.trip++;St.step=0;St.saved=(St.saved||0)+(fly.rescued||0);
  St.fresh=[];
  for(const id in got.find||{}){St.bin[id]=(St.bin[id]||0)+got.find[id];St.fresh.push(id);}
  St.phase=got.final?'done':'land';
  save();
  const haul=Object.keys(got.find||{});
  const tiles=haul.map((id,i)=>'<div class="newp" style="animation:pop .4s '+(0.3+i*0.2)+'s cubic-bezier(.2,1.4,.4,1) both">'+
    '<span class="art"><img src="'+thumb(id)+'" alt=""></span><span class="nm">'+ITEMS[id].name+
    (got.find[id]>1?' ×'+got.find[id]:'')+'</span></div>').join('');
  ui.innerHTML='<div class="end">'+
    '<div class="end-t win bi-endt">'+got.land+'</div>'+
    '<div class="bi-pf">'+got.fact+'</div>'+
    (tiles?'<div class="lo-h">'+(got.scoop?'YOU SCOOPED UP':'YOU FOUND')+'</div><div class="newrow">'+tiles+'</div>':'')+
    (fly.rescued?'<div class="end-s">🧑‍🚀 '+fly.rescued+' saved</div>':'')+
    (got.final
      ?'<div class="end-s" style="text-align:center">You flew all the way to the last planet! 🏆</div>'+
        '<button id="biNew" class="cta go pe">🔄 BUILD A NEW SHIP</button>'+
        '<button id="biOut2" class="cta pe" style="font-size:16px;padding:11px 22px">🏠 HOME</button>'
      :'<button id="biOn" class="cta go pe">🔧 BUILD!</button>')+
    '</div>';
  haul.forEach((id,i)=>setTimeout(()=>grabSound(i+1),300+i*200));
  say(got.land.replace(/!$/,'')+'! '+got.fact);
  const on=document.getElementById('biOn');if(on)on.onclick=()=>{tapSound();toBench();};
  const nw=document.getElementById('biNew');if(nw)nw.onclick=()=>{tapSound();St=fresh();save();toBench();};
  const hm=document.getElementById('biOut2');if(hm)hm.onclick=()=>{tapSound();leave();};
}
function crashed(){
  const pct=Math.round(100*Math.min(1,fly.picked/Math.max(1,fly.goal)));
  ui.innerHTML='<div class="end">'+
    '<div class="end-t lose">'+(pct>=60?'SO CLOSE!':'OOPS!')+'</div>'+
    '<div class="end-s">💎 '+fly.picked+' of '+fly.goal+' gems</div>'+
    '<div class="endbar"><i style="width:'+pct+'%"></i></div>'+
    '<button id="biRetry" class="cta go pe">↻ TRY AGAIN</button>'+
    '<button id="biBench" class="cta pe" style="font-size:16px;padding:11px 22px">🔧 WORKSHOP</button></div>';
  document.getElementById('biRetry').onclick=()=>launch();
  document.getElementById('biBench').onclick=()=>{tapSound();toBench();};
}
function toBench(){
  hush();
  if(St.phase==='land')St.phase='build';
  if(St.phase==='build'&&!recipe())St.phase='ready';
  save();
  scene=SCENE.CRAFT;factNow=null;cardEnter=true;busy=false;hold=null;wfKey='';wfAnim=false;
  render();
}

/* ---------- in and out ---------- */
function enter(){
  audio();
  keep={ship:Object.assign({},ship),level,flyMode,chosenPower,chosenGadget,totalCrystals,hiScore,hiCombo,hiLevel};
  St=load()||fresh();
  if(St.phase==='land')St.phase='build';
  ALT=IMPL;
  toBench();
}
function leave(){
  hush();busy=false;drag=null;
  if(keep){Object.assign(ship,keep.ship);({level,flyMode,chosenPower,chosenGadget,totalCrystals,hiScore,hiCombo,hiLevel}=keep);keep=null;}
  ALT=null;showStart();
}
function status(){
  const s=load();if(!s)return {started:false,label:null};
  if(s.phase==='done')return {started:true,label:'You made it to Neptune! 🏆'};
  const d=WORLDS[Math.min(WORLDS.length-1,s.trip+1)];
  return {started:s.trip>0||s.step>0,label:(s.trip>0||s.step>0)?'Next stop: '+d.name+'!':null};
}
function preview(){let out=[];for(const id of PARTS_ALL)out=out.concat(SHIP[id]);return out;}

addEventListener('forge3d',()=>{PIC.clear();if(scene===SCENE.CRAFT&&!busy&&!drag)render();});

/* ---------- styles ---------- */
const css=document.createElement('style');
css.textContent=`
:root{--t:clamp(56px,15.5vw,74px);--s:clamp(58px,16.5vw,86px)}
.bi-ws{position:absolute;inset:0;display:flex;flex-direction:column}
.bi-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex:0 0 auto;
  padding:calc(10px + env(safe-area-inset-top)) 12px 2px}
.bi-top .pill{font-size:17px}
.bi-where{flex:1;min-width:0;text-align:center;color:#fff;font-weight:700;font-size:clamp(17px,4.8vw,24px);letter-spacing:.4px;
  paint-order:stroke fill;-webkit-text-stroke:5px #0a1330;text-shadow:0 3px 0 #0a1330;white-space:nowrap;line-height:1.1}
.bi-where small{display:block;font-size:12px;letter-spacing:1.5px;color:#9FB4D8;-webkit-text-stroke:0;text-shadow:none;font-weight:600}
.bi-dots{display:flex;gap:5px;justify-content:center;margin-top:5px}
.bi-dots i{width:11px;height:11px;border-radius:50%;background:#2A3E66;box-shadow:0 2px 0 #0E1A36}
.bi-dots i.on{background:var(--grn)}.bi-dots i.now{background:var(--yel);transform:scale(1.25)}
.bi-main{flex:1 1 auto;display:flex;flex-direction:column;min-height:0}
.bi-ship{position:relative;flex:1 1 auto;min-height:120px;touch-action:none;cursor:grab}
.bi-side{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;padding:0 10px calc(10px + env(safe-area-inset-bottom))}
.bi-card{position:relative;width:min(100%,520px);border-radius:22px;padding:9px 10px 12px;color:#fff;text-align:center;
  background-color:#1D4F9C;background-image:linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),
  linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:16px 16px;
  box-shadow:0 6px 0 #0F2C5E,0 12px 22px rgba(0,0,0,.45)}
.bi-card.enter{animation:bislide .4s cubic-bezier(.2,1.3,.4,1) both}
@keyframes bislide{from{transform:translateY(26px) scale(.9);opacity:0}to{transform:none;opacity:1}}
.bi-ct{font-size:clamp(17px,4.8vw,22px);font-weight:600;letter-spacing:.3px;margin-bottom:7px}
.bi-ct b{color:var(--yel);font-weight:700}
.bi-ct .pt{font-size:.72em;color:#BFD3F5;font-weight:600}
.bi-row{display:flex;align-items:center;justify-content:center;gap:clamp(3px,1.4vw,9px)}
.slot{position:relative;flex:0 0 auto;width:var(--s);height:var(--s);border-radius:18px;border:3px dashed rgba(255,255,255,.55);
  background:rgba(8,24,60,.35);display:flex;align-items:center;justify-content:center;transition:transform .12s,border-color .12s}
.slot img{width:90%;height:90%;display:block}
.slot img.sh{opacity:.3;filter:grayscale(.55) brightness(1.3)}
.slot.full{border-style:solid;border-color:#fff;background:rgba(255,255,255,.18)}
.slot.full img{animation:bisnap .3s cubic-bezier(.2,1.6,.4,1)}
@keyframes bisnap{from{transform:scale(1.4)}to{transform:scale(1)}}
.slot.out{width:calc(var(--s)*1.18);height:calc(var(--s)*1.18);border-color:rgba(255,210,63,.85)}
.slot.out.made{border-style:solid;border-color:var(--yel);background:rgba(255,210,63,.28)}
.slot.out.made img{animation:bipop .55s cubic-bezier(.2,1.6,.4,1)}
@keyframes bipop{0%{transform:scale(.3)}60%{transform:scale(1.3)}100%{transform:scale(1)}}
.slot.hov{border-color:var(--yel);transform:scale(1.08)}
.slot.bad{animation:bishake .36s}
.slot.bi-want{animation:bipulse 1.4s ease-in-out infinite;border-color:var(--yel)}
@keyframes bipulse{0%,100%{box-shadow:0 0 0 0 rgba(255,210,63,0)}50%{box-shadow:0 0 0 7px rgba(255,210,63,.5)}}
@keyframes bishake{0%,100%{transform:none}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
.slot .kp{position:absolute;top:-9px;right:-9px;font-size:13px;line-height:1;background:#0F2C5E;border-radius:999px;padding:4px 5px}
.op{color:#fff;font-size:clamp(22px,6vw,32px);font-weight:700;opacity:.9}
.bi-sub{margin-top:7px;font-size:14px;font-weight:600;color:#D6E4FF}
.bi-go{margin:4px 0 2px}
.bi-bin{width:min(100%,560px);margin-top:10px;background:rgba(5,10,28,.8);border:1px solid var(--line);border-radius:20px;padding:5px 6px 7px}
.bi-bl{color:#9FB4D8;font-size:11px;font-weight:700;letter-spacing:2px;text-align:center;margin-bottom:3px}
.bi-tiles{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
.bt{position:relative;width:var(--t);border:none;cursor:grab;border-radius:16px;padding:3px 2px 3px;background:#1C2E55;
  box-shadow:0 4px 0 #0C1630;touch-action:none;transition:opacity .15s}
.bt img{width:calc(var(--t) - 8px);height:calc(var(--t) - 8px);display:block;margin:0 auto;pointer-events:none}
.bt .n{position:absolute;top:2px;right:3px;color:#fff;font-size:12px;font-weight:700;background:rgba(0,0,0,.5);border-radius:999px;padding:0 5px}
.bt .tl{position:absolute;top:1px;left:3px;font-size:12px}
.bt .nm{display:block;color:#C3D3EF;font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
.bt.empty{opacity:.32}.bt.lift{opacity:.4}
.bt.new{box-shadow:0 4px 0 #0C1630,0 0 0 3px var(--pink),0 0 14px rgba(255,79,139,.8)}
.bt.no{animation:bishake .36s}
.bt.arrive{animation:bipop .5s cubic-bezier(.2,1.6,.4,1)}
.bt.bi-hint{animation:biwig 1.7s ease-in-out infinite;box-shadow:0 4px 0 #0C1630,0 0 0 3px var(--yel),0 0 18px rgba(255,210,63,.85);z-index:2}
@keyframes biwig{0%,60%,100%{transform:rotate(0)}8%{transform:rotate(-14deg) scale(1.12)}18%{transform:rotate(12deg) scale(1.12)}
  28%{transform:rotate(-9deg) scale(1.08)}38%{transform:rotate(6deg) scale(1.04)}48%{transform:rotate(-3deg)}}
.bi-drag{position:fixed;left:0;top:0;z-index:50;pointer-events:none;filter:drop-shadow(0 12px 12px rgba(0,0,0,.55))}
.bi-fly{position:fixed;z-index:49;pointer-events:none;transition:transform .55s cubic-bezier(.5,0,.6,1),opacity .55s}
.bi-fact{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);width:min(94%,540px);display:none;align-items:center;gap:9px;
  background:#FFFDF4;color:#1B2A34;border-radius:18px;padding:7px 8px 7px 7px;cursor:pointer;
  box-shadow:0 5px 0 rgba(0,0,0,.25),0 10px 24px rgba(0,0,0,.45)}
.bi-fact.show{display:flex;animation:bifact .45s cubic-bezier(.2,1.5,.4,1)}
@keyframes bifact{from{transform:translateX(-50%) scale(.6);opacity:0}to{transform:translateX(-50%) scale(1);opacity:1}}
.bi-fact img{width:52px;height:52px;flex:0 0 auto}
.bi-fact .ft{flex:1;font-size:clamp(14px,3.8vw,17px);font-weight:500;line-height:1.25;text-align:left}
.bi-fact .ft b{display:block;color:#D0450F;font-weight:700;letter-spacing:.4px}
.bi-fact .say{border:none;background:#E6ECF8;border-radius:999px;width:36px;height:36px;font-size:17px;cursor:pointer;flex:0 0 auto}
.bi-endt{font-size:clamp(30px,8.6vw,52px);text-align:center;line-height:1.05;padding:0 12px}
.bi-pf{color:#fff;font-size:clamp(16px,4.4vw,21px);font-weight:500;max-width:540px;text-align:center;line-height:1.3;
  text-shadow:0 2px 0 #0a1330}
@media (min-aspect-ratio:5/4){.bi-main{flex-direction:row}.bi-ship{flex:1 1 50%}
  .bi-side{flex:0 1 min(56%,580px);justify-content:center;padding-top:0}}
@media (max-height:470px){:root{--t:50px;--s:54px}.bi-bl,.bi-sub{display:none}.bi-ct{font-size:16px;margin-bottom:3px}
  .bi-bin{margin-top:6px}.bi-dots{margin-top:3px}.bi-where{font-size:17px}.bt .nm{font-size:10px}}
`;
document.head.appendChild(css);

window.BuildIt={enter,leave,status,preview,reset(){try{localStorage.removeItem(SAVE_KEY);}catch(e){}St=null;},
  // for the headless checks in tools/
  test:{state:()=>St,bench:(y)=>{if(y!==undefined){benchYaw=y;spinV=0;benchDrag={x:0,id:-1};}else benchDrag=null;return {yaw:benchYaw,box:shipBox};},trips:TRIPS,items:ITEMS,worlds:WORLDS,startBin:START_BIN,thumb,make:()=>{const r=recipe();
    if(!r||busy)return false;r.ins.forEach((id,i)=>{filled[i]=id;});busy=true;make();return true;}}};
if(scene===SCENE.START)showStart();
})();
