const heights=[7,18,24,31,34,39,49].map(k=>(k+.5)*836/56-478.1);
const colors=['#101d39','#154681','#007e9c','#23b49b','#add85b','#ffd066','#f4783a'],diffColors=['#346dd5','#33b8dc','#122c41','#ec9341','#ee5141'];
const W=907,H=757.09,X0=-266.7,Y1=430.8,cx=262.45-X0,cy=Y1-51.8;
function vel(Q,i){return Math.hypot(Q[i],Q[i+1],Q[i+2])*.0001}
function ramp(stops){
 const rgb=stops.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));
 return Array.from({length:501},(_,j)=>{
 let a=j/500*(rgb.length-1),i=Math.min(rgb.length-2,Math.floor(a));return rgb[i].map((v,k)=>Math.round(v+(rgb[i+1][k]-v)*(a-i)))})
}
const mag=ramp(colors),change=ramp(diffColors);
function renderScene(make){
 let drawCad=makeCad(make);
 const flow=make(907,757),g=flow.getContext('2d'),tex=make(60,50),t=tex.getContext('2d'),im=t.createImageData(60,50);
 let seed=919,prev=-1,prevQ=null,trail=[];
 function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
 function cell(x,y){return 3*(Math.min(59,Math.floor(x/W*60))+60*Math.min(49,Math.floor((1-y/H)*50)))}
 function respawn(){return {x:rnd()*W,y:rnd()*H,life:.25+rnd()*1.7,pts:[]}}
 function step(Q,n){
  const base=n*9000;
  for(let i=0;i<trail.length;i++){
    let p=trail[i],j=base+cell(p.x,p.y);
    if(p.life<=0||Q[j]<-32766){trail[i]=respawn();continue}
    p.pts.push([p.x,p.y]);if(p.pts.length>5)p.pts.shift();
    p.life-=.125;
    let m=Math.max(1,Math.ceil(Math.hypot(Q[j],Q[j+1])*.0125/5));
    for(let a=0;a<m;a++){
      let k=base+cell(p.x,p.y);
      if(Q[k]<-32766){p.life=-1;break}
      p.x+=.0125*Q[k]/m;p.y-=.0125*Q[k+1]/m;
      if(p.x<0||p.y<0||p.x>=W||p.y>=H){p.life=-1;break}
    }
  }
 }
 function overlay(Q,B,n,z,theta,delta,dots){
   g.clearRect(0,0,W,H);
   let start=9000*n;
   for(let i=0;i<3000;i++){
     let k=start+i*3,s=vel(Q,k),q=4*((49-Math.floor(i/60))*60+i%60),solid=Q[k]<-32766;
     let rgb=solid||delta&&B[k]<-32766?[50,69,87]:delta?change[Math.round(Math.max(0,Math.min(500,250+(s-vel(B,k))*6250)))]:mag[Math.min(500,Math.round(500*Math.asinh(s/.009)/Math.asinh(.12/.009)))];
     im.data[q]=rgb[0];im.data[q+1]=rgb[1];im.data[q+2]=rgb[2];im.data[q+3]=solid?66:192
   }
   t.putImageData(im,0,0);g.drawImage(tex,0,0,W,H);
   if(z<182){
     g.save();g.translate(cx,cy);g.rotate(-theta);
     hulls.forEach((h,i)=>{
      g.beginPath();for(let [x,y] of h)g.lineTo(x-262.45,51.8-y);g.closePath();
      g.lineWidth=i===6?3:1.6;g.strokeStyle=i===6?'#fff4a1':'#dff7ffad';g.stroke();
     });
     g.lineWidth=2;g.strokeStyle='#ffffffa0';g.beginPath();g.arc(0,0,199,0,Math.PI*2);g.stroke();g.restore();
   }
   if(prevQ!==Q||n<prev||n-prev>2){
     seed=919;trail=Array.from({length:1050},respawn);prev=Math.max(-1,n-9);prevQ=Q;
     if(!n)for(let k=0;k<4;k++)step(Q,0)
   }
   for(let k=prev+1;k<=n;k++)step(Q,k);prev=n;
   if(dots){
    g.lineCap='round';g.beginPath();
    for(let p of trail){
      if(p.life<=0||!p.pts.length||Q[start+cell(p.x,p.y)]<-32766)continue;
      g.moveTo(...p.pts[0]);for(let a=2;a<p.pts.length;a+=2)g.lineTo(...p.pts[a]);g.lineTo(p.x,p.y)
    }
    g.strokeStyle='rgba(8,28,46,.52)';g.lineWidth=3.3;g.stroke();g.strokeStyle='rgba(237,255,255,.79)';g.lineWidth=1.3;g.stroke();
    g.fillStyle='#fff';g.beginPath();
    for(let p of trail)if(p.life>0&&p.pts.length&&Q[start+cell(p.x,p.y)]>=-32766){g.moveTo(p.x+1.75,p.y);g.arc(p.x,p.y,1.75,0,Math.PI*2)}g.fill();
   }
   if(z>=-300&&z<180){
    g.lineWidth=2.6;g.setLineDash([6,4]);g.strokeStyle='#ffe4b3';
    g.strokeRect(-237-X0,1,139.6,74.7);g.strokeRect(1,75.7,75.7,80.1);g.setLineDash([]);
   }
   g.font='bold 18px Arial';g.fillStyle='white';g.shadowColor='#031c30';g.shadowBlur=5;
   g.fillText('Scanner',83,171);
   if(z<182){
     g.textAlign='center';g.fillText('Carousel',cx,cy+5);g.textAlign='left'
   }
   if(z< -340||z>220)g.fillText(z<0?'Inlet':'Return',213,H-18);
   g.shadowBlur=0;
 }
 return (canvas,Q,B,n,z,deg,delta,dots,tilt,turn=.27)=>{
   let out=canvas.getContext('2d'),theta=deg*Math.PI/180;
   overlay(Q,B,n,z,theta,delta,dots);
   out.clearRect(0,0,1120,1050);drawCad(out,flow,z,theta,tilt,turn);
   out.font='bold 23px Arial';out.fillStyle='#bde0ed';out.textAlign='center';
   if(!tilt){out.fillText('REAR',560,54);out.fillText('FRONT',560,1022)}
 }
}
