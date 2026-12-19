// Plays STAR FORGE: BUILD IT from the start page to Neptune in a real browser.
// Serve the folder over http first (module imports fail on file://):
//   python3 -m http.server 8123   then   node tools/buildit.js [url] [outdir]
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8123/';
const OUT=process.argv[3]||'.';
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await b.newPage({viewport:{width:430,height:860},deviceScaleFactor:1});
 const errs=[];p.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
 p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text());});
 const log=[],ok=(c,msg)=>log.push((c?'ok   ':'FAIL ')+msg);
 await p.goto(URL);await p.evaluate(()=>localStorage.clear());await p.reload();
 await p.waitForFunction(()=>window.__mkForge||window.__forgeErr,null,{timeout:15000}).catch(()=>{});
 await p.waitForTimeout(800);
 ok(await p.evaluate(()=>scene===SCENE.START),'boots to the start page');
 ok(await p.$('#mOrig')&&await p.$('#mBuild'),'two mode cards');
 await p.screenshot({path:OUT+'/bi-start.png'});

 // Original still works as before
 await p.click('#mOrig');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>scene===SCENE.BUILD&&ALT===null),'Original opens the parts builder, Build It hooks off');
 await p.reload();await p.waitForTimeout(800);

 // Build It
 await p.click('#mBuild');await p.waitForTimeout(900);
 ok(await p.evaluate(()=>scene===SCENE.CRAFT&&!!ALT),'Build It opens the workshop');
 await p.screenshot({path:OUT+'/bi-work0.png'});
 // a wrong piece bounces back
 const T=BuildIt=>0;
 const st=()=>p.evaluate(()=>{const s=BuildIt.test.state();return {ch:s.ch,trip:s.trip,step:s.step,phase:s.phase,parts:s.parts.slice(),bin:Object.assign({},s.bin)};});
 const center=async sel=>{const r=await (await p.$(sel)).boundingBox();return [r.x+r.width/2,r.y+r.height/2];};
 const drag=async(from,to)=>{const a=await center(from),c=await center(to);
   await p.mouse.move(a[0],a[1]);await p.mouse.down();
   for(let i=1;i<=8;i++){await p.mouse.move(a[0]+(c[0]-a[0])*i/8,a[1]+(c[1]-a[1])*i/8);await p.waitForTimeout(16);}
   await p.mouse.up();await p.waitForTimeout(260);};
 await drag('.bt[data-id="sand"]','.slot[data-i="0"]');
 ok(await p.evaluate(()=>!document.querySelector('.slot[data-i="0"]').classList.contains('full')),'wrong piece does not go in');
 // the hint: wait, then the right piece wiggles
 await p.waitForTimeout(5400);
 ok(await p.evaluate(()=>!!document.querySelector('.bt.bi-hint[data-id="iron"]')),'after 5s the iron wiggles as a hint');
 await p.screenshot({path:OUT+'/bi-hint.png'});
 // drag iron, then tap wood: the last piece makes the hammer
 await drag('.bt[data-id="iron"]','.slot[data-i="0"]');
 ok(await p.evaluate(()=>document.querySelector('.slot[data-i="0"]').classList.contains('full')),'iron dragged onto its shadow');
 await p.click('.bt[data-id="wood"]');await p.waitForTimeout(1000);
 ok(await p.evaluate(()=>document.querySelector('#biFact.show')!==null),'fact bubble pops up');
 await p.screenshot({path:OUT+'/bi-made.png'});
 await p.waitForTimeout(1300);
 let s=await st();
 ok(s.step===1&&s.bin.hammer===1&&s.bin.iron===4&&s.bin.wood===3,'hammer made, iron and wood used up: '+JSON.stringify(s.bin));

 // run the rest of every trip, flying in between
 const finishTrip=async(n)=>{
   for(let k=0;k<12;k++){
     const r=await p.evaluate(()=>BuildIt.test.make());
     if(!r){s=await st();if(s.phase==='ready')break;await p.waitForTimeout(300);continue;}
     await p.waitForTimeout(2100);
   }
   s=await st();
   ok(s.phase==='ready','trip '+(n+1)+' all made, parts: '+s.parts.join(','));
   await p.screenshot({path:OUT+'/bi-ready'+n+'.png'});
   await p.click('#biGo');await p.waitForTimeout(1500);
   ok(await p.evaluate(()=>scene===SCENE.FLY),'trip '+(n+1)+' flying');
   await p.screenshot({path:OUT+'/bi-fly'+n+'.png'});
 };
 const fly=async(n)=>{       // win the flight and land
   await p.evaluate(()=>{fly.picked=fly.goal;fly.boss=null;winMission();});await p.waitForTimeout(1400);
   await p.screenshot({path:OUT+'/bi-land'+n+'.png'});
   return await st();
 };
 // chapter 1: Earth to Neptune
 for(let n=0;n<5;n++){
   await finishTrip(n);
   if(n===1){   // crash once: try again
     await p.evaluate(()=>{loseMission();});await p.waitForTimeout(1200);
     ok(!!await p.$('#biRetry'),'crash shows TRY AGAIN');
     await p.click('#biRetry');await p.waitForTimeout(600);
     ok(await p.evaluate(()=>scene===SCENE.FLY&&!fly.over),'TRY AGAIN flies again');
   }
   s=await fly(n);
   if(n<4){
     ok(s.trip===n+1&&s.phase==='land','landed, trip '+s.trip);
     await p.click('#biOn');await p.waitForTimeout(800);
     ok(await p.evaluate(()=>scene===SCENE.CRAFT),'back in the workshop');
   }else ok(s.phase==='done'&&!!await p.$('#biCh2'),'made it to Neptune, BUILD SHIP 2 offered');
 }
 // saved: home and back keeps progress
 await p.click('#biOut2');await p.waitForTimeout(500);
 ok(await p.evaluate(()=>scene===SCENE.START&&ALT===null),'home returns to the start page');
 let lbl=await p.evaluate(()=>document.querySelector('#mBuild').textContent);
 ok(/Ship 2 is waiting/.test(lbl),'start card remembers: '+lbl.replace(/\s+/g,' ').trim());
 await p.screenshot({path:OUT+'/bi-start2.png'});
 ok(await p.evaluate(()=>ship.body===-1&&ship.theme===0&&level===1),'Original settings restored');

 // chapter 2, picked up from the saved game
 await p.click('#mBuild');await p.waitForTimeout(900);
 ok(!!await p.$('#biCh2'),'workshop offers BUILD SHIP 2');
 await p.screenshot({path:OUT+'/bi-ch1done.png'});
 await p.click('#biCh2');await p.waitForTimeout(1500);
 ok(!!await p.$('.bi-kit #biOn'),'ship 2 intro with its new stuff');
 await p.screenshot({path:OUT+'/bi-ch2intro.png'});
 await p.click('#biOn');await p.waitForTimeout(900);
 s=await st();
 ok(s.trip===5&&s.step===0&&s.bin.zinc===3&&s.bin.diamond===1&&s.bin.hammer===1,'ship 2 bench, bin: '+JSON.stringify(s.bin));
 await p.screenshot({path:OUT+'/bi-ch2work.png'});
 // first ship 2 recipe by tapping: steel = iron + coal
 await p.click('.bt[data-id="iron"]');await p.waitForTimeout(300);await p.click('.bt[data-id="coal"]');await p.waitForTimeout(2600);
 s=await st();
 ok(s.step===1&&s.bin.steel===1,'steel made by tapping');
 for(let n=5;n<9;n++){
   await finishTrip(n);
   const f=await p.evaluate(()=>({lv:level,def:ship.defense>=0?DEFENSES[ship.defense].name:'',
     hud:(document.querySelector('.def')||{}).textContent||'',pw:chosenPower,sh:fly.shield}));
   log.push('     trip '+(n+1)+' flight: '+JSON.stringify(f));
   if(n===6)ok(f.lv===6&&f.def==='Pulse'&&/FREEZE RAY/.test(f.hud),'boss trip has the freeze ray');
   s=await fly(n);
   if(n<8){
     ok(s.trip===n+1&&s.phase==='land','landed, trip '+s.trip);
     await p.click('#biOn');await p.waitForTimeout(800);
   }else ok(s.phase==='done'&&!!await p.$('#biNew'),'made it home to Earth');
 }
 s=await st();
 ok(Object.keys(s.bin).filter(k=>s.bin[k]>0).sort().join(',')==='hammer,solar,welder','only tools left: '+JSON.stringify(s.bin));
 await p.click('#biOut2');await p.waitForTimeout(500);
 lbl=await p.evaluate(()=>document.querySelector('#mBuild').textContent);
 ok(/made it home/.test(lbl),'start card: '+lbl.replace(/\s+/g,' ').trim());

 // a game saved by the previous build, sitting at Neptune, carries over
 await p.evaluate(()=>localStorage.setItem('sf-buildit-v1',JSON.stringify({v:1,trip:5,step:0,bin:{hammer:1,solar:1},
   parts:['hull','cockpit','thruster','rocket','wings','blaster','shield','supermagnet','booster'],phase:'done',fresh:[],saved:3})));
 await p.reload();await p.waitForTimeout(900);
 await p.click('#mBuild');await p.waitForTimeout(900);
 ok(!!await p.$('#biCh2'),'an older save at Neptune gets BUILD SHIP 2');
 await p.click('#biCh2');await p.waitForTimeout(600);await p.click('#biOn');await p.waitForTimeout(600);
 s=await st();ok(s.ch===2&&s.parts.length===9&&s.bin.iron===7,'older save moved on to ship 2, ship 1 kept');

 // landscape phone
 await p.setViewportSize({width:860,height:400});
 await p.evaluate(()=>{BuildIt.reset();});await p.reload();await p.waitForTimeout(900);
 await p.click('#mBuild');await p.waitForTimeout(900);
 await p.screenshot({path:OUT+'/bi-land-phone.png'});
 const fits=await p.evaluate(()=>{const r=document.querySelector('.bi-tiles').getBoundingClientRect();return r.bottom<=innerHeight+1;});
 ok(fits,'landscape: bin fits on screen');
 await p.setViewportSize({width:1280,height:800});await p.waitForTimeout(600);
 await p.screenshot({path:OUT+'/bi-desktop.png'});

 console.log(log.join('\n'));
 console.log(errs.length?errs.join('\n'):'no page errors');
 await b.close();
})();
