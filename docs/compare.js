(()=>{
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s)),fix=v=>v.toFixed(1),mm=v=>Math.round(v)+' mm',axes={xy:[0,1,2],xz:[0,2,1],yz:[1,2,0]};
const centers=edgesMM.map(a=>a.slice(1).map((v,i)=>(v+a[i])/2));
const [nx,ny,nz]=centers.map(a=>a.length),index=p=>4*((p[0]*ny+p[1])*nz+p[2]);
const formats={
 age:[['#006f76','#46b9aa','#efe7a6','#efa45e','#ad4638','#641b38'],['0','60','120','180','240','≥300 s'],a=>a/300],
 speed:[['#20204b','#354d93','#138694','#45b372','#efd457','#ef8351'],['≤.001','.004','.016','.063','.25','≥1 m/s'],a=>1+Math.log10(Math.max(.001,a))/3],
 delta:[['#185595','#77bbd6','#f5f6ef','#efb080','#ae362c'],['≤−40','−20','0','+20','≥+40 s'],a=>.5+a/80]
};
const palette={};
for(const [key,[colors]] of Object.entries(formats)){
 const rgb=colors.map(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)));
 palette[key]=Array.from({length:501},(_,j)=>{
  const t=j/500*(rgb.length-1),i=Math.min(rgb.length-2,Math.floor(t));
  return 'rgb('+rgb[i].map((v,k)=>Math.round(v+(rgb[i+1][k]-v)*(t-i))).join(',')+')'
 });
}
let key,active,reference,point=null;
const data=c=>c.field||(c.field=new Int16Array(Uint8Array.from(atob(c.buf),v=>v.charCodeAt(0)).buffer));
function speed(u,i){return Math.hypot(u[i],u[i+1],u[i+2])*.0001}
function view(){
 const [h,v,w]=axes[$('cut').value],lo=a=>edgesMM[a][0],hi=a=>edgesMM[a].at(-1),s=Math.min(840/(hi(h)-lo(h)),660/(hi(v)-lo(v)));
 const x=a=>450+s*(a-(hi(h)+lo(h))/2),y=a=>380-s*(a-(hi(v)+lo(v))/2);
 return {h,v,w,x,y,s,L:+$('layer').value}
}
function draw(id,c,m,n){
 const ctx=$(id).getContext('2d'),u=data(c),b=data(reference),{h,v,w,x,y,s,L}=view(),height=centers[w][L],a=edgesMM[h],d=edgesMM[v];
 const p=[0,0,0];p[w]=L;
 ctx.clearRect(0,0,900,760);
 function line(pts,color,width=2,close=false){
  ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 let arrows=[];
 for(let i=0;i<a.length-1;i++)for(let j=0;j<d.length-1;j++){
  p[h]=i;p[v]=j;const t=index(p),fluid=u[t]!==-32768;
  const val=m==='speed'?speed(u,t):m==='age'?u[t+3]/10:(u[t+3]-b[t+3])/10;
  ctx.fillStyle=fluid?palette[m][Math.max(0,Math.min(500,Math.round(formats[m][2](val)*500))) ]:'#9baabb';
  ctx.fillRect(x(a[i]),y(d[j+1]),s*(a[i+1]-a[i])+.55,s*(d[j+1]-d[j])+.55);
  const dx=u[t+h],dy=-u[t+v],l=Math.hypot(dx,dy);
  if(fluid&&l>12&&$('arrows').checked&&i%2===1&&j%(v===2?3:2)===1){
   const X=x(centers[h][i]),Y=y(centers[v][j]),A=8*dx/l,B=8*dy/l;
   arrows.push([[X-A,Y-B],[X+A,Y+B],[X+.23*A-.51*B,Y+.23*B+.51*A],[X+A,Y+B],[X+.23*A+.51*B,Y+.23*B-.51*A]]);
  }
 }
 for(const q of arrows){line(q,'#fff9',4);line(q,'#132b41',2)}
 const box=(x0,y0,x1,y1,col,width)=>line([[x(x0),y(y0)],[x(x1),y(y0)],[x(x1),y(y1)],[x(x0),y(y1)]],col,width,true);
 box(a[0],d[0],a.at(-1),d.at(-1),'#1d3a55',2);
 const orange='#ff7629';
 if(w===2){
  const r=c.phase*Math.PI/180,co=Math.cos(r),si=Math.sin(r);
  outlines.forEach((poly,i)=>{
   if(i?height< -420||height>182:height< -434||height>315)return;
   line(poly.map(([a,b])=>{let X=a-262.45,Y=b-51.8;return i?[x(262.45+X*co-Y*si),y(51.8+Y*co+X*si)]:[x(a),y(b)]}),i?'#12273dab':orange,i?2:4,true)
  });
  ctx.setLineDash([7,4]);
  if(height>=250)box(-266.7,275,-97.4,430.8,orange,3);
  if(height>=-300&&height<180){box(-266.7,275,-190,355.1,orange,3);box(-237,355.1,-97.4,430.8,orange,3)}
  ctx.setLineDash([]);
 }
 if(c.ang&&((w===2&&!c.axis&&Math.abs(height+360.134)<25)||(w===0&&c.axis&&Math.abs(height+20.468)<25))){
  for(const off of [-12.29,12.29]){
   const z=(w===2?-20.468:-360.134)+off,end=z+(c.toY-c.fromY)*Math.tan(c.ang*Math.PI/180);
   const q=w===2?[[x(z),y(c.fromY)],[x(end),y(c.toY)]]:[[x(c.fromY),y(z)],[x(c.toY),y(end)]];
   line(q,'#081828',8);line(q,'#ffc857',4);
  }
 }
 ctx.font='600 21px Arial';ctx.textAlign='center';ctx.fillStyle='#395268';
 ctx.fillText(v===1?'REAR  ·  +Y':'TOP  ·  +Z',450,32);
 ctx.fillText(h===1?'FRONT   →   REAR   ·   +Y':v===1?'FRONT  ·  −Y':'LEFT   →   RIGHT   ·   +X',450,739);
 if(point){
  const X=x(centers[h][point[h]]),Y=y(centers[v][point[v]]);
  ctx.beginPath();ctx.arc(X,Y,10,0,Math.PI*2);ctx.lineWidth=6;ctx.strokeStyle='white';ctx.stroke();ctx.lineWidth=3;ctx.strokeStyle='#092333';ctx.stroke()
 }
 const [colors,labels]=formats[m];
 all('.strip')[n].style.background='linear-gradient(to right,'+colors.join(',')+')';
 all('.ticks')[n].innerHTML=labels.map(t=>'<span>'+t+'</span>').join('');
 $(n?'btag':'atag').textContent={age:'Air age · s',speed:'Speed · m/s',delta:'Blue = younger'}[m];
}
function display(){
 const m=$('metric').value,{w,L}=view();
 $('where').textContent=['X','Y','Z'][w]+' = '+mm(centers[w][L]);
 draw('base',reference,m==='delta'?'age':m,0);draw('variant',active,m,1);
 window.updatePlane();
 $('probe2').textContent='Tap either map to compare a point.';
 if(point){
   const i=index(point);let desc=c=>{const u=data(c);return u[i]===-32768?'solid':fix(u[i+3]/10)+' s · '+speed(u,i).toFixed(4)+' m/s'};
   $('probe2').textContent='XYZ ('+point.map((a,i)=>Math.round(centers[i][a])).join(', ')+') mm   |   Stationary '+desc(reference)+'   →   Selected '+desc(active);
 }
}
function probe(e){
 const r=e.currentTarget.getBoundingClientRect(),{w,h,v,x,y,L}=view(),a=(e.clientX-r.left)*900/r.width,b=(e.clientY-r.top)*760/r.height;
 const i=edgesMM[h].findIndex(V=>x(V)>a)-1,j=edgesMM[v].findIndex(V=>y(V)<b)-1;
 if(i<0||j<0)return;point=[];point[h]=i;point[v]=j;point[w]=L;display();
}
for(const id of ['base','variant']){$(id).onpointerdown=probe;$(id).onpointermove=e=>{if(e.buttons===1)probe(e)}}
function move(cut,z){
 $('cut').value=cut;const a=centers[axes[cut][2]];
 $('layer').max=a.length-1;$('layer').value=a.reduce((n,v,i)=>Math.abs(v-z)<Math.abs(a[n]-z)?i:n,0);point=null;
}
function jump(name){
 if(name==='inlet'&&active.axis===2)move('yz',-20.468);else move('xy',({inlet:-360,gap:50,scanner:280,nests:-60,core:-205})[name]);display()
}
function select(k){
 key=k;active=cases[k];
 const control=k==='eL'?'eCheckL':k==='eR'?'eNull':null;
 $('matched').hidden=!control;
 reference=cases[control&&$('sameGrid').checked?control:active.phase?'sample15':'e0'];
 $('design').value=$('hardwareCase').value=k;
 $('aname').textContent=reference.title;$('bname').textContent=active.title;
 const a=reference.r,b=active.r;
 const stat=(label,A,B,unit)=>'<div><span>'+label+'</span><b>'+fix(A)+' → '+fix(B)+' '+unit+'</b></div>';
 $('metrics').innerHTML=[['Chamber','all'],['Cover gap','cover'],['Rear gap','rear']].map(([l,z])=>stat(l,a[z].age_s,b[z].age_s,'s')).join('')+stat('Slow air',a.all.slow_pct,b.all.slow_pct,'%');
 const diff=z=>{let d=b[z].age_s-a[z].age_s;return Math.abs(d)<.05?'unchanged':fix(Math.abs(d))+' s '+(d>0?'older':'younger')};
 $('reading').innerHTML='<strong>Compared with stationary at '+active.phase+'°</strong> &nbsp; Air in the lower center is '+diff('core')+'. Outside that central volume, the average is '+diff('interior')+'. Air in the nest band is '+diff('nests')+'. '+(active.ang?'Use Inlet to see the two gold vanes in section.':active.rpm?'Compare both angular offsets before inferring a rotation benefit.':'');
 all('#rows tr').forEach(tr=>tr.classList.toggle('pick',tr.dataset.key===key));window.setHardware(active);
}
function link(){
 const u=new URL(location.href);u.search='';u.hash='';return u.href+'?view='+[key,$('cut').value,$('layer').value,$('metric').value,+$('arrows').checked,+$('sameGrid').checked,+window.hasOverlay()].join(',')+(['#hardware','#model','#ranking'].includes(location.hash)?location.hash:'');
}
function save(){history.replaceState(null,'',link())}
function change(k){select(k);if(active.ang&&((view().w===0&&Math.abs(centers[0][view().L]+20)<25)||(view().w===2&&Math.abs(centers[2][view().L]+360)<25)))jump('inlet');else display();save()}
$('design').onchange=e=>change(e.target.value);
$('hardwareCase').onchange=e=>{change(e.target.value);location.hash='hardware'};
$('cut').onchange=e=>{move(e.target.value,({xy:-200,yz:260,xz:52})[e.target.value]);display();save()};
$('layer').oninput=()=>{point=null;display();save()};
$('metric').onchange=$('arrows').onchange=()=>{display();save()};
all('[data-jump]').forEach(btn=>btn.onclick=()=>{jump(btn.dataset.jump);save()});
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(link());$('copy').textContent='Copied';setTimeout(()=>$('copy').textContent='Copy view link',1800)}catch{prompt('Copy this link',link())}};
let opts='',rows='';
for(const [k,c] of Object.entries(cases)){
 opts+='<option value="'+k+'">'+c.title+'</option>';
 rows+='<tr data-key="'+k+'"><td><button>'+c.title+'</button></td>'+['all','cover','rear','corner'].map(i=>'<td>'+fix(c.r[i].age_s)+'</td>').join('')+'<td>'+fix(c.r.all.slow_pct)+'%</td></tr>';
}
$('design').innerHTML=$('hardwareCase').innerHTML=opts;$('rows').innerHTML=rows;
all('#rows tr').forEach(tr=>tr.onclick=()=>{change(tr.dataset.key);$('compare').scrollIntoView()});
const [initial,plane,l,m,t,matched,overlay]=(new URL(location.href).searchParams.get('view')||location.hash.slice(1)).split(',');
$('sameGrid').checked=matched==='1';$('sameGrid').onchange=()=>{select(key);display();save()};
select(Object.hasOwn(cases,initial)?initial:'eCW');
if(Object.hasOwn(formats,m))$('metric').value=m;
$('arrows').checked=t!=='0';
if(Object.hasOwn(axes,plane)&&Number.isInteger(+l)&&+l>=0&&+l<centers[axes[plane][2]].length){move(plane,centers[axes[plane][2]][+l]);display()}else jump(active.ang?'inlet':'core');
window.saveOverlay=save;if(overlay==='1')$('superpose').onclick();save();
})();
