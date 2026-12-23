(()=>{
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s)),fmt=x=>x.toFixed(1);
const params=new URL(location.href).searchParams;
const val=(param,fallback,lo,hi)=>{let v=params.has(param)?Number(params.get(param)):fallback;return Number.isFinite(v)?clamp(Math.round(v),lo,hi):fallback};
let rpm=val('rpm',6,0,6),dir=params.get('dir')==='cw'?'C':'A',n=val('frame',0,0,82),ready=false,batch=0,playing=!params.has('frame')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
let cfg={shell:true,labels:true,hardware:true,z:val('z',37,-470,350),view:'all',zoom:1,az:.54,el:.35};
let pairID=['NT','UT'].includes(params.get('pair'))?params.get('pair'):'NU';
const names={N:'No deflectors',U:'Upward 20°',T:'Down-left 12°'},short={N:'Open',U:'Up',T:'Down-left'};
$('layouts').value=pairID;
$('layouts').onchange=()=>{pairID=$('layouts').value;reload()};
let panels=[],drag=null,last=0;
const render=sceneRenderer((w,h)=>{let e=document.createElement('canvas');e.width=w;e.height=h;return e});
const key=(v,r=rpm,d=dir)=>v+(r===0?'0':d+(r===1?'':r)),stat=(v,r=rpm)=>speedCases[key(v,r)],dirs={A:'CCW',C:'CW'};
const cache=new Map(),jobs=new Map(),payload=new Map();
window.ingest=(k,s)=>{payload.set(k,s)};
function load(k){
 if(cache.has(k))return Promise.resolve(cache.get(k));
 if(jobs.has(k))return jobs.get(k);
 const job=new Promise((resolve,reject)=>{
   const el=document.createElement('script');
   el.src='mix-'+k+'.js';
   el.onerror=()=>{el.remove();reject(Error(k+' unavailable'))};
   el.onload=async()=>{
     try{
       const b=atob(payload.get(k)),bytes=new Uint8Array(b.length);payload.delete(k);
       for(let i=0;i<b.length;i++)bytes[i]=b.charCodeAt(i);
       const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
       const a=new Int8Array(await new Response(stream).arrayBuffer());
       const field=decodeField(a);cache.set(k,field);
       while(cache.size>4)cache.delete(cache.keys().next().value);
       resolve(field);
     }catch(e){reject(e)}finally{el.remove()}
   };
   document.head.append(el)
 }).finally(()=>jobs.delete(k));
 jobs.set(k,job);return job
}
function setup(view){
 cfg.view=view;cfg.zoom=1;cfg.az=view==='scanner'?2.64:.54;cfg.el=view==='scanner'?.41:.35;
 $('zoom').value='1';$('height').value=String(cfg.z);
 $('orbit').hidden=view==='slice';$('plane').hidden=view!=='slice';$('cabinet').style.display=view==='scanner'?'none':'';
 $('hint').textContent=({all:'Drag either cabinet to rotate both views. The trails follow the 3D field. Extra dots near the inlet and scanner help show the local flow.',scanner:'Looking from behind the scanner. Orange outlines the cover gap. Blue outlines the rear wall gap. Drag either view to orbit both.',slice:'Move the height slider to compare the same horizontal section. Color shows full speed. Arrows show horizontal direction.'})[view]+' P10 highlights the slowest 10% of each gap. The values under the views update during playback.';
}
function mark(){
 for(let [x,y] of [['rpm',String(rpm)],['dir',dir],['view',cfg.view]])for(let b of all('[data-'+x+']'))b.setAttribute('aria-pressed',String(b.dataset[x]===y));
 $('play').textContent=playing?'Pause':'Play';last=0;
}
function paint(){
 const theta=Math.abs(angle(key('N'),n));
 $('pose').textContent=(rpm?dirs[dir]+' · '+fmt(rpm*Math.min(1,n/4))+' rpm':'Stopped')+' · '+fmt(theta)+'°';
 $('clock').textContent=(n/8).toFixed(2)+' s';$('time').value=n;
 $('heightName').textContent='z = '+cfg.z+' mm';
 for(let v of ['N','U']){
    let q=stat(pairID[v==='N'?0:1]);const j=v.toLowerCase();
    $(j+'A').textContent=fmt(q.history[0][n]);$(j+'B').textContent=fmt(q.history[1][n]);
    $('badge'+v).textContent=rpm?rpm+' rpm · '+dirs[dir]:'Stopped';
 }
 if(ready)for(let p of panels)render(p.canvas,cfg,p.key,n,p.trail,p.field)
}
const speedCV={"N0":3.10274463202439,"U0":2.7080687928536586,"NC":2.5995813760731705,"UC":2.2031758554390244,"NA":2.7803175513414633,"UA":2.332755282585366,"NC2":2.157313718317073,"UC2":1.8041305566585366,"NA2":2.305041024682927,"UA2":1.8786098550731707,"NC3":1.8399035009268292,"UC3":1.536018830097561,"NA3":1.9446980268048781,"UA3":1.5592974001951219,"NC4":1.6105658363170732,"UC4":1.350342431317073,"NA4":1.6793038062926828,"UA4":1.3395449046829269,"NC5":1.4432027562682928,"UC5":1.220552164707317,"NA5":1.4843312707317073,"UA5":1.1882777977560977,"NC6":1.3158506677804878,"UC6":1.1256830721219513,"NA6":1.3359020851463415,"UA6":1.0802708761707318,"T0":2.684389979195122,"TC":2.198095358097561,"TA":2.371455761487805,"TC2":1.7814462121463415,"TA2":1.933231423512195,"TC3":1.504219473195122,"TA3":1.6187300287804878,"TC4":1.317023302902439,"TA4":1.3992974673414633,"TC5":1.1882396002195121,"TA5":1.246177947,"TC6":1.0949025839268292,"TA6":1.1346820493414633};
function plot(){
 let field=$('metric').value,up=!['tag','slow'].includes(field);
 const speeds=[0,1,2,3,4,5,6];
 const isCV=field==='cv',display=isCV?x=>x.toFixed(2):fmt;
 const series=[...pairID].map(k=>speeds.map(i=>isCV?speedCV[key(k,i)]:stat(k,i)[field]));
 const low=Math.max(0,Math.floor(Math.min(...series.flat())*.9)),high=Math.ceil(Math.max(...series.flat())*1.08);
 const a=$('plot').getContext('2d'),x=i=>84+i*142,y=v=>332-283*(v-low)/(high-low);
 a.clearRect(0,0,1000,418);a.font='24px Arial';a.textAlign='right';a.fillStyle='#435e72';
 for(let j=0;j<=4;j++){
    let v=low+(high-low)*j/4;
    a.fillText(Number(v.toFixed(1)),69,y(v)+8);a.beginPath();a.moveTo(80,y(v));a.lineTo(964,y(v));a.strokeStyle='#ccdae1';a.lineWidth=2;a.stroke();
 }
 a.fillStyle='#0b716812';a.fillRect(x(rpm)-32,25,64,331);
 a.textAlign='center';
 for(let i of speeds){a.font=(i===rpm?'bold ':'')+'25px Arial';a.fillStyle=i===rpm?'#00665f':'#455f73';a.fillText(i+' rpm',x(i),389)}
 series.forEach((s,j)=>{
   a.strokeStyle=a.fillStyle=j?'#bf5e11':'#007b74';a.lineWidth=5;a.beginPath();
   for(let i of speeds)a.lineTo(x(i),y(s[i]));a.stroke();
   for(let i of speeds){
      let u=x(i),v=y(s[i]),r=i===rpm?13:8;
      a.beginPath();if(j)a.rect(u-r,v-r,r*2,r*2);else a.arc(u,v,r,0,Math.PI*2);a.fill();
   }
 });
 $('caption').textContent=$('metric').selectedOptions[0].textContent+' · '+dirs[dir];
 $('rows').innerHTML=speeds.map(i=>{
    let A=series[0][i],B=series[1][i],d=B-A;return '<tr class="'+(i===rpm?'selected':'')+'"><td><button data-speed="'+i+'">'+i+'</button></td><td>'+display(A)+'</td><td>'+display(B)+'</td><td>'+(d>=(isCV ? .005 : .05)?'+':'')+display(d)+'</td></tr>'
 }).join('');
 for(let b of all('[data-speed]'))b.onclick=()=>{rpm=+b.dataset.speed;reload();$('viewer').scrollIntoView()};
 $('plotNote').textContent=(isCV?'Lower CV means more uniform speeds. CV divides the spatial standard deviation of speed by mean speed at each instant, averaged over the final five seconds.':up?'Higher indicates faster air. Speed values average the last five seconds.':'Lower is better. The last column shows percentage points.')+' Lines connect simulated speeds. Click the plot to select an rpm.';
 const open=stat(pairID[0]),pair=stat(pairID[1]);
 for(let i=0;i<2;i++){
   let v=pairID[i],h=i?'right':'left';
   $('title'+(i?'U':'N')).textContent=$(h+'Series').textContent=names[v];
   $(h+'Col').textContent=short[v];
 }
 $('liveNote').innerHTML='<strong>'+(rpm?rpm+' rpm '+dirs[dir]:'Stopped')+'</strong> &nbsp; Switching from '+names[pairID[0]]+' to '+names[pairID[1]]+' changes cover-gap P10 from '+fmt(open.cover)+' to '+fmt(pair.cover)+' mm/s and rear-gap P10 from '+fmt(open.rear)+' to '+fmt(pair.rear)+' mm/s. After five seconds, '+fmt(open.tag)+'% of the marker remains on the left and '+fmt(pair.tag)+'% on the right.';
}
async function reload(){
 let id=++batch;ready=false;mark();paint();plot();
 for(let p of all('.well canvas'))p.style.visibility='hidden';
 $('loading').hidden=false;$('loading').textContent='Opening both airfields…';
 try{
   const keys=[...pairID].map(v=>key(v));
   const fields=await Promise.all(keys.map(load));
   if(id!==batch)return;
   const next=[];
   for(let i=0;i<2;i++){
      const f=fields[i];
      $('loading').textContent='Preparing the '+names[keys[i][0]]+' view…';
      await new Promise(done=>setTimeout(done,8));
      if(id!==batch)return;
      next.push({canvas:$('scene'+(i?'U':'N')),field:f,trail:cfg.view==='slice'?null:tracks(f,cfg.view==='scanner'),key:keys[i]});
   }
   panels=next;ready=true;paint();last=0;
   for(let p of all('.well canvas'))p.style.visibility='visible';
   $('loading').hidden=true;
 }catch(e){
   if(id!==batch)return;
   console.error(e);$('loading').innerHTML='Could not load both fields. <button id="retry">Retry</button>';$('retry').onclick=reload;
 }
}
function tick(t){
 if(playing&&ready&&!document.hidden&&!drag){
   let step=125/Number($('rate').value);if(!last)last=t;
   let count=Math.floor((t-last)/step);
   if(count){last+=count*step;n=(n+count)%83;paint()}
 }else last=0;
 requestAnimationFrame(tick)
}
for(const b of all('[data-rpm]'))b.onclick=()=>{rpm=+b.dataset.rpm;reload()};
for(const b of all('[data-dir]'))b.onclick=()=>{dir=b.dataset.dir;reload()};
for(const b of all('[data-view]'))b.onclick=()=>{setup(b.dataset.view);reload()};
for(const b of all('[data-z]'))b.onclick=()=>{cfg.z=+b.dataset.z;$('height').value=cfg.z;paint()};
$('plot').onpointerdown=e=>{let r=e.currentTarget.getBoundingClientRect();rpm=clamp(Math.round(((e.clientX-r.left)*1000/r.width-84)/142),0,6);reload()};
$('metric').onchange=plot;
$('play').onclick=()=>{playing=!playing;mark()};
$('resetTime').onclick=()=>{n=0;playing=true;mark();paint()};
$('time').oninput=()=>{n=+$('time').value;playing=false;mark();paint()};
$('height').oninput=()=>{cfg.z=+$('height').value;paint()};
$('zoom').oninput=()=>{cfg.zoom=+$('zoom').value;paint()};
$('reset').onclick=()=>{setup(cfg.view);paint()};
$('rate').onchange=()=>last=0;
for(let id of ['hardware','shell','labels'])$(id).onchange=()=>{cfg[id]=$(id).checked;paint()};
for(let p of all('.well canvas')){
 p.onpointerdown=e=>{if(cfg.view==='slice')return;drag=[e.clientX,e.clientY];p.setPointerCapture(e.pointerId)};
 p.onpointermove=e=>{if(!drag)return;cfg.az+=(e.clientX-drag[0])*.009;cfg.el=clamp(cfg.el+(e.clientY-drag[1])*.009,-1.55,1.55);drag=[e.clientX,e.clientY];paint()};
 p.onlostpointercapture=()=>drag=null;
}
$('copy').onclick=async()=>{
 const u=new URL(location.href);u.hash='';u.search=new URLSearchParams({rpm,pair:pairID,dir:dirs[dir].toLowerCase(),view:cfg.view,z:cfg.z,metric:$('metric').value,...(!playing?{frame:n}:{})});
 try{await navigator.clipboard.writeText(u.href);$('copy').textContent='Copied';setTimeout(()=>$('copy').textContent='Copy view link',1600)}catch{prompt('Copy comparison URL',u.href)}
};
$('strip').style.background='linear-gradient(to right,'+COLORS.join(',')+')';
if(Array.from($('metric').options).some(o=>o.value===params.get('metric')))$('metric').value=params.get('metric');
function fixture(){
 const t=+$('tilt').value,r=+$('roll').value,a=t*Math.PI/180,dy=45.4*Math.tan(a);
 const g=$('fixture').getContext('2d'),s=4.7,R=Math.hypot(24.58,12.29+dy);
 const mint='#79f2d0',white='#f1f7fa',gold='#ffc178',soft='#a8c7db';
 function line(x,y,u,v,c=soft,w=3){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 function text(z,x,y,c=white,px=24){g.fillStyle=c;g.font='600 '+px+'px Arial';g.textAlign='center';g.fillText(z,x,y)}
 function circle(rad,c,w){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(0,0,rad,0,Math.PI*2);g.stroke()}
 g.fillStyle='#0a2031';g.fillRect(0,0,1040,545);
 text('Front  /  50 mm port',254,48);text('Section along tilt',771,48);
 line(512,32,512,510,'#28455a',2);g.save();g.translate(254,274);
 g.setLineDash([9,8]);circle(R*s,soft,3);g.setLineDash([]);circle(25*s,'#43667b',10);
 g.rotate(-r*Math.PI/180);
 for(let p of [-12.29,12.29]){
   g.fillStyle='#f6ae5188';g.fillRect(-24.58*s,-p*s,49.16*s,-dy*s);
   line(-24.58*s,-p*s,24.58*s,-p*s,gold,6);
   line(-24.58*s,-(p+dy)*s,24.58*s,-(p+dy)*s,gold,3)
 }
 if(t){line(0,0,0,-168,mint,7);line(0,-168,-15,-142,mint,7);line(0,-168,15,-142,mint,7)}
 g.restore();text('Swept Ø '+fmt(2*R)+' mm',254,501,soft);
 let x=610,y=290,h=x+18.19*s,j=h+45.4*s;
 line(x,100,x,y-25*s,soft,11);line(x,y+25*s,x,456,soft,11);
 g.setLineDash([10,7]);line(x-30,y,j+48,y,'#698698',2);g.setLineDash([]);
 for(let p of [-12.29,12.29]){line(h,y-p*s,j,y-(p+dy)*s,gold,9)}
 line(x-35,y,h,y,mint,5);line(h,y,j,y-dy*s,mint,5);line(j,y-dy*s,j-21,y-dy*s-10,mint,5);line(j,y-dy*s,j-17,y-dy*s+17,mint,5);
 text(t+'°',790,120,gold,34);text('18.2 mm offset  ·  45.4 mm run',773,501,soft);
 $('rollText').textContent=r+'° from up toward left';$('tiltText').textContent=t+'°';
 $('turnStatus').textContent=(r%360===0&&t===20||r===135&&t===12)?'This position has a simulated airflow field.':'Geometry preview only. The simulation above stays at its selected settings.';
}
$('roll').oninput=$('tilt').oninput=fixture;
$('up').onclick=()=>{$('roll').value=0;$('tilt').value=20;fixture()};
$('diag').onclick=()=>{$('roll').value=135;$('tilt').value=12;fixture()};
$('compareTilt').onclick=()=>{$('layouts').value='UT';$('layouts').onchange();$('viewer').scrollIntoView()};
fixture();

setup(['scanner','slice'].includes(params.get('view'))?params.get('view'):'all');reload();requestAnimationFrame(tick)
})();
