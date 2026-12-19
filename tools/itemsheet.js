// A picture of every Build It item, grouped. Serve over http first:
//   python3 -m http.server 8123   then   node tools/itemsheet.js out.png [url] [ch2]
// "ch2" shows only what chapter 2 added.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await b.newPage({viewport:{width:1200,height:process.argv[4]==='ch2'?720:1300},deviceScaleFactor:2});
 await p.goto(process.argv[3]||'http://localhost:8123/');await p.waitForTimeout(1500);
 await p.evaluate(ch2=>{const T=BuildIt.test;let ids=Object.keys(T.items);
   if(ch2)ids=ids.slice(ids.indexOf('zinc'));
   const kinds={raw:'FOUND',tool:'TOOLS',bit:'MADE',part:'SHIP PARTS'};
   let h='<div style="position:fixed;inset:0;z-index:99;background:#0b1430;padding:14px;font-family:inherit;color:#fff;overflow:hidden">';
   h+='<div style="font-size:22px;font-weight:700;margin-bottom:6px">STAR FORGE BUILD IT: '+(ch2?'new in ship 2':'every item')+'</div>';
   for(const k of ['raw','tool','bit','part']){
     h+='<div style="color:#9FB4D8;font-size:13px;font-weight:700;letter-spacing:2px;margin:8px 0 4px">'+kinds[k]+'</div><div style="display:flex;flex-wrap:wrap;gap:8px">';
     for(const id of ids.filter(i=>T.items[i].kind===k))
       h+='<div style="width:122px;background:#1C2E55;border-radius:14px;text-align:center;padding:4px 2px 6px"><img src="'+T.thumb(id)+'" style="width:110px;height:110px"><div style="font-size:13px;font-weight:600">'+T.items[id].name+'</div></div>';
     h+='</div>';}
   document.body.insertAdjacentHTML('beforeend',h+'</div>');},process.argv[4]==='ch2');
 await p.waitForTimeout(500);
 await p.screenshot({path:process.argv[2]||'items.png'});
 await b.close();})();
