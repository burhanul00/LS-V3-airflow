(()=>{
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s)),fmt=x=>x.toFixed(1);
const combined=k=>k[0]!=='N'&&k[1]!=='0',rank=(sort='score',filter='all')=>Object.keys(results).filter(k=>filter==='all'||combined(k)===(filter==='pairs')).sort((a,b)=>(results[b][sort]-results[a][sort])*(sort==='both'||sort==='slow'?-1:1));
const best=rank('score','pairs')[0],params=new URL(location.href).searchParams;
let key=Object.hasOwn(results,params.get('case'))?params.get('case'):best;
let cfg={shell:true,labels:true,hardware:true,z:clamp(params.has('z')?+params.get('z')||0:-9,-470,350),view:'all',zoom:1,az:.54,el:.35};
let n=clamp(Math.round(+params.get('frame')||0),0,82),playing=!params.has('frame')&&!matchMedia('(prefers-reduced-motion: reduce)').matches,ready=false,last=0,current=0,particles,sample,drag,painted=null;
const render=sceneRenderer((w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c});
const fields={},arrivals={},jobs={};
window.ingest=(k,data)=>{
 arrivals[k]=(async()=>{
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    let stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return decodeField(new Int8Array(await new Response(stream).arrayBuffer()))
 })()
};
function fetchCase(k){
 if(fields[k])return Promise.resolve(fields[k]);
 if(!jobs[k])jobs[k]=new Promise((resolve,reject)=>{
    let tag=document.createElement('script');tag.src='mix-'+k+'.js';
    tag.onerror=reject;tag.onload=async()=>{try{
      const field=await arrivals[k];if(!field)throw Error('Missing data');
      fields[k]=field;resolve(field);
    }catch(err){reject(err)}};
    document.head.append(tag)
 });
 return jobs[k]
}
function configureView(v){
 cfg.view=v;cfg.az=v==='scanner'?2.64:.54;cfg.el=v==='scanner'?.41:.35;cfg.zoom=1;$('zoom').value=1;
 $('orbit').hidden=v==='slice';$('plane').hidden=v!=='slice';$('height').value=cfg.z;
 $('enclosure').style.display=v==='scanner'?'none':'';
 $('hint').textContent={all:'Drag to orbit the transparent assembly. Trails show local air motion throughout the LS. The ring at the lower port marks the inlet.',scanner:'Looking from the rear. The boxes outline the two sampled gaps. The scanner stays fixed while the caddies move past it.',slice:'Drag the height slider. Color shows speed. Arrows show horizontal direction. The orange and white boxes indicate the scanner gaps.'}[v]
}
function graph(){
 const a=$('graph').getContext('2d'),mode=$('metric').value,h=results[key].hist;
 const series=mode==='tag'?[h[5],results.N0.hist[5]]:mode==='mean'?[h[0],h[1]]:[h[2],h[3]];
 const low=mode==='tag'?0:Math.max(0,Math.floor(Math.min(...series.flat())-1)),high=mode==='tag'?100:Math.ceil(Math.max(...series.flat())+1);
 const x=i=>68+722*i/82,y=v=>186-(v-low)*165/(high-low);
 a.clearRect(0,0,828,230);a.font='22px Arial';a.textAlign='right';a.fillStyle='#496275';
 for(let v of [low,(low+high)*.5,high]){a.fillText(v,57,y(v)+7);a.beginPath();a.moveTo(68,y(v));a.lineTo(790,y(v));a.lineWidth=1.6;a.strokeStyle='#c9d5db';a.stroke()}
 a.textAlign='center';for(let i of [0,16,32,48,64,80])a.fillText(i/8+' s',x(i),224);
 a.beginPath();a.moveTo(x(n),10);a.lineTo(x(n),192);a.lineWidth=2;a.strokeStyle='#39526b';a.stroke();
 series.forEach((arr,i)=>{
   a.beginPath();arr.forEach((s,j)=>a.lineTo(x(j),y(s)));
   a.lineWidth=4;a.fillStyle=a.strokeStyle=i?'#15618f':'#ad4c0c';a.stroke();a.beginPath();a.arc(x(n),y(arr[n]),7,0,Math.PI*2);a.fill();
   $('val'+(i?'B':'A')).textContent=fmt(arr[n])+(mode==='tag'?'%':'')
 })
}
function paint(){
 $('time').value=n;$('clock').textContent=(n/8).toFixed(2)+' s';
 $('pose').textContent=(key[1]==='0'?'0':Math.min(1,n/4).toFixed(2))+' rpm · '+fmt(Math.abs(angle(key,n)))+'°';
 $('alt').textContent='Height z = '+cfg.z+' mm';graph();
 if(ready)render($('scene'),cfg,key,n,particles,sample)
}
function rpmTarget(){return 'rpm.html?rpm='+$('changeRPM').value+'&dir='+(key[1]==='C'?'cw':'ccw')+'&view='+cfg.view+'&z='+cfg.z+'&pair='+('DL'.includes(key[0])?'NT':'NU')}
$('changeRPM').onchange=()=>location.assign(rpmTarget());
function controls(){
 $('changeRPM').value=key[1]==='0'?'0':'1';$('rpmLink').href=rpmTarget();
 $('play').textContent=playing?'Pause':'Play';last=0;
 for(const [name,v] of [['spin',key[1]],['view',cfg.view]])for(let b of all('[data-'+name+']'))b.setAttribute('aria-pressed',String(b.dataset[name]===v));
 $('vanes').value=key[0];$('name').textContent=results[key].name+'  /  '+({C:'CW',A:'CCW',0:'stopped'})[key[1]];
 $('geometry').textContent=key[0]==='N'?'Open inlet with no deflectors.':'Two parallel vanes at 20° '+settings[key[0]][0].toLowerCase()+', starting '+fmt(settings[key[0]][2])+' mm inside the window. Viewed from the front.';
 $('control').disabled=key[0]==='N';$('control').textContent=key[1]==='0'?'Stopped, no vanes':'Same motion, no vanes';
 const tag=$('metric').value==='tag';
 $('labA').textContent=tag?'Selected':'Cover gap';$('labB').textContent=tag?'Stopped, no vanes':'Rear gap';
 $('explain').textContent=tag?'Both gaps started with a passive marker. Less remaining suggests faster local clearing.':'Tap the chart to pause at any time. The 10th percentile is the speed below which 10% of the gap volume falls.';
 all('#rows tr').forEach(tr=>tr.classList.toggle('active',tr.dataset.key===key));
}
async function select(k){
 key=k;const job=++current;ready=false;controls();paint();
 $('loading').textContent='Opening the velocity field…';$('loading').hidden=false;$('scene').style.visibility='hidden';
 try{
  const f=await fetchCase(k);if(current!==job)return;
  sample=f;particles=cfg.view==='slice'?null:tracks(f,cfg.view==='scanner');
  ready=true;paint();last=0;$('loading').hidden=true;$('scene').style.visibility='visible';
 }catch(e){console.error(e);$('loading').textContent='Unable to load this case. Reload the page in a current browser.'}
}
function table(){
 const keys=rank($('sort').value,$('filter').value);
 $('rows').innerHTML=keys.map(k=>{
  const r=results[k];return '<tr data-key="'+k+'" class="'+(key===k?'active':'')+'"><td><button>'+r.name+' / '+({C:'CW',A:'CCW',0:'Stopped'}[k[1]])+'</button></td>'+[r.cover10,r.rear10,r.both,r.slow].map((x,j)=>'<td>'+fmt(x)+(j>1?'%':'')+'</td>').join('')+'</tr>'
 }).join('');
 all('#rows tr').forEach(tr=>tr.onclick=()=>{select(tr.dataset.key);$('viewer').scrollIntoView()})
}
function tick(t){
 if(ready&&playing&&!document.hidden&&!drag){
   const step=125/Number($('rate').value);if(!last)last=t;
   let count=Math.floor((t-last)/step);
   if(count>0){last+=count*step;n=(n+count)%83;paint()}
 }else last=0;
 requestAnimationFrame(tick)
}
$('vanes').innerHTML=Object.keys(settings).map(k=>'<option value="'+k+'">'+results[k+'0'].name+'</option>').join('');
$('ramp').style.background='linear-gradient(to right,'+COLORS.join(',')+')';
for(const b of all('[data-spin]'))b.onclick=()=>select(key[0]+b.dataset.spin);
for(const b of all('[data-view]'))b.onclick=()=>{configureView(b.dataset.view);select(key)};
for(const b of all('[data-z]'))b.onclick=()=>{cfg.z=+b.dataset.z;$('height').value=cfg.z;paint()};
$('height').oninput=()=>{cfg.z=+$('height').value;paint()};
$('zoom').oninput=()=>{cfg.zoom=+$('zoom').value;paint()};
$('vanes').onchange=()=>select($('vanes').value+key[1]);
$('sort').onchange=$('filter').onchange=table;
$('metric').onchange=()=>{controls();graph()};
$('best').onclick=()=>select(best);$('control').onclick=()=>select('N'+key[1]);
$('play').onclick=()=>{playing=!playing;controls()};
$('restart').onclick=()=>{n=0;playing=true;controls();paint()};
$('time').oninput=()=>{n=+$('time').value;playing=false;controls();paint()};
$('rate').onchange=()=>{last=0};
$('reset').onclick=()=>{configureView(cfg.view);paint()};
$('graph').onpointerdown=e=>{const r=e.currentTarget.getBoundingClientRect();n=clamp(Math.round(((e.clientX-r.left)*828/r.width-68)*82/722),0,82);playing=false;controls();paint()};
for(let id of ['hardware','shell','labels'])$(id).onchange=()=>{cfg[id]=$(id).checked;paint()};
$('scene').onpointerdown=e=>{if(cfg.view==='slice')return;drag=[e.clientX,e.clientY];$('scene').setPointerCapture(e.pointerId)};
$('scene').onpointermove=e=>{if(!drag)return;cfg.az+=(e.clientX-drag[0])*.009;cfg.el=clamp(cfg.el+(e.clientY-drag[1])*.009,-1.55,1.55);drag=[e.clientX,e.clientY];paint()};
$('scene').onlostpointercapture=()=>drag=null;
$('copy').onclick=async()=>{
 const u=new URL(location.href);u.hash='';u.search=new URLSearchParams({case:key,view:cfg.view,z:cfg.z,...(!playing?{frame:n}:{})});
 try{await navigator.clipboard.writeText(u.href);$('copy').textContent='Copied';setTimeout(()=>$('copy').textContent='Copy view link',1600)}catch{prompt('Copy this URL',u.href)}
};
configureView(['all','scanner','slice'].includes(params.get('view'))?params.get('view'):'all');
table();select(key);requestAnimationFrame(tick);
})();
