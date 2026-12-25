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

/* ---------- chapter 2: the big explorer ----------
   Once ship 1 reaches Neptune, a second, bigger ship: two pilots, a drill,
   a robot arm, a freeze ray, its own battery pack, and a welder to build it
   with. Same frame as ship 1, nose at small z:
     drill -11..-5 | bridge -5..5 | big hull 5..24 | ion engines 24..31 */
const K2={grn:'#3BB54A',zinc:'#A9B8C8',zincL:'#CBD5DF',xe:'#B79CFF',dia:'#E8FBFF',n2:'#F1E6FF',
 dust:'#7D746A',dustL:'#A3988B',glow:'#5CFF9A',goo:'#FF5FCF',gooL:'#FF9BE6',ion:'#3FA0FF',
 steel:'#B7C3CF',steelD:'#8D9BA8',purple:'#5B2A86'};
// an upright battery cell: green, a black band, a silver nub on top
const battAt=(x,z,y,r)=>[CY(x,z,r,y,5,K2.grn,{n:14}),CY(x,z,r+0.03,y,0.8,K.black,{n:14}),
  CY(x,z,r*0.8,y+5,0.4,K.silver,{n:12}),CY(x,z,0.3,y+5.4,0.7,K.silver,{n:8})];
const SHIP2={
 bighull:[B(-4,5,8,19,0,1,K.dgrey),B(-4,6,8,17,1,4,K.white),B(-4,5,8,1,1,5,K.dgrey),B(-4,23,8,1,1,5,K.dgrey),
   B(-4,6,3,17,5,1,K.white),B(-1,6,2,17,5,1,K.org),B(1,6,3,17,5,1,K.white),
   S(-5,7,1,15,0,4,'w',K.white),S(4,7,1,15,0,4,'e',K.white),
   B(-3,21.5,1,1,6,1,K.red),B(2,21.5,1,1,6,1,K.red)],
 bridge:[B(-3,-1,6,6,0,4,K.white),S(-3,-4,6,3,0,4,'n',K.white),B(-1.5,-5,3,1,0,3,K.dgrey),
   B(-3.3,0,0.3,4,1.5,1.5,K.org,{studs:false}),B(3,0,0.3,4,1.5,1.5,K.org,{studs:false}),
   S(-3,-0.5,6,2,4,4,'n',K.glass,GL),B(-3,1.5,6,3.5,4,4,K.glass,{r:'glass',studs:false}),
   ...pilotAt(-1.3,3.2,4,PILOTS[0]),...pilotAt(1.3,3.2,4,PILOTS[1])],
 ion:[B(-4,24,8,1,0,3,K.dgrey),...[-2.3,2.3].flatMap(x=>[ZT(x,0.9,1.25,24.6,5,K.silver),
   ZT(x,0.9,1.3,25.6,0.5,K2.ion),ZT(x,0.9,1.3,27.4,0.5,K2.ion),
   ZT(x,0.9,1.05,29.6,0.9,K.dgrey,{ts:1.25}),ZT(x,0.9,0.85,30.3,0.25,K.tblue,{r:'glass'})])],
 drill:[ZT(0,0.6,1.0,-6.2,1.2,K.org),ZT(0,0.6,1.08,-5.6,0.3,K.dgrey),
   ZT(0,0.6,0.1,-10.6,4.4,K.silver,{ts:8.5}),ZT(0,0.6,0.7,-7.4,0.35,K.dgrey,{n:10}),
   ZT(0,0.6,0.45,-8.7,0.35,K.dgrey,{n:10}),ZT(0,0.6,0.06,-11.2,0.65,K2.dia,{r:'glass',ts:2.2,n:8})],
 freeze:[B(-6.3,9,1.3,4,1,2,K.dgrey),ZT(-6.6,1.2,0.95,9.5,4.5,K2.n2),ZT(-6.6,1.2,1.0,10.3,0.4,K.tblue),
   ZT(-6.6,1.2,1.0,12.6,0.4,K.tblue),ZT(-6.6,1.2,0.42,4,5.5,K.white,{n:12}),
   ZT(-6.6,1.2,0.6,4.6,0.35,K.tblue,{r:'glass',n:12}),ZT(-6.6,1.2,0.6,5.6,0.35,K.tblue,{r:'glass',n:12}),
   ZT(-6.6,1.2,0.5,3.4,0.6,K.ice,{r:'glass',ts:1.3})],
 arm:[B(5,7,2.5,3,0,3,K.dgrey),CY(6.25,8.5,1.0,3,2,K.yel),CY(6.25,8.5,0.6,5,1.2,K.dgrey),
   B(5.75,2.5,1,6.5,5.4,1.5,K.yel),CY(6.25,2.5,0.7,4.6,2.6,K.dgrey),B(5.75,-2.5,1,5,4.4,1.5,K.yel),
   CY(6.25,-2.5,0.55,4,2.2,K.dgrey),B(5.2,-4.3,0.5,1.8,3.2,3,K.dgrey),B(6.8,-4.3,0.5,1.8,3.2,3,K.dgrey),
   B(5.2,-3.2,2.1,0.7,3.6,2,K.dgrey)],
 battpack:[B(-3,15,6,5,6,1,K.dgrey),B(-3,15,6,0.3,7,1.2,K.yel,{studs:false}),
   ...[-2,0,2].flatMap(x=>battAt(x,17.5,7,0.85))],
 lights:[...mirX([B(-4,-2.5,1,2.5,1,2,K.dgrey),ZT(-3.5,0.8,0.5,-3.6,1.1,K2.glow,{r:'glass',n:6,ts:1.25})])],
 legs:[...[[-3.2,8],[3.2,8],[-3.2,21],[3.2,21]].flatMap(([x,z])=>[B(x-0.4,z-0.4,0.8,0.8,-4,4,K.dgrey),
   B(x-0.6,z-0.6,1.2,1.2,-2.6,0.8,K.org),CY(x,z,0.95,-5.2,1.2,K2.goo,{n:12})])],
};
// an ion engine's glow is blue, and real ones glow blue too
NOZZLES.ion=[-2.3,2.3].map(x=>({x,y:2.25,z:30.6,r:9,pal:{glow:'#5AB8FF',flame:'#F2FBFF',flame2:'#6FC4FF'}}));
Object.assign(ITEMS,{
 zinc:{name:'Zinc',kind:'raw',model:[B(-2,-1.5,4,3,0,1,K2.zinc),B(-1.8,-1.3,3.6,2.6,1,1,K2.zincL),B(-1.6,-1.1,3.2,2.2,2,1,K2.zinc)]},
 xenon:{name:'Xenon gas',kind:'raw',model:[CY(0,0,1.2,0,1,K.dgrey,{n:16}),CY(0,0,1.1,1,6,K2.xe,{r:'glass',n:16}),
   CY(0,0,0.55,2.5,3,'#8F6BFF',{n:12}),CY(0,0,1.25,7,1,K.dgrey,{n:16}),CY(0,0,0.4,8,1,K.silver,{n:10})]},
 diamond:{name:'Diamond',kind:'raw',model:[B(-1,-1,2,2,0,1.5,K.black),CY(0,0,0.15,1.5,4,'#BFEFFF',{r:'glass',n:8,ts:13}),
   CY(0,0,1.95,5.5,1.6,'#BFEFFF',{r:'glass',n:8,ts:0.55})]},
 nitrogen:{name:'Nitrogen ice',kind:'raw',model:[B(-2,-1.5,4,3,0,3,K2.n2,GL),B(-1,-1,2,2,3,3,'#E3D3FF',GL),
   B(1,0,1,1,3,2,K2.n2,GL),S(-2,-1.5,1,3,3,2,'w',K2.n2,GL)]},
 dust:{name:'Comet dust',kind:'raw',model:[...pile(K2.dust,K2.dustL),B(0.6,0.6,0.4,0.4,2.6,0.4,K.white,{studs:false}),
   B(-1.2,-0.4,0.4,0.4,1.6,0.4,K.white,{studs:false})]},
 crystal:{name:'Glow crystal',kind:'raw',model:[B(-1.5,-1.5,3,3,0,2,K2.purple),CY(0,0,0.7,2,6,K2.glow,{r:'glass',n:6,ts:0.25}),
   CY(0.9,0.6,0.45,2,4,K2.glow,{r:'glass',n:6,ts:0.25}),CY(-0.9,0.5,0.4,2,3.2,'#9BFFC5',{r:'glass',n:6,ts:0.25})]},
 goo:{name:'Bouncy goo',kind:'raw',model:[CY(0,0,2.0,0,2.2,K2.goo,{n:18,ts:0.72,smooth:true}),
   CY(0,0,1.4,2.2,1.4,K2.gooL,{n:16,ts:0.55,smooth:true}),CY(-0.6,-0.9,0.3,2.6,0.4,K.white,{n:8})]},
 welder:{name:'Welder',kind:'tool',model:[B(-2.5,-1.5,3,3,0,4,K.org),B(-2.6,-1.1,0.1,2.2,1.2,2.2,K.dgrey,{studs:false}),
   B(0.5,-0.45,2.6,0.9,1,1.4,K.dgrey),B(3.1,-0.25,0.9,0.5,1.3,0.8,K.silver,{studs:false}),
   B(4.0,-0.2,0.4,0.4,1.4,0.6,K.yel,{studs:false})]},
 steel:{name:'Steel',kind:'bit',model:[B(-3,-1,6,2,0,1,K2.steel),B(-3,-0.3,6,0.6,1,2.2,K2.steelD,{studs:false}),B(-3,-1,6,2,3.2,1,K2.steel)]},
 battery:{name:'Battery',kind:'bit',model:battAt(0,0,0,1.1)},
 drillbit:{name:'Drill bit',kind:'bit',model:[CY(0,0,1.1,0,1,K.dgrey,{n:12}),CY(0,0,0.9,1,6,K.silver,{n:12,ts:0.12}),
   CY(0,0,0.78,2.4,0.4,K.dgrey,{n:10}),CY(0,0,0.55,4.0,0.4,K.dgrey,{n:10}),CY(0,0,0.15,7,0.9,K2.dia,{r:'glass',n:8,ts:0.3})]},
 bighull:{name:'Big hull',kind:'part'},bridge:{name:'Bridge',kind:'part'},ion:{name:'Ion engine',kind:'part'},
 drill:{name:'Drill',kind:'part'},freeze:{name:'Freeze ray',kind:'part'},arm:{name:'Robot arm',kind:'part'},
 battpack:{name:'Battery pack',kind:'part'},lights:{name:'Glow lights',kind:'part'},legs:{name:'Landing legs',kind:'part'},
});
for(const id in SHIP2)ITEMS[id].model=SHIP2[id];
ITEMS.bridge.front=true;ITEMS.ion.yaw=2.5;ITEMS.arm.yaw=1.0;
// parts that come as a set spread over the ship: the picture shows one of them
ITEMS.legs.pic=[B(-0.4,-0.4,0.8,0.8,1.2,4,K.dgrey),B(-0.6,-0.6,1.2,1.2,2.6,0.8,K.org),CY(0,0,0.95,0,1.2,K2.goo,{n:12})];
ITEMS.lights.pic=[B(-0.5,-1.25,1,2.5,0,2,K.dgrey),ZT(0,0.4,0.5,-2.35,1.1,K2.glow,{r:'glass',n:6,ts:1.25})];
// every ship part, and which ship it belongs to
const PART=Object.assign({},SHIP,SHIP2),PARTCH={};
for(const id in SHIP)PARTCH[id]=1;for(const id in SHIP2)PARTCH[id]=2;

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
 {id:'neptune',name:'Neptune',title:'NEPTUNE',a:'#B4DCFF',b:'#0B2A6B',c:'#2F6FD6',bands:3,end:true,
  land:'YOU MADE IT TO NEPTUNE!',fact:'Neptune has the fastest winds in the whole solar system, faster than a jet plane!',find:{}},
 // chapter 2
 {id:'pluto',name:'Pluto',title:'PLUTO',a:'#F4E6D4',b:'#5E4436',c:'#C29A7A',craters:1,spot:'#FFF7EE',
  land:'LANDED ON PLUTO!',fact:'Pluto has a giant heart shape made of frozen nitrogen, and mountains made of ice!',find:{nitrogen:1}},
 {id:'comet',name:'the comet',title:'THE COMET',a:'#E6F4FF',b:'#2E3A48',c:'#8FA3B8',craters:1,tail:'#BFE8FF',
  land:'LANDED ON A COMET!',fact:'A comet is a dirty snowball of ice and dust. Near the Sun, its ice turns to gas and makes a glowing tail!',find:{dust:2}},
 {id:'alien',name:'the Alien Planet',title:'THE ALIEN PLANET',a:'#F0C8FF',b:'#2A0B4A',c:'#8A3FD1',bands:4,spot:'#5CFF9A',strange:true,
  land:'LANDED ON THE ALIEN PLANET!',fact:'Astronomers have found more than 5,000 planets around other stars. Nobody knows yet if any of them have aliens!',
  find:{crystal:1,goo:1}},
 {id:'home',name:'Earth',title:'EARTH',a:'#CFEAFF',b:'#0A2A6B',c:'#2E7BD6',cont:'#3FA34D',final:true,
  land:'HOME SWEET HOME!',fact:'Earth is the only planet we know of with life on it. Welcome home, explorer!',find:{}},
];
// what a supply rocket from Earth brings for ship 2, plus Neptune's diamond
const CH2_START={iron:7,coal:4,sand:2,copper:6,zinc:3,magnet:3,xenon:1,diamond:1};
// the original game's level for each trip: easy flying, a boss on 3, 6 and 9
const LEVELS=[1,2,3,4,5,4,6,7,9];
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
 // chapter 2: Neptune -> Pluto
 [R('steel',['iron','coal'],'Steel is iron with a tiny pinch of carbon from coal mixed in. That little bit makes it way stronger!'),
  R('battery',['copper','zinc'],'Copper and zinc make a battery! Stick a copper coin and a zinc nail in a lemon and you have made one.'),
  R('wire',['copper','hammer'],'The more electricity a wire has to carry, the thicker it needs to be.'),
  R('welder',['battery','wire'],'A welder pushes so much electricity into metal that it melts and the pieces join into one. It is so bright that welders wear dark masks!'),
  R('bighull',['steel','iron','welder'],'Welding makes the whole frame one solid piece, with no bolts to wiggle loose.'),
  R('glass',['sand','coal'],'Glass is melted sand that cooled down too fast to turn back into grains, so light goes straight through.'),
  R('bridge',['glass','iron'],'Space windows have several layers of glass, so if one cracks the others still keep the air in.'),
  R('ion',['magnet','xenon','solar'],'An ion engine runs on electricity from solar panels. It pushes as gently as a sheet of paper resting on your hand, but it never stops!')],
 // Pluto -> the comet
 [R('wire',['copper','hammer'],'Copper is great for wires because electricity zips through it really easily.'),
  R('motor',['magnet','wire'],'Electric motors are everywhere: in fans, toy cars and even electric toothbrushes!'),
  R('steel',['iron','coal'],'Steel beams hold up skyscrapers and giant bridges.'),
  R('drillbit',['diamond','steel'],'Diamond is the hardest natural stuff on Earth, so the toughest drill bits have diamond on the tip!'),
  R('drill',['motor','drillbit'],'The Mars rovers have drills too! They dig into rocks to find out what is inside.'),
  R('barrel',['iron','hammer'],'A straight, smooth barrel sends the blast exactly where you point it.'),
  R('freeze',['nitrogen','barrel'],'Super-cold nitrogen freezes things so fast that a frozen flower shatters like glass!')],
 // the comet -> the alien planet
 [R('battery',['copper','zinc'],'A battery keeps electricity stored up inside, ready for when you need it.'),
  R('battery',['copper','zinc'],'Put lots of batteries together and they can power something big, like an electric car!'),
  R('battpack',['battery','battery','solar'],'Solar panels fill up the batteries in sunlight, so the ship still has power on the dark side of a planet.'),
  R('wire',['copper','hammer'],'Every robot is full of wires carrying electricity to its motors.'),
  R('motor',['magnet','wire'],'Spin a motor by hand and it makes electricity instead. That is how wind turbines work!'),
  R('steel',['iron','dust'],'Comet dust has carbon in it, the same stuff that is in coal, so it turns iron into steel too!'),
  R('arm',['motor','steel','welder'],'Every joint in a robot arm has its own motor, like the muscles in your shoulder, elbow and wrist. The Space Station has a giant one!')],
 // the alien planet -> home
 [R('glass',['sand','coal'],'People have been making glass from sand for more than 4,000 years!'),
  R('lights',['crystal','glass'],'Glow-in-the-dark stuff soaks up light and slowly gives it back. Some real rocks on Earth glow under a black light!'),
  R('steel',['iron','dust'],'Steel is still mostly iron. Just a tiny bit of carbon makes all the difference.'),
  R('legs',['goo','steel','welder'],'Springy legs soak up the bump when you land, just like bending your knees when you jump down.')],
];
/* REMEMBER? These recipes have come up before, or use something a planet's
   fact told him about. They show "?" instead of the faded pieces and the clue
   is read out: he has to remember what goes in and find it in his bin. Two
   wrong tries, or a long wait, and the faded pieces come back one at a time.
   Keyed by trip.step; tools/buildit.js checks each one still fits its recipe. */
const ASK={
 '1.0':'Which metal does electricity flow through, like water through a hose? Bang it thin with a tool!',
 '1.2':'What was hiding in the Moon\u2019s dark craters? Zap it with the thing you just made!',
 '2.0':'What makes Mars red? Heat it up with the black rock that burns!',
 '2.1':'Make wings just like the hull: two pieces of the same metal, and the tool that bangs them flat!',
 '3.0':'Which metal is in almost every wire in your house? And which tool bangs it thin?',
 '4.0':'Which metal is as strong as steel but much lighter? Bang it into shape with a tool!',
 '4.1':'What are Saturn\u2019s rings made of? Melt some and zap it with sunshine power!',
 '5.2':'Which metal is inside every motor, speaker and phone? Use your tool too!',
 '5.5':'Make it hotter than lava: something from the beach, and the black rock that burns.',
 '6.0':'Which metal does electricity flow through, like water through a hose? And your banging tool!',
 '6.2':'Steel is a metal with a tiny pinch of carbon from a black rock. Which two?',
 '6.6':'What is Pluto\u2019s giant heart made of? Shoot it out of a barrel!',
 '7.1':'Remember the lemon with a coin and a nail stuck in it? Which two metals make a battery?',
 '7.4':'A motor needs something that pushes and pulls, and a coil for electricity to flow through.',
 '8.0':'Something from the beach, melted by the black rock that burns.',
 '8.2':'Iron, plus the stuff from the comet that has carbon in it!',
};
const ART={steel:'',battery:'a',welder:'a',bighull:'a',bridge:'a',ion:'an',drillbit:'a',drill:'a',freeze:'a',
  battpack:'a',arm:'a',lights:'',legs:'',hammer:'a',hull:'a',cockpit:'a',motor:'a',propeller:'a',thruster:'a',wire:'',glass:'',solar:'a',
  fuel:'',tank:'a',rocket:'a',iron:'',wings:'',barrel:'a',blaster:'a',shield:'a',supermagnet:'a',oxygen:'',booster:'a'};
const PARTS_ALL=Object.keys(SHIP);   // ship 1, for the picture on the start page

/* ---------- progress, kept between visits ---------- */
const SAVE_KEY='sf-buildit-v1';
let St=null;
const fresh=()=>({v:1,ch:1,trip:0,step:0,bin:Object.assign({},START_BIN),parts:[],phase:'build',fresh:[],saved:0});
// saves from before chapter 2 have no ch: they are all on ship 1
function load(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
  if(s&&s.v===1&&s.bin&&Array.isArray(s.parts)){if(!s.ch)s.ch=1;if(!Array.isArray(s.fresh))s.fresh=[];return s;}}catch(e){}return null;}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(St));}catch(e){}}
// the parts of the ship you are on now
const cur=()=>St.parts.filter(id=>PARTCH[id]===St.ch);
const has=id=>!!St&&cur().indexOf(id)>=0;
const recipes=()=>TRIPS[St.trip]||[];
const recipe=()=>recipes()[St.step]||null;
const dest=()=>WORLDS[Math.min(WORLDS.length-1,St.trip+1)];
const askNow=()=>recipe()&&ASK[St.trip+'.'+St.step]||null;
const partsOf=ch=>St.parts.filter(id=>PARTCH[id]===ch);
const won=()=>!!St&&St.ch===2&&St.phase==='done';

/* ---------- sound and voice ---------- */
const pickSound=()=>pluck(720,0,0.09,0.1);
const nopeSound=()=>tone({f:330,f2:220,d:0.22,v:0.11,t:'triangle',send:0.15});
const popSound=()=>{tone({f:380,f2:1250,d:0.16,v:0.18,send:0.2});noise({f:2600,q:1.5,d:0.06,v:0.32,send:0.1});
  [784,988,1319].forEach((f,i)=>bell(f,0.12+i*0.07,0.08,0.45));};
// the facts are read aloud: he is seven and the sentences are long
function say(text,queue){
  if(MUTED||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
  try{if(!queue)speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);
    u.rate=0.95;u.pitch=1.1;u.lang='en-US';speechSynthesis.speak(u);}catch(e){}
}
const hush=()=>{try{if(window.speechSynthesis)speechSynthesis.cancel();}catch(e){}};

/* ---------- pictures of items ---------- */
const PIC=new Map();
function thumb(id){
  let u=PIC.get(id);if(u)return u;
  const it=ITEMS[id],ps=it.pic||it.model,f=thumbForge();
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
const built=()=>cur().filter(id=>id!==hold);
function benchModel(){
  let out=[];for(const id of built())out=out.concat(PART[id]);
  if(St.phase!=='done')for(const id of tripParts())if(!built().includes(id))out=out.concat(ghost(PART[id]));
  return out;
}
function frameModel(){
  let out=[];const ids=new Set(cur().concat(St.phase==='done'?[]:tripParts()));
  for(const id of ids)out=out.concat(PART[id]);return out;
}
const flightModel=()=>{let out=[];for(const id of fparts())out=out.concat(PART[id]);return out;};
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
      const fk=St.ch+'|'+St.trip+'|'+St.phase+'|'+St.parts.length;
      if(fk!==wfFrame){wfFrame=fk;f.setFrame(frameModel());}
      const k=St.ch+':'+built().join(',')+'|'+St.trip+'|'+St.phase;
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
let filled=[],busy=false,drag=null,lastAct=0,hintOn=false,factNow=null,cardEnter=true,mem=null;
const HINT_MS=5000,MEM_MS=12000;
// the REMEMBER? state of the recipe on the card: wrong tries, slots shown again
function memNow(){const q=askNow();if(!q){mem=null;return null;}
  const k=St.ch+'|'+St.trip+'|'+St.step;
  if(!mem||mem.key!==k)mem={key:k,q,miss:0,show:[],said:false};
  return mem;}
const hid=i=>!!mem&&!filled[i]&&mem.show.indexOf(i)<0;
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
  if(St.phase==='done')return St.ch===1?'<small>SHIP 1 IS DONE! 🏆</small>AT NEPTUNE':'<small>YOU WON THE GAME! 🏆</small>HOME ON EARTH';
  const d=dest(),rs=recipes();
  const dots=rs.map((r,i)=>'<i class="'+(i<St.step?'on':i===St.step&&St.phase==='build'?'now':'')+'"></i>').join('');
  return '<small>'+(St.ch>1?'SHIP '+St.ch+' · ':'')+(St.trip===0?'FROM EARTH':'FROM '+WORLDS[St.trip].title)+'</small>NEXT STOP: '+d.title+
    (rs.length?'<span class="bi-dots">'+dots+'</span>':'');
}
function cardHTML(){
  if(St.phase==='done'){
    return St.ch===1
      ?'<div class="bi-ct">Ship 1 made it to <b>NEPTUNE!</b> 🏆</div>'+
        '<button id="biCh2" class="cta go pe bi-go">🚀 BUILD SHIP 2!</button>'
      :'<div class="bi-ct">🏆 <b>YOU WON THE GAME!</b> 🏆</div>'+
        '<button id="biFlyAgain" class="cta go pe bi-go">🚀 FLY AGAIN</button>';
  }
  if(St.phase==='ready'){
    return '<div class="bi-ct">Your ship is <b>READY!</b></div>'+
      '<button id="biGo" class="cta go pe bi-go">🚀 FLY TO '+dest().title+'!</button>';
  }
  const r=recipe();if(!r)return '';
  const it=ITEMS[r.out],art=ART[r.out]!==undefined?ART[r.out]:'a';
  const m=memNow();
  const slots=r.ins.map((id,i)=>'<div class="slot'+(filled[i]?' full':'')+(hid(i)?' q':'')+'" data-i="'+i+'">'+
     '<img class="'+(filled[i]?'':'sh')+'" src="'+thumb(id)+'" alt=""><span class="qm">?</span>'+
     (ITEMS[id].kind==='tool'?'<span class="kp">🔧</span>':'')+'</div>').join('<span class="op">+</span>');
  return (m
      ?'<div class="bi-ct"><span class="bi-rm">🧠 REMEMBER?</span> Make <b>'+it.name.toUpperCase()+'</b></div>'+
        '<div class="bi-q"><span>'+m.q+'</span><button id="biSayQ" class="say pe" aria-label="read it">🔊</button></div>'
      :'<div class="bi-ct">Make '+(art?art+' ':'')+'<b>'+it.name.toUpperCase()+'</b>'+
        (it.kind==='part'?' <span class="pt">for the ship</span>':'')+'</div>')+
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
      '<div id="biShip" class="bi-ship pe">'+chips()+'<div id="biFact" class="bi-fact'+(factNow?' show':'')+'">'+factHTML()+'</div></div>'+
      '<div class="bi-side">'+
        '<div id="biCard" class="bi-card'+(cardEnter?' enter':'')+'">'+cardHTML()+'</div>'+
        (tiles?'<div id="biBin" class="bi-bin"><div class="bi-bl">YOUR BIN</div><div class="bi-tiles">'+tiles+'</div></div>':'')+
      '</div></div>'+
    '<div class="bid">'+BUILD_ID+'</div></div>';
  cardEnter=false;
  document.getElementById('biHome').onclick=()=>{tapSound();leave();};
  wireMute();
  const go=document.getElementById('biGo');if(go)go.onclick=()=>launch();
  wireEnd();
  wireFact();
  const fa=document.getElementById('biFlyAny');
  if(fa)fa.onclick=()=>{if(busy||drag)return;tapSound();picker();};
  const sq=document.getElementById('biSayQ');
  if(sq)sq.onclick=()=>{if(mem)say('Remember? '+mem.q);};
  if(mem&&!mem.said&&St.phase==='build'){mem.said=true;const nm=ITEMS[recipe().out].name,mk=mem.key;
    setTimeout(()=>{if(scene===SCENE.CRAFT&&!intro&&mem&&mem.key===mk)say('Remember? Make '+nm+'! '+mem.q,true);},350);}
  ui.querySelectorAll('.bt').forEach(b=>{b.onpointerdown=tileDown;b.onpointermove=tileMove;
    b.onpointerup=tileUp;b.onpointercancel=tileCancel;});
  const sh=document.getElementById('biShip');
  sh.onpointerdown=e=>{if(e.target.closest('.bi-fact,.bi-chip'))return;benchDrag={x:e.clientX,id:e.pointerId};spinV=0;
    try{sh.setPointerCapture(e.pointerId);}catch(_){}};
  sh.onpointermove=e=>{if(!benchDrag||benchDrag.id!==e.pointerId)return;const dx=e.clientX-benchDrag.x;
    benchDrag.x=e.clientX;benchYaw+=dx*0.012;spinV=dx*0.012;};
  sh.onpointerup=sh.onpointercancel=()=>{benchDrag=null;};
  lastAct=performance.now();
}
// the brain count, and a button to go flying anywhere you have been
function chips(){
  const b=St.brain||0;
  return (b?'<div class="bi-chip bi-bc">🧠 '+b+'</div>':'')+
    (St.trip>0&&!won()?'<button id="biFlyAny" class="bi-chip bi-fa pe">🚀 FLY</button>':'');
}
function wireFact(){
  const fb=document.getElementById('biFact');if(!fb)return;
  fb.onclick=()=>{if(factNow)say(ITEMS[factNow.id].name+'! '+factNow.text);};
}
function showFact(id,text,pre){
  factNow={id,text,t:performance.now()};
  const fb=document.getElementById('biFact');
  if(fb){fb.className='bi-fact';void fb.offsetWidth;fb.className='bi-fact show';fb.innerHTML=factHTML();wireFact();}
  say((pre||'')+ITEMS[id].name+'! '+text);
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
    if(si<0){miss(d,-1);return;}
  }else{
    const hit=slotAt(e.clientX,e.clientY);
    if(hit<0){sendBack(d);return;}
    if(r.ins[hit]===d.id&&!filled[hit])si=hit;
    else if(r.ins[hit]===d.id||mem)si=firstEmptyFor(d.id);   // a "?" takes anything that belongs
    if(si<0){miss(d,filled[hit]?-1:hit);return;}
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
// a wrong piece. On a REMEMBER? card the clue is read again, and after two
// wrong tries the faded pieces start coming back, one slot at a time.
function miss(d,slotIx){
  nope(d,slotIx);
  if(!mem)return;
  mem.miss++;lastAct=performance.now();
  if(mem.miss>=2)reveal();else say('Hmm, not that one. '+mem.q);
}
function reveal(i){
  if(!mem)return;
  if(i===undefined)i=filled.findIndex((x,j)=>!x&&mem.show.indexOf(j)<0);
  if(i<0||mem.show.indexOf(i)>=0)return;
  mem.show.push(i);
  const el=slotEls()[i];if(el){el.classList.remove('q');el.classList.add('peek');}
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
    g.remove();el.classList.add('full');el.classList.remove('q');const im=el.querySelector('img');if(im)im.classList.remove('sh');
    clackSound();burst(r.left+r.width/2,r.top+r.height/2,10);
    if(done)setTimeout(make,240);
  },165);
}
function clearHint(){hintOn=false;ui.querySelectorAll('.bi-hint,.bi-want').forEach(el=>el.classList.remove('bi-hint','bi-want'));}
function tickHint(now){
  if(St.phase!=='build'||busy||drag||hintOn)return;
  const r=recipe();if(!r)return;
  const i=filled.findIndex(x=>!x);if(i<0)return;
  if(hid(i)){if(now-lastAct>=MEM_MS){reveal(i);lastAct=now;}return;}
  if(now-lastAct<HINT_MS)return;
  const t=ui.querySelector('.bt[data-id="'+r.ins[i]+'"]'),s=slotEls()[i];
  if(t)t.classList.add('bi-hint');if(s)s.classList.add('bi-want');hintOn=true;
}

/* ---------- the last piece goes in: POP ---------- */
function make(){
  const r=recipe(),out=document.getElementById('biOut');if(!r||!out){busy=false;return;}
  const clean=!!mem&&mem.miss===0&&mem.show.length===0;
  const o=out.getBoundingClientRect(),ox=o.left+o.width/2,oy=o.top+o.height/2;
  slotEls().forEach(el=>{const im=el.querySelector('img');if(!im)return;const q=im.getBoundingClientRect();
    im.style.transition='transform .3s ease-in,opacity .3s';
    im.style.transform='translate('+(ox-(q.left+q.width/2))+'px,'+(oy-(q.top+q.height/2))+'px) scale(.35)';
    im.style.opacity='0';});
  whooshSound();
  setTimeout(()=>{
    out.classList.add('made');const im=out.querySelector('img');if(im)im.classList.remove('sh');
    popSound();burst(ox,oy,30);
    if(clean){St.brain=(St.brain||0)+1;brainPop('🧠 YOU REMEMBERED!');}
    // into the book: what went in is used up, tools go back in the bin
    for(const id of r.ins)if(ITEMS[id].kind!=='tool'){St.bin[id]--;if(St.bin[id]<=0)delete St.bin[id];}
    const part=ITEMS[r.out].kind==='part';
    if(part){St.parts.push(r.out);hold=r.out;}else St.bin[r.out]=(St.bin[r.out]||0)+1;
    St.step++;if(!recipe())St.phase='ready';
    save();
    showFact(r.out,r.fact,clean?'You remembered! ':'');
    setTimeout(()=>deliver(r.out,part),950);
  },320);
}
function brainPop(text){
  const c=document.getElementById('biCard')||document.querySelector('.bi-quiz');
  const b=document.createElement('div');b.className='bi-brain';b.textContent=text;
  const q=c?c.getBoundingClientRect():{left:innerWidth/2,width:0,top:innerHeight/2};
  b.style.left=(q.left+q.width/2)+'px';b.style.top=Math.max(40,q.top)+'px';
  document.body.appendChild(b);setTimeout(()=>b.remove(),1900);
  [1047,1319,1568,2093].forEach((f,i)=>bell(f,0.05+i*0.08,0.09,0.5));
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
  const el=intro?null:document.getElementById('biShip');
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
// the freeze ray fires the original game's Pulse: rings of cold
const PULSE=Math.max(0,DEFENSES.findIndex(d=>d.name==='Pulse'));
let keep=null;                      // the original game's settings, put back on the way out
/* FLY AGAIN. Any trip he has already made can be flown again, just for fun:
   it changes nothing that is saved, so he never loses his place. The ship is
   ship 2 once it has its freeze ray (enough to beat the bosses), else ship 1. */
let bonus=null;                     // {trip,ch} on a just-for-fun flight
const fparts=()=>bonus?partsOf(bonus.ch):cur();
const hasF=id=>fparts().indexOf(id)>=0;
const funCh=()=>partsOf(2).indexOf('freeze')>=0?2:1;
const again=()=>launch(bonus?bonus.trip:undefined);
function launch(t){
  audio();hush();factNow=null;
  bonus=t===undefined?null:{trip:t,ch:funCh()};
  const k=bonus?bonus.trip:St.trip;
  level=LEVELS[k]||k+1;flyMode='easy';chosenGadget='nova';
  // the super magnet pulls gems in; so does the robot arm, by grabbing them
  chosenPower=hasF('supermagnet')||hasF('arm')?'magnet':'none';
  Object.assign(ship,{body:-1,wings:-1,cockpit:-1,engine:-1,tail:-1,pilot:-1,theme:0,
    defense:hasF('blaster')?BLASTER:hasF('freeze')?PULSE:-1});
  startMission();
}
const IMPL={
  pieces:flightModel,
  key:()=>'c'+(bonus?bonus.ch:St.ch)+':'+fparts().join(','),
  nozzles:()=>fparts().flatMap(id=>NOZZLES[id]||[]),
  weapon:()=>hasF('freeze')?'Freeze ray':'Blaster',
  // on the landing screen it is the world you just reached, not the next one
  planet:()=>bonus?WORLDS[bonus.trip+1]:scene===SCENE.FLY&&fly&&fly.over&&fly.win&&St.trip>0?WORLDS[St.trip]:dest(),
  label:()=>'TO '+(bonus?WORLDS[bonus.trip+1]:dest()).title,
  tune(f){
    const th=hasF('booster')?2.2:hasF('ion')?2.0:hasF('rocket')?1.6:1;
    f.glide=6.4*(0.84+th*0.15);
    if(hasF('shield')){f.shield+=2;f.maxShield+=2;}
    if(hasF('bighull')){f.shield+=1;f.maxShield+=1;}      // a welded steel hull takes a hit more
  },
  end(){fly.win?(bonus?funLand():arrive()):crashed();},
  after(){
    if(!fly.win){again();return;}
    if(bonus){toBench();return;}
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
  St.phase=got.final||got.end?'done':'land';
  if(got.final)St.won=(St.won||0)+1;
  save();
  if(got.final){winScreen();return;}
  const haul=Object.keys(got.find||{});
  const tiles=haul.map((id,i)=>'<div class="newp" style="animation:pop .4s '+(0.3+i*0.2)+'s cubic-bezier(.2,1.4,.4,1) both">'+
    '<span class="art"><img src="'+thumb(id)+'" alt=""></span><span class="nm">'+ITEMS[id].name+
    (got.find[id]>1?' ×'+got.find[id]:'')+'</span></div>').join('');
  ui.innerHTML='<div class="end">'+
    '<div class="end-t win bi-endt">'+got.land+'</div>'+
    '<div class="bi-pf">'+got.fact+'</div>'+
    (tiles?'<div class="lo-h">'+(got.strange?'SOMETHING STRANGE!':got.scoop?'YOU SCOOPED UP':'YOU FOUND')+'</div><div class="newrow">'+tiles+'</div>':'')+
    (fly.rescued?'<div class="end-s">🧑‍🚀 '+fly.rescued+' saved</div>':'')+
    (got.end
      ?'<div class="end-s" style="text-align:center">Ship 1 flew all the way to the last planet! 🏆</div>'+
        '<button id="biCh2" class="cta go pe">🚀 BUILD SHIP 2!</button>'+
        '<button id="biOut2" class="cta pe" style="font-size:16px;padding:11px 22px">🏠 HOME</button>'
      :'<button id="biOn" class="cta go pe">🔧 BUILD!</button>'+
        '<button id="biRe" class="cta pe bi-sm">🔁 FLY IT AGAIN</button>')+
    '</div>';
  haul.forEach((id,i)=>setTimeout(()=>grabSound(i+1),300+i*200));
  say(got.land.replace(/!$/,'')+'! '+got.fact);
  const on=document.getElementById('biOn');if(on)on.onclick=()=>{tapSound();toBench();};
  const re=document.getElementById('biRe');if(re)re.onclick=()=>{tapSound();launch(St.trip-1);};
  wireEnd();
  const hm=document.getElementById('biOut2');if(hm)hm.onclick=()=>{tapSound();leave();};
}
// the buttons at the end of a ship: on to ship 2, or, once he has won, fly again
function wireEnd(){
  const c2=document.getElementById('biCh2');if(c2)c2.onclick=()=>{tapSound();startCh2();};
  const fa=document.getElementById('biFlyAgain');if(fa)fa.onclick=()=>{tapSound();picker();};
}
/* YOU WON. The last landing used to offer START OVER, which wiped his game.
   Now it is a winner's screen, and the game stays won: the workshop shows the
   trophy and FLY AGAIN, and the start page says so. Starting over is only the
   small "start Build It over" link on the start page, behind a question. */
const CONF=['#C91A09','#FFD23F','#0055BF','#237841','#FF8FB8','#ffffff','#F57C20'];
function confetti(n){
  let h='';for(let i=0;i<n;i++)h+='<i style="left:'+(Math.random()*100).toFixed(1)+'%;background:'+CONF[i%CONF.length]+
    ';animation-delay:-'+(Math.random()*4).toFixed(2)+'s;animation-duration:'+(2.8+Math.random()*2.2).toFixed(2)+'s"></i>';
  return '<div class="bi-conf">'+h+'</div>';
}
function fanfare(){
  [523,659,784,1047].forEach((f,i)=>bell(f,0.05+i*0.15,0.12,0.6));
  [784,1047,1319,1568,2093].forEach((f,i)=>bell(f,0.8+i*0.09,0.1,0.9));
  winSound();
}
function winScreen(){
  const b=St.brain||0,sv=St.saved||0;
  ui.innerHTML='<div class="end bi-kit bi-win">'+confetti(46)+
    '<div class="bi-cup">🏆</div>'+
    '<div class="end-t win bi-endt bi-gold">YOU WON<br>THE GAME!</div>'+
    '<div class="bi-pf">You built two ships and flew all the way past Pluto and back home to Earth!</div>'+
    '<div class="bi-stats"><span>🪐 '+TRIPS.length+' trips</span>'+(b?'<span>🧠 '+b+' remembered</span>':'')+
      (sv?'<span>🧑‍🚀 '+sv+' saved</span>':'')+'</div>'+
    '<button id="biFlyAgain" class="cta go pe">🚀 FLY AGAIN</button>'+
    '<button id="biOut2" class="cta pe bi-sm">🏠 HOME</button></div>';
  fanfare();
  say('You won the game! You built two ships and flew all the way past Pluto and back home to Earth!');
  wireEnd();
  document.getElementById('biOut2').onclick=()=>{tapSound();leave();};
}
/* WHERE TO? Every place he has flown to, as a planet to tap. */
const PLP={};
function planetPic(w){
  if(PLP[w.id])return PLP[w.id];
  const N=128,cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d');
  let cx=N/2,cy=N/2,r=w.ring?N*0.27:N*0.36;
  if(w.tail){r=N*0.24;cx=N*0.38;cy=N*0.62;
    g.save();g.translate(cx,cy);g.rotate(-0.78);
    const tg=g.createLinearGradient(0,0,N*0.85,0);tg.addColorStop(0,w.tail);tg.addColorStop(1,'rgba(191,232,255,0)');
    g.fillStyle=tg;g.beginPath();g.moveTo(0,-r*0.95);g.lineTo(N*0.85,-r*1.7);g.lineTo(N*0.85,r*1.7);g.lineTo(0,r*0.95);g.fill();g.restore();}
  const ring=(a0,a1)=>{g.save();g.translate(cx,cy);g.rotate(-0.38);g.strokeStyle=w.a;g.globalAlpha=0.9;
    g.lineWidth=N*0.05;g.beginPath();g.ellipse(0,0,r*1.75,r*0.48,0,a0,a1);g.stroke();
    g.strokeStyle=w.c;g.lineWidth=N*0.018;g.beginPath();g.ellipse(0,0,r*1.62,r*0.42,0,a0,a1);g.stroke();g.restore();};
  if(w.ring)ring(Math.PI,Math.PI*2);
  g.save();g.beginPath();g.arc(cx,cy,r,0,7);g.clip();
  const bg=g.createRadialGradient(cx-r*0.38,cy-r*0.4,r*0.08,cx,cy,r);
  bg.addColorStop(0,w.a);bg.addColorStop(0.55,w.c);bg.addColorStop(1,w.b);g.fillStyle=bg;g.fillRect(0,0,N,N);
  if(w.bands){g.globalAlpha=0.22;g.fillStyle=w.b;const bh=2*r/w.bands;
    for(let i=0;i<w.bands;i+=2)g.fillRect(cx-r,cy-r+i*bh+bh*0.3,2*r,bh*0.55);g.globalAlpha=1;}
  if(w.craters){g.globalAlpha=0.2;g.fillStyle=w.b;
    [[-0.3,-0.1,0.2],[0.25,0.3,0.14],[0.1,-0.45,0.11],[-0.15,0.45,0.1]].forEach(c=>{g.beginPath();g.arc(cx+c[0]*r,cy+c[1]*r,c[2]*r,0,7);g.fill();});
    g.globalAlpha=1;}
  if(w.cont){g.fillStyle=w.cont;[[-0.3,-0.2,0.32,0.22],[0.3,0.25,0.26,0.3],[0.05,-0.55,0.2,0.1]].forEach(c=>{
    g.beginPath();g.ellipse(cx+c[0]*r,cy+c[1]*r,c[2]*r,c[3]*r,0.4,0,7);g.fill();});}
  if(w.spot){g.fillStyle=w.spot;g.beginPath();g.ellipse(cx+r*0.28,cy+r*0.28,r*0.26,r*0.17,0,0,7);g.fill();}
  const sh=g.createRadialGradient(cx-r*0.45,cy-r*0.45,r*0.6,cx-r*0.2,cy-r*0.2,r*1.5);
  sh.addColorStop(0,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,10,.55)');g.fillStyle=sh;g.fillRect(0,0,N,N);
  g.restore();
  if(w.ring)ring(0,Math.PI);
  return PLP[w.id]=cv.toDataURL();
}
const placeName=w=>{const n=w.name.replace(/^the /,'');return n.charAt(0).toUpperCase()+n.slice(1);};
function picker(){
  hush();factNow=null;busy=false;drag=null;intro=true;
  if(scene!==SCENE.FLY)scene=SCENE.CRAFT;
  const n=Math.min(St.trip,TRIPS.length);
  let h='';for(let k=0;k<n;k++){const w=WORLDS[k+1];
    h+='<button class="bi-pl pe" data-t="'+k+'"><img src="'+planetPic(w)+'" alt=""><span>'+placeName(w)+'</span></button>';}
  ui.innerHTML='<div class="end bi-kit">'+
    '<div class="end-t win bi-endt">WHERE TO? 🚀</div>'+
    '<div class="bi-pf">Fly to anywhere you have been. Just for fun!</div>'+
    '<div class="bi-pls">'+h+'</div>'+
    '<button id="biPkBack" class="cta pe bi-sm">↩ BACK</button></div>';
  ui.querySelectorAll('.bi-pl').forEach(b=>b.onclick=()=>{tapSound();intro=false;launch(+b.dataset.t);});
  document.getElementById('biPkBack').onclick=()=>{tapSound();toBench();};
  say('Where to? Tap a planet!');
}
/* Landing after a fun flight. First a REMEMBER? question about what he found
   there (the planet's fact would give it away, so it comes after). */
const FOUND=[...new Set(WORLDS.flatMap(w=>Object.keys(w.find||{})))];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function funLand(){
  const t=bonus.trip,got=WORLDS[t+1],ans=Object.keys(got.find||{});
  const where=(got.scoop?'at ':'on ')+got.name;
  let quiz='';
  if(ans.length){
    const right=ans[Math.floor(Math.random()*ans.length)];
    // wrong choices that look nothing like the answers: no "Ring ice" next to "Ice"
    const words=new Set(ans.flatMap(id=>ITEMS[id].name.toLowerCase().split(' ')));
    const unlike=FOUND.filter(id=>ans.indexOf(id)<0&&!ITEMS[id].name.toLowerCase().split(' ').some(w=>words.has(w)));
    const opts=shuffle([right].concat(shuffle(unlike).slice(0,2)));
    quiz='<div class="bi-quiz"><div class="bi-qh"><span class="bi-rm">🧠 REMEMBER?</span> What did you '+(got.scoop?'scoop up ':'find ')+where+'?</div>'+
      '<div class="newrow">'+opts.map(id=>'<button class="bi-qo pe" data-id="'+id+'" data-ok="'+(id===right?1:0)+'">'+
        '<img src="'+thumb(id)+'" alt=""><span class="nm">'+ITEMS[id].name+'</span></button>').join('')+'</div></div>';
  }
  ui.innerHTML='<div class="end bi-kit">'+
    '<div class="end-t win bi-endt">'+got.land+'</div>'+quiz+
    '<div id="biFunFact" class="bi-pf"'+(quiz?' style="display:none"':'')+'>'+got.fact+'</div>'+
    '<div class="end-s">💎 '+fly.picked+(fly.rescued?' &nbsp;🧑‍🚀 '+fly.rescued+' saved':'')+'</div>'+
    '<button id="biAgain" class="cta go pe">🔁 FLY AGAIN</button>'+
    '<div class="bi-two"><button id="biPick" class="cta pe bi-sm">🌍 SOMEWHERE ELSE</button>'+
    '<button id="biBack" class="cta pe bi-sm">'+(won()?'🏆 WORKSHOP':'🔧 BUILD')+'</button></div></div>';
  document.getElementById('biAgain').onclick=()=>{tapSound();launch(t);};
  document.getElementById('biPick').onclick=()=>{tapSound();picker();};
  document.getElementById('biBack').onclick=()=>{tapSound();toBench();};
  const ff=document.getElementById('biFunFact');
  if(!quiz){say(got.land.replace(/!$/,'')+'! '+got.fact);return;}
  say(got.land.replace(/!$/,'')+'! Remember? What did you '+(got.scoop?'scoop up ':'find ')+where+'?');
  let wrong=0;
  ui.querySelectorAll('.bi-qo').forEach(b=>b.onclick=()=>{
    if(b.disabled)return;
    if(b.dataset.ok==='1'){
      ui.querySelectorAll('.bi-qo').forEach(x=>{x.disabled=true;x.classList.remove('bi-hint');});b.classList.add('yes');
      popSound();
      if(!wrong){St.brain=(St.brain||0)+1;save();brainPop('🧠 YOU REMEMBERED!');}
      const names=ans.map(id=>ITEMS[id].name.toLowerCase()).join(' and ');
      ui.querySelector('.bi-qh').innerHTML='✅ Yes! You found <b>'+names+'</b> '+where+'!';
      ff.style.display='';
      say('Yes! You found '+names+' '+where+'! '+got.fact);
    }else{
      wrong++;b.disabled=true;b.classList.add('nope');nopeSound();
      const ok=ui.querySelector('.bi-qo[data-ok="1"]');if(ok)ok.classList.add('bi-hint');
      say('Not that one. Try again!');
    }
  });
}
/* CHAPTER 2. Ship 1 stays at Neptune; ship 2 starts from an empty bench with
   a supply rocket's worth of new stuff. The hammer and solar panel come too. */
let intro=false;
function startCh2(){
  hush();
  St.ch=2;St.step=0;St.phase='build';St.fresh=[];
  for(const id in CH2_START){St.bin[id]=(St.bin[id]||0)+CH2_START[id];St.fresh.push(id);}
  for(const t of ['hammer','solar'])if(!St.bin[t])St.bin[t]=1;
  save();
  scene=SCENE.CRAFT;intro=true;factNow=null;busy=false;hold=null;
  const tiles=Object.keys(CH2_START).map((id,i)=>'<div class="newp" style="animation:pop .4s '+(0.3+i*0.12)+'s cubic-bezier(.2,1.4,.4,1) both">'+
    '<span class="art"><img src="'+thumb(id)+'" alt=""></span><span class="nm">'+ITEMS[id].name+
    (CH2_START[id]>1?' ×'+CH2_START[id]:'')+'</span></div>').join('');
  const fact='Scientists think it might rain diamonds deep inside Neptune, and you caught one!';
  ui.innerHTML='<div class="end bi-kit">'+
    '<div class="end-t win bi-endt">SHIP 2!</div>'+
    '<div class="bi-pf">A bigger ship, with room for two pilots. A supply rocket from Earth brought you new stuff.</div>'+
    '<div class="lo-h">NEW IN YOUR BIN</div><div class="newrow">'+tiles+'</div>'+
    '<div class="bi-pf bi-pf2">💎 '+fact+'</div>'+
    '<button id="biOn" class="cta go pe">🔧 BUILD!</button></div>';
  Object.keys(CH2_START).forEach((id,i)=>setTimeout(()=>grabSound(Math.min(6,i)),300+i*120));
  say('Ship 2! A bigger ship, with room for two pilots. '+fact);
  document.getElementById('biOn').onclick=()=>{tapSound();intro=false;toBench();};
}
function crashed(){
  const pct=Math.round(100*Math.min(1,fly.picked/Math.max(1,fly.goal)));
  ui.innerHTML='<div class="end">'+
    '<div class="end-t lose">'+(pct>=60?'SO CLOSE!':'OOPS!')+'</div>'+
    '<div class="end-s">💎 '+fly.picked+' of '+fly.goal+' gems</div>'+
    '<div class="endbar"><i style="width:'+pct+'%"></i></div>'+
    '<button id="biRetry" class="cta go pe">↻ TRY AGAIN</button>'+
    '<button id="biBench" class="cta pe" style="font-size:16px;padding:11px 22px">🔧 WORKSHOP</button></div>';
  document.getElementById('biRetry').onclick=()=>again();
  document.getElementById('biBench').onclick=()=>{tapSound();toBench();};
}
function toBench(){
  hush();intro=false;bonus=null;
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
  hush();busy=false;drag=null;bonus=null;intro=false;
  if(keep){Object.assign(ship,keep.ship);({level,flyMode,chosenPower,chosenGadget,totalCrystals,hiScore,hiCombo,hiLevel}=keep);keep=null;}
  ALT=null;showStart();
}
function status(){
  const s=load();if(!s)return {started:false,label:null};
  const ch=s.ch||1;
  if(s.phase==='done')return {started:true,label:ch===1?'Ship 2 is waiting! 🚀':'You won the game! 🏆'};
  const d=WORLDS[Math.min(WORLDS.length-1,s.trip+1)];
  return {started:s.trip>0||s.step>0,label:(s.trip>0||s.step>0)?(ch>1?'Ship 2: next stop ':'Next stop: ')+d.name+'!':null};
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
.bi-kit{pointer-events:auto;overflow-y:auto;justify-content:safe center;padding:12px 0}
.bi-kit .newrow{gap:7px;max-width:440px}.bi-kit .newp{width:78px;padding:5px 4px 6px}
.bi-kit .newp .art,.bi-kit .newp img{width:64px;height:64px}.bi-kit .newp .nm{font-size:12px}
.bi-pf2{font-size:clamp(14px,3.8vw,17px);margin-top:4px;color:#D6E4FF}
@media (max-width:400px){.bi-kit .newrow{gap:5px}.bi-kit .newp{width:64px;padding:4px 2px 5px}
  .bi-kit .newp .art,.bi-kit .newp img{width:50px;height:50px}.bi-kit .newp .nm{font-size:11px}}
@media (max-height:620px){.bi-kit .bi-endt{font-size:34px}.bi-kit .bi-pf{font-size:15px}}
@media (max-height:520px){.bi-kit .newp{width:62px}.bi-kit .newp .art,.bi-kit .newp img{width:48px;height:48px}
  .bi-kit .bi-endt{font-size:30px}.bi-kit .bi-pf{font-size:14px}}
.slot .qm{display:none}
.slot.q{border-color:var(--yel);background:rgba(255,210,63,.13)}
.slot.q img{opacity:0}
.slot.q .qm{display:flex;position:absolute;inset:0;align-items:center;justify-content:center;color:var(--yel);
  font-size:calc(var(--s)*.56);font-weight:700;text-shadow:0 3px 0 #0F2C5E;animation:biq 1.9s ease-in-out infinite;pointer-events:none}
@keyframes biq{0%,100%{transform:scale(1)}50%{transform:scale(1.12) rotate(-7deg)}}
.slot.peek img{animation:bisnap .3s cubic-bezier(.2,1.6,.4,1)}
.bi-rm{display:inline-block;background:var(--yel);color:#1B2A34;border-radius:999px;padding:1px 9px 2px;font-size:.74em;
  font-weight:700;letter-spacing:.5px;margin-right:3px;vertical-align:2px;-webkit-text-stroke:0;text-shadow:none}
.bi-q{display:flex;align-items:center;gap:8px;margin:-1px 2px 9px;text-align:left;font-size:clamp(14px,3.8vw,17px);font-weight:500;
  line-height:1.25;color:#fff;background:rgba(8,24,60,.5);border-radius:14px;padding:6px 6px 6px 11px}
.bi-q span{flex:1}
.bi-q .say{border:none;background:#E6ECF8;border-radius:999px;width:34px;height:34px;font-size:16px;cursor:pointer;flex:0 0 auto}
.bi-brain{position:fixed;z-index:60;background:var(--yel);color:#1B2A34;font-weight:700;font-size:clamp(18px,5vw,26px);
  padding:8px 18px;border-radius:999px;box-shadow:0 5px 0 #B07D00,0 10px 24px rgba(0,0,0,.5);pointer-events:none;white-space:nowrap;
  animation:bibrain 1.9s cubic-bezier(.2,1.4,.4,1) both}
@keyframes bibrain{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}15%{transform:translate(-50%,-50%) scale(1.15);opacity:1}
  25%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1;transform:translate(-50%,-60%)}100%{transform:translate(-50%,-110%);opacity:0}}
.bi-chip{position:absolute;top:6px;z-index:3;border:none;border-radius:999px;padding:6px 12px;font:inherit;font-weight:700;font-size:15px;
  color:#fff;background:rgba(10,19,48,.78);box-shadow:0 3px 0 rgba(0,0,0,.35);letter-spacing:.5px}
.bi-bc{left:8px}
.bi-fa{right:8px;background:#E0322A;box-shadow:0 4px 0 #8A1410;cursor:pointer}
.bi-sm{font-size:16px;padding:11px 22px}
.end .bi-two{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.bi-pls{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;width:min(92vw,430px)}
.bi-pl{border:none;border-radius:18px;background:#1C2E55;box-shadow:0 5px 0 #0C1630;padding:6px 4px 8px;color:#fff;font:inherit;
  font-weight:700;font-size:14px;cursor:pointer;letter-spacing:.3px}
.bi-pl img{width:min(84px,21vw);height:min(84px,21vw);display:block;margin:0 auto 2px}
.bi-pl:active{transform:translateY(3px);box-shadow:0 2px 0 #0C1630}
.bi-quiz{display:flex;flex-direction:column;align-items:center;gap:8px}
.bi-qh{color:#fff;font-size:clamp(17px,4.6vw,22px);font-weight:600;text-align:center;padding:0 12px;text-shadow:0 2px 0 #0a1330}
.bi-qh b{color:var(--yel)}
.bi-qo{position:relative;width:96px;border:none;border-radius:18px;padding:6px 4px 7px;background:#1C2E55;cursor:pointer;
  box-shadow:0 5px 0 #0C1630;font:inherit;transition:opacity .2s}
.bi-qo img{width:80px;height:80px;display:block;margin:0 auto}
.bi-qo .nm{display:block;color:#C3D3EF;font-size:13px;font-weight:600}
.bi-qo.nope{opacity:.3;animation:bishake .36s}
.bi-qo.yes{box-shadow:0 5px 0 #0C1630,0 0 0 4px var(--grn),0 0 22px rgba(54,212,106,.8);animation:bipop .5s cubic-bezier(.2,1.6,.4,1)}
.bi-qo.bi-hint{animation:biwig 1.7s ease-in-out infinite;box-shadow:0 5px 0 #0C1630,0 0 0 3px var(--yel)}
.bi-conf{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}
.bi-conf i{position:absolute;top:-24px;width:11px;height:15px;border-radius:2px;animation:biconf linear infinite}
@keyframes biconf{from{transform:translateY(0) rotate(0)}to{transform:translateY(110vh) rotate(760deg)}}
.bi-win>*:not(.bi-conf){position:relative;z-index:1}
.bi-cup{font-size:clamp(64px,18vw,104px);line-height:1;animation:bicup 1.3s ease-in-out infinite alternate;
  filter:drop-shadow(0 8px 14px rgba(0,0,0,.5))}
@keyframes bicup{from{transform:translateY(0) rotate(-6deg)}to{transform:translateY(-10px) rotate(6deg)}}
.bi-gold{color:var(--yel)!important}
.bi-stats{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.bi-stats span{background:rgba(10,19,48,.8);color:#fff;font-weight:700;font-size:16px;border-radius:999px;padding:6px 13px}
@media (max-height:620px){.bi-qo{width:80px}.bi-qo img{width:62px;height:62px}.bi-pl img{width:min(64px,19vw);height:min(64px,19vw)}}
.bi-pf{color:#fff;font-size:clamp(16px,4.4vw,21px);font-weight:500;max-width:540px;text-align:center;line-height:1.3;
  text-shadow:0 2px 0 #0a1330}
@media (min-aspect-ratio:5/4){.bi-main{flex-direction:row}.bi-ship{flex:1 1 50%}
  .bi-side{flex:0 1 min(56%,580px);justify-content:center;padding-top:0}}
/* short phones (iPhone SE): a REMEMBER? clue makes the card taller, so the bin
   tiles shrink to fit five across and the ship gives up a little room */
@media (max-height:620px){:root{--t:50px;--s:58px}.bi-ship{min-height:84px}.bt .nm{font-size:10px}
  .bi-q{font-size:13.5px;padding:4px 4px 4px 9px;margin-bottom:6px}.bi-q .say{width:28px;height:28px;font-size:14px}
  .bi-ct{margin-bottom:4px}.bi-bin{margin-top:7px}}
@media (max-height:470px){:root{--t:50px;--s:54px}.bi-bl,.bi-sub{display:none}.bi-ct{font-size:16px;margin-bottom:3px}
  .bi-bin{margin-top:6px}.bi-dots{margin-top:3px}.bi-where{font-size:17px}.bt .nm{font-size:10px}}
`;
document.head.appendChild(css);

window.BuildIt={enter,leave,status,preview,reset(){try{localStorage.removeItem(SAVE_KEY);}catch(e){}St=null;},
  // for the headless checks in tools/
  test:{state:()=>St,ask:ASK,picker,launch,ch2Start:CH2_START,bench:(y)=>{if(y!==undefined){benchYaw=y;spinV=0;benchDrag={x:0,id:-1};}else benchDrag=null;return {yaw:benchYaw,box:shipBox};},trips:TRIPS,items:ITEMS,worlds:WORLDS,startBin:START_BIN,thumb,make:()=>{const r=recipe();
    if(!r||busy)return false;r.ins.forEach((id,i)=>{filled[i]=id;});busy=true;make();return true;}}};
if(scene===SCENE.START)showStart();
})();
