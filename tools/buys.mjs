// node tools/buys.mjs OUT W H : paint, wheels, gauges and parts tried on, asked about and paid for by keyboard (below 900 px wide: a phone). Stills in OUT-*.png. Exits with 1. PORT, default 8123
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright');
const [, , out = 'tools/out/buys', W = 1280, H = 720] = process.argv,
  port = process.env.PORT || 8123;
let bad=0;const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:+W,height:+H},hasTouch:+W<900,isMobile:+W<900});
p.on('pageerror',e=>bad++||console.log('PAGE ERROR',e.message,e.stack?.slice(0,400)));
await p.goto(`http://localhost:${port}/index.html?dev`);await p.waitForFunction('window.__drive?.ready',null,{timeout:60000});
await p.evaluate(()=>{const d=__drive;d.shot({d:0,s:448});const C=d.camp();C.career.replace({cash:4e5,cars:{kagero:{parts:{engine:2,turbo:1}}},current:'kagero'});C.enterMode();d.S.run=true;document.getElementById('title')?.remove();C.roam();d.menu().open('garage');});
const st=()=>p.evaluate(()=>{const c=__drive.camp().career;return {k:document.activeElement?.dataset.k,cash:c.state.cash,look:Object.values(c.state.cars.kagero.look).join(''),g:c.state.gauges.join(),e:c.level('kagero','engine'),n:Object.keys(c.state.cars).length,bar:document.querySelector('.cm-ask,.cm-again')?.textContent||''}});
const on=async(k,want)=>{await p.evaluate(k=>{const e=document.querySelector(`[data-k="${k}"]`);e.focus();},k);await p.waitForTimeout(400);await p.keyboard.press('Enter');await p.waitForTimeout(60);const s=await st(),ok=Object.entries(want).every(([a,v])=>s[a]===v);if(!ok)bad++;console.log(ok?'  ok  ':'  FAIL',k,JSON.stringify(s),ok?'':JSON.stringify(want))};
const snap=async n=>{await p.evaluate(()=>__drive.frame(.3,true));await p.screenshot({path:`${out}-${n}.png`})};
await on('look',{});await on('paint3',{look:'3000',cash:4e5,bar:''});await on('wheels1',{look:'3000',cash:4e5,k:'wheels1'});await on('wing2',{look:'3000',cash:4e5,k:'wing2'});await on('glow2',{cash:4e5});await snap('look');
await on('notnow',{look:'3000',cash:4e5,bar:'',k:'glow2'});await on('wheels1',{bar:'Five-spoke¥340,000 left after'});await on('wheels1',{k:'pay',cash:4e5});await on('pay',{look:'3100',cash:34e4,bar:'',k:'wheels1'});await on('wheels0',{look:'3000',cash:34e4});await on('wheels1',{look:'3100',cash:34e4});
await on('back',{});await on('gauges',{});await on('g-boost',{k:'pay',g:'',cash:34e4});await snap('gauge');await on('pay',{k:'g-boost',g:'boost',cash:27e4});await on('row-vfd',{bar:'',cash:27e4});await on('fit',{k:'pay',cash:27e4});await on('pay',{g:'boost,vfd',cash:11e4});await on('g-red',{k:'pay',cash:11e4});await on('row-pit',{bar:''});await on('fit',{bar:'',cash:11e4});
await on('back',{});await on('tune',{});await on('row-brakes',{});await on('fit',{k:'fit',bar:'Press again to confirm',cash:11e4});await snap('tune');await on('row-engine',{bar:''});await on('level0',{k:'fit',e:2});await on('fit',{e:0,bar:''});
// at the bar a double tap pays nothing
await on('back',{});await on('look',{});
await p.evaluate(()=>{const q=k=>document.querySelector(`[data-k="${k}"]`);q('glow2').click();q('glow2').click();q('pay').click();});{const s=await st(),ok=s.cash===11e4&&s.k==='pay';if(!ok)bad++;console.log(ok?'  ok  ':'  FAIL','a double tap pays nothing',JSON.stringify(s))}
// touch or mouse on real places: is the bar in view?
console.log(await p.evaluate(()=>{const r=document.querySelector('[data-k=pay]').getBoundingClientRect();return `pay ${Math.round(r.top)}-${Math.round(r.bottom)} of ${innerHeight}`}));
await on('pay',{bar:''});// a car at the dealer: asked for, then paid
await p.evaluate(() => {
  __drive.camp().career.state.cash = 5e6;
  __drive.menu().open('dealer');
});
await on('row-momo', { n: 1 });
await on('buy', { k: 'pay', n: 1, cash: 5e6 });
await on('pay', { n: 2, bar: '' });
console.log(bad?bad+' FAIL':'all ok');await b.close();process.exit(bad?1:0);
