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
 const st=()=>p.evaluate(()=>{const s=BuildIt.test.state();return {brain:s.brain||0,ch:s.ch,trip:s.trip,step:s.step,phase:s.phase,parts:s.parts.slice(),bin:Object.assign({},s.bin)};});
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

 // every REMEMBER? clue still sits on a real recipe
 const asks=await p.evaluate(()=>{const T=BuildIt.test.trips,A=BuildIt.test.ask;
   return Object.keys(A).map(k=>{const [t,i]=k.split('.').map(Number);const r=T[t]&&T[t][i];return r?k+' '+r.out+'('+r.ins.join('+')+')':k+' MISSING';});});
 ok(asks.every(a=>!/MISSING/.test(a)),asks.length+' REMEMBER? recipes: '+asks.join(', '));
 const qn=()=>p.evaluate(()=>document.querySelectorAll('.slot.q').length);
 // trip 2 opens with a REMEMBER? card: wire. Two wrong tries bring a faded piece back.
 const memoryTest=async()=>{
   ok(await qn()===2&&!!await p.$('.bi-rm'),'REMEMBER? card for wire: two ? slots, clue: '+
     await p.evaluate(()=>document.querySelector('.bi-q').textContent));
   await p.screenshot({path:OUT+'/bi-remember.png'});
   await p.click('.bt[data-id="sand"]');await p.waitForTimeout(500);
   ok(await qn()===2,'one wrong try: still ?');
   await p.click('.bt[data-id="iron"]');await p.waitForTimeout(500);
   ok(await qn()===1,'two wrong tries: one faded piece comes back');
   await p.click('.bt[data-id="copper"]');await p.waitForTimeout(300);await p.click('.bt[data-id="hammer"]');await p.waitForTimeout(2700);
   s=await st();ok(s.step===1&&s.brain===0,'wire made with help, no brain point');
   await p.evaluate(()=>BuildIt.test.make());await p.waitForTimeout(2200);       // solar panel
   ok(await qn()===2,'fuel is a REMEMBER? card too');
   await drag('.bt[data-id="ice"]','.slot[data-i="1"]');
   ok(await p.evaluate(()=>document.querySelector('.slot[data-i="0"]').classList.contains('full')),'ice dropped on any ? goes where it belongs');
   await p.click('.bt[data-id="solar"]');await p.waitForTimeout(1000);
   ok(!!await p.$('.bi-brain'),'remembered with no help: YOU REMEMBERED!');
   await p.screenshot({path:OUT+'/bi-remembered.png'});
   await p.waitForTimeout(2000);
   s=await st();ok(s.step===3&&s.brain===1,'fuel made, brain points: '+s.brain);
 };
 // on the Moon: fly the trip again just for fun, crash, retry, answer the quiz
 const funTest=async()=>{
   const before=await st();
   ok(!!await p.$('#biRe'),'landing offers FLY IT AGAIN');
   await p.click('#biRe');await p.waitForTimeout(1200);
   const hud=()=>p.evaluate(()=>({fly:scene===SCENE.FLY&&!fly.over,lb:(document.querySelector('.pill.lv')||{}).textContent,lv:level}));
   let f=await hud();ok(f.fly&&/MOON/.test(f.lb)&&f.lv===1,'fun flight to the Moon: '+JSON.stringify(f));
   await p.evaluate(()=>loseMission());await p.waitForTimeout(1300);
   await p.click('#biRetry');await p.waitForTimeout(800);
   f=await hud();ok(f.fly&&/MOON/.test(f.lb),'crash on a fun flight: TRY AGAIN flies the same one');
   await p.evaluate(()=>{fly.picked=fly.goal;fly.boss=null;winMission();});await p.waitForTimeout(1400);
   ok(!!await p.$('.bi-quiz')&&await p.evaluate(()=>getComputedStyle(document.getElementById('biFunFact')).display==='none'),
     'fun landing asks what you found, fact hidden till answered');
   await p.screenshot({path:OUT+'/bi-quiz.png'});
   await p.click('.bi-qo[data-ok="0"]');await p.waitForTimeout(400);
   ok(await p.evaluate(()=>document.querySelector('.bi-qo[data-ok="1"]').classList.contains('bi-hint')),'wrong answer: the right one wiggles');
   await p.click('.bi-qo[data-ok="1"]');await p.waitForTimeout(500);
   ok(await p.evaluate(()=>getComputedStyle(document.getElementById('biFunFact')).display!=='none'&&/Yes/.test(document.querySelector('.bi-qh').textContent)),
     'right answer: '+await p.evaluate(()=>document.querySelector('.bi-qh').textContent));
   await p.click('#biBack');await p.waitForTimeout(800);
   const after=await st();
   ok(await p.evaluate(()=>scene===SCENE.CRAFT)&&JSON.stringify(after.bin)===JSON.stringify(before.bin)&&after.trip===before.trip&&after.brain===before.brain,
     'fun flight changed nothing saved');
 };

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
   if(n===1)await memoryTest();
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
     if(n===0)await funTest();
     else{await p.click('#biOn');await p.waitForTimeout(800);}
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
 // the FLY button on the bench: anywhere he has been
 await p.click('#biFlyAny');await p.waitForTimeout(600);
 ok(await p.evaluate(()=>document.querySelectorAll('.bi-pl').length)===5,'FLY button: the 5 places ship 1 has been');
 await p.screenshot({path:OUT+'/bi-picker5.png'});
 await p.click('#biPkBack');await p.waitForTimeout(700);
 s=await st();ok(await p.evaluate(()=>scene===SCENE.CRAFT)&&s.step===1,'BACK: workshop as it was');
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
   }else{
     const wt=await p.evaluate(()=>(document.querySelector('.bi-win')||{}).textContent||'');
     ok(s.phase==='done'&&!!await p.$('.bi-win #biFlyAgain')&&/YOU WON/.test(wt)&&!await p.$('#biNew'),'made it home: '+wt.replace(/\s+/g,' ').trim());
     await p.waitForTimeout(600);await p.screenshot({path:OUT+'/bi-won.png'});
     await p.click('#biFlyAgain');await p.waitForTimeout(700);
     ok(await p.evaluate(()=>document.querySelectorAll('.bi-pl').length)===9,'FLY AGAIN: all 9 places');
     await p.screenshot({path:OUT+'/bi-picker.png'});
     await p.click('.bi-pl[data-t="2"]');await p.waitForTimeout(1200);
     const g=await p.evaluate(()=>({lv:level,def:ship.defense>=0?DEFENSES[ship.defense].name:'',lb:(document.querySelector('.pill.lv')||{}).textContent}));
     ok(g.lv===3&&g.def==='Pulse'&&/JUPITER/.test(g.lb),'fun flight on ship 2 with its freeze ray: '+JSON.stringify(g));
     await p.evaluate(()=>{fly.picked=fly.goal;fly.boss=null;winMission();});await p.waitForTimeout(1400);
     await p.click('#biBack');await p.waitForTimeout(800);
     const ct=await p.evaluate(()=>(document.querySelector('#biCard')||{}).textContent||'');
     s=await st();ok(s.phase==='done'&&/YOU WON THE GAME/.test(ct)&&!!await p.$('#biCard #biFlyAgain'),'workshop stays won: '+ct.trim());
     await p.screenshot({path:OUT+'/bi-wonbench.png'});
   }
 }
 s=await st();
 ok(Object.keys(s.bin).filter(k=>s.bin[k]>0).sort().join(',')==='hammer,solar,welder','only tools left: '+JSON.stringify(s.bin));
 await p.click('#biHome');await p.waitForTimeout(500);
 lbl=await p.evaluate(()=>document.querySelector('#mBuild').textContent);
 ok(/won the game/.test(lbl),'start card: '+lbl.replace(/\s+/g,' ').trim());

 // a game saved by the previous build, sitting at Neptune, carries over
 await p.evaluate(()=>localStorage.setItem('sf-buildit-v1',JSON.stringify({v:1,trip:5,step:0,bin:{hammer:1,solar:1},
   parts:['hull','cockpit','thruster','rocket','wings','blaster','shield','supermagnet','booster'],phase:'done',fresh:[],saved:3})));
 await p.reload();await p.waitForTimeout(900);
 await p.click('#mBuild');await p.waitForTimeout(900);
 ok(!!await p.$('#biCh2'),'an older save at Neptune gets BUILD SHIP 2');
 await p.click('#biCh2');await p.waitForTimeout(600);await p.click('#biOn');await p.waitForTimeout(600);
 s=await st();ok(s.ch===2&&s.parts.length===9&&s.bin.iron===7,'older save moved on to ship 2, ship 1 kept');

 // the Original: the last level says YOU WON THE GAME and keeps him there,
 // and his level survives closing the page
 await p.evaluate(()=>{BuildIt.reset();localStorage.removeItem('sf-orig-v1');});await p.reload();await p.waitForTimeout(900);
 await p.click('#mOrig');await p.waitForTimeout(400);
 await p.evaluate(()=>{level=MAX_LEVEL;unlockPoints=MAX_LEVEL;for(const sl of SLOTS)if(ship[sl.key]<0)ship[sl.key]=0;startMission();});
 await p.waitForTimeout(800);
 await p.evaluate(()=>{fly.picked=fly.goal;fly.boss=null;winMission();});await p.waitForTimeout(1400);
 const et=await p.evaluate(()=>(document.querySelector('.end-t')||{}).textContent||'');
 ok(/YOU WON THE GAME/.test(et),'Original, last level: '+et);
 await p.screenshot({path:OUT+'/orig-won.png'});
 await p.click('#endGo');await p.waitForTimeout(500);
 ok(await p.evaluate(()=>level===MAX_LEVEL&&scene===SCENE.BUILD),'Original: winning does not send him back to level 1');
 await p.reload();await p.waitForTimeout(900);
 lbl=await p.evaluate(()=>document.querySelector('#mOrig').textContent);
 ok(await p.evaluate(()=>level===MAX_LEVEL)&&/you won/.test(lbl),'Original: level kept after a reload: '+lbl.replace(/\s+/g,' ').trim());
 await p.evaluate(()=>localStorage.removeItem('sf-orig-v1'));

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
