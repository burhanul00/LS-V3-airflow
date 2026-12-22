(()=>{
const $=id=>document.getElementById(id),draw=renderScene((w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e});
const fields={},jobs={},states=['still','cw','ccw'],names={still:'Stopped',cw:'Clockwise',ccw:'Counterclockwise'};
const qs=new URL(location.href).searchParams;
let dir=states.includes(qs.get('spin'))?qs.get('spin'):'cw',tilt=qs.get('view')==='3d',delta=qs.get('map')==='diff',z=qs.has('z')&&/^[0-6]$/.test(qs.get('z'))?+qs.get('z'):3,playing=!qs.has('frame')&&!matchMedia('(prefers-reduced-motion: reduce)').matches,n=Math.max(0,Math.min(82,Math.round(Number(qs.get('frame'))||0))),turn=.27,ready=false,job=0,start=0;
$('z').value=z;$('time').value=n;
function load(k){
 if(fields[k])return Promise.resolve();
 if(!jobs[k])jobs[k]=new Promise((resolve,reject)=>{
   const sc=document.createElement('script');sc.src=k+'.js';sc.onerror=reject;
   sc.onload=async()=>{try{if(!unpacking[k])throw Error('Missing velocity data');fields[k]=await unpacking[k];resolve()}catch(e){reject(e)}};
   document.head.append(sc)
 });
 return jobs[k]
}
const unpacking={};
window.receive=(k,s)=>{
 unpacking[k]=(async()=>{
   const data=Uint8Array.from(atob(s),c=>c.charCodeAt(0)),stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
   const q=new Int16Array(await new Response(stream).arrayBuffer());if(q.length!==83*9000)throw Error('Incomplete field');
   for(let j=9000;j<q.length;j++)q[j]+=q[j-9000];return q;
 })()
};
function paintGraph(){
 let a=$('graph').getContext('2d'),r=+$('region').value;
 const all=states.flatMap(k=>histories[k].map(x=>x[r]*1000)),low=Math.max(0,Math.floor(Math.min(...all)-1)),hi=Math.ceil(Math.max(...all)+1);
 const x=i=>77+i*703/82,y=v=>201-178*(v-low)/(hi-low);
 a.clearRect(0,0,810,252);a.font='23px "Segoe UI", Arial';a.textAlign='right';a.fillStyle='#405b70';
 for(let val of [low,(low+hi)/2,hi]){
    a.fillText(val,67,y(val)+7);a.beginPath();a.moveTo(77,y(val));a.lineTo(780,y(val));a.strokeStyle='#ccdae2';a.lineWidth=1.7;a.stroke();
 }
 a.textAlign='center';for(let j of [0,16,32,48,64,80])a.fillText(j/8+' s',x(j),241);
 a.beginPath();a.moveTo(x(n),10);a.lineTo(x(n),206);a.lineWidth=2;a.strokeStyle='#344c62';a.stroke();
 states.forEach((k,i)=>{
   const c=['#60758e','#00736f','#b34d19'][i];
   a.strokeStyle=c;a.lineWidth=k===dir?5:3.5;a.setLineDash(i===0?[8,5]:[]);a.beginPath();
   histories[k].forEach((v,j)=>a.lineTo(x(j),y(v[r]*1000)));a.stroke();a.setLineDash([]);
   let v=histories[k][n][r]*1000;
   a.fillStyle=c;a.beginPath();a.arc(x(n),y(v),k===dir?9:6,0,Math.PI*2);a.fill();
   $(['st','cw','cc'][i]).textContent=v.toFixed(1);
 })
}
function paint(){
 $('clock').textContent=(n/8).toFixed(2)+' s';$('time').value=n;
 const deg=histories[dir][n][1];
 $('pose').textContent=(dir==='still'?'0':Math.min(n/4,1).toFixed(2))+' rpm   ·   '+Math.abs(deg).toFixed(1)+'°';
 paintGraph();if(ready)draw($('scene'),fields[dir+z],fields['still'+z],n,heights[z],deg,delta,$('dots').checked,tilt,turn);
}
function update(){
 $('play').textContent=playing?'Pause':'Play';start=0;
 for(let [key,val] of [['spin',dir],['map',delta?'diff':'speed'],['view',tilt?'tilt':'top']]){
  for(let b of document.querySelectorAll('[data-'+key+']'))b.setAttribute('aria-pressed',String(b.dataset[key]===val))
 }
 $('caseLabel').textContent=names[dir];$('scene').classList.toggle('tilt',tilt);
 $('hint').textContent=tilt?'Drag the cutaway to rotate your view. The highlighted caddy marks carousel motion.':'The highlighted caddy marks rotation at nest heights. Dashed boxes locate the two scanner gaps at applicable heights.';
 $('sliceName').textContent='z = '+Math.round(heights[z])+' mm';
 $('unit').textContent=delta?'Speed change · mm/s':'Air speed · mm/s';
 $('scale').style.background='linear-gradient(90deg,'+(delta?diffColors:colors).join(',')+')';
 $('ticks').innerHTML=(delta?['≤−40','−20','0','+20','≥+40']:['0','5','12','22','40','69','≥120']).map(x=>'<span>'+x+'</span>').join('');
 paint()
}
async function select(){
 let token=++job;ready=false;$('loading').hidden=false;$('loading').textContent='Loading saved velocity fields…';$('scene').style.visibility='hidden';update();
 try{
   await Promise.all([load('still'+z),load(dir+z)]);
   if(token!==job)return;ready=true;start=0;paint();$('loading').hidden=true;$('scene').style.visibility='visible';
 }catch(e){if(job===token){$('loading').innerHTML='Playback data unavailable. <a style="color:white" href="rotation.mp4">Watch the video</a>';console.error(e)}}
}
for(let b of document.querySelectorAll('[data-spin]'))b.onclick=()=>{dir=b.dataset.spin;select()};
for(let b of document.querySelectorAll('[data-map]'))b.onclick=()=>{delta=b.dataset.map==='diff';update()};
for(let b of document.querySelectorAll('[data-view]'))b.onclick=()=>{tilt=b.dataset.view==='tilt';update()};
$('z').onchange=()=>{z=+$('z').value;select()};
$('region').onchange=paintGraph;$('dots').onchange=paint;
$('time').oninput=()=>{n=+$('time').value;playing=false;update()};
$('rewind').onclick=()=>{n=0;playing=true;update()};
$('play').onclick=()=>{playing=!playing;update()};
$('rate').onchange=()=>{start=0};
$('graph').onpointerdown=e=>{let r=e.currentTarget.getBoundingClientRect();n=Math.min(82,Math.max(0,Math.round(((e.clientX-r.left)*810/r.width-77)*82/703)));playing=false;update()};
let last=null;
$('scene').onpointerdown=e=>{if(!tilt)return;last=e.clientX;$('scene').setPointerCapture(e.pointerId)};
$('scene').onpointermove=e=>{if(!tilt||last===null)return;turn+=(e.clientX-last)*.008;last=e.clientX;paint()};
$('scene').onlostpointercapture=()=>last=null;
$('copy').onclick=async()=>{
 const u=new URL(location.href);u.search=new URLSearchParams({spin:dir,view:tilt?'3d':'top',z,map:delta?'diff':'speed',...(!playing?{frame:n}:{})});u.hash='';
 try{await navigator.clipboard.writeText(u.href);$('copy').textContent='Copied';setTimeout(()=>$('copy').textContent='Copy view link',1600)}catch{prompt('View link',u.href)}
};
function tick(t){
 if(playing&&ready&&!document.hidden){
   const step=125/Number($('rate').value);
   if(!start)start=t;
   if(t-start>=step){const count=Math.max(1,Math.floor((t-start)/step));start+=step*count;n=(n+count)%83;paint()}
 }else start=0;
 requestAnimationFrame(tick)
}
$('summary').innerHTML=['Cover gap','Rear gap','Nest band','Lower center'].map((label,l)=>'<tr><td>'+label+'</td>'+states.map(k=>'<td>'+(histories[k].slice(42).reduce((s,x)=>s+x[6+l],0)*1000/41).toFixed(1)+'</td>').join('')+'</tr>').join('');
select();requestAnimationFrame(tick);
})();
