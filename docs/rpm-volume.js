const COLORS=['#557da9','#72b9ed','#2ce5ed','#68f9b0','#e9ee6e','#ffa44c','#ff6346'];
const bx=[-266.7,-326.29,-478.1],size=[907,757.09,836],hi=bx.map((b,i)=>b+size[i]);
const settings={T:['Down-left',-12,18.19,45.4],N:['None',0,0,0],L:['Left',-20,18.19,45.4],R:['Right',20,18.19,45.4],U:['Up',20,18.19,45.4],D:['Down',-20,18.19,45.4],S:['Right',20,6.29,34.6],F:['Right',20,40.89,46.1]};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ramp=Array.from({length:121},(_,i)=>{
 let p=i/20,j=Math.min(5,Math.floor(p));
 return 'rgb('+[1,3,5].map(o=>{let a=parseInt(COLORS[j].slice(o,o+2),16),b=parseInt(COLORS[j+1].slice(o,o+2),16);return Math.round(a+(b-a)*(p-j))}).join(',')+')'
});
const color=s=>ramp[Math.min(120,Math.round(Math.asinh(s/7)*120/Math.asinh(220/7)))];
function angle(key,n){let t=n/8;return Number(key.slice(2)||1)*(key[1]==='A'?6:key[1]==='C'?-6:0)*(t<.5?t*t:t-.25)}
function vanes(key){
 let [name,ang,start,len]=settings[key[0]],vertical=name==='Up'||name==='Down';
 if(!ang)return [];
 return [-12.29,12.29].map(q=>[[0,-24.58],[0,24.58],[len,24.58],[len,-24.58]].map(([d,h])=>{
    let u=q+d*Math.tan(ang*Math.PI/180);if(key[0]==='T')return [-20.468+(h+u)*Math.SQRT1_2,-326.29+start+d,-360.134+(u-h)*Math.SQRT1_2];
    return [-20.468+(vertical?h:u),-326.29+start+d,-360.134+(vertical?u:h)]
 }))
}
function decodeField(a){
 const N=30*25*28+12*12*56,S=N*3;
 const frames=a.length/S,step=frames===22?4:frames===42?2:1;
 if(![22,42,83].includes(frames))throw Error('Missing velocity frames');
 const tbl=Array.from({length:256},(_,i)=>4*Math.sinh((i-128)/17));
 const U=new Float32Array(a.length);
 for(let j=0;j<a.length;j++){if(j>=S)a[j]+=a[j-S];U[j]=tbl[a[j]+128]}
 return function(x,y,z,n,res){
    if(x<bx[0]||x>=hi[0]||y<bx[1]||y>=hi[1]||z<bx[2]||z>=hi[2])return false;
    let X=(x+266.7)*60/907,Y=(y+326.29)*50/757.09,Z=(z+478.1)*56/836;
    const loc=X<11.5&&Y>=38.5,nx=loc?12:30,ny=loc?12:25,nz=loc?56:28,t=loc?1:.5;
    X=clamp(X*t-.5,0,nx-1.00001);Y=clamp(Y*t-.5-(loc?38:0),0,ny-1.00001);Z=clamp(Z*t-.5,0,nz-1.00001);
    const i=X|0,j=Y|0,k=Z|0;
    X-=i;Y-=j;Z-=k;
    const start=(loc?21000:0)+i+nx*(j+ny*k),l=Math.min(frames-2,Math.floor(n/step)),r=(n-l*step)/Math.min(step,82-l*step);
    let den=0,u=0,v=0,w=0;
    for(let f=0;f<2;f++){
     let b=start+(l+f)*S,wt=f?r:1-r;
     if(!wt)continue;
     for(let z=0;z<2;z++)for(let y=0;y<2;y++){
       let q=b+nx*(y+ny*z),g=wt*(y?Y:1-Y)*(z?Z:1-Z);
       for(let x=0;x<2;x++){
         let id=q+x;if(a[id]===-128)continue;
         let weight=g*(x?X:1-X);den+=weight;
         u+=weight*U[id];v+=weight*U[id+N];w+=weight*U[id+2*N];
       }
     }
    }
    if(den<.51)return false;
    res[0]=u/den;res[1]=v/den;res[2]=w/den;return true;
 }
}
function tracks(sample,near){
 let seed=42946;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
 const M=near?800:1700,data=new Float32Array(M*5*83);
 const p=[0,0,0],v=[0,0,0],w=[0,0,0];
 function start(i){
    if(near){p[0]=-266+178*rnd();p[1]=268+161*rnd();p[2]=-420+735*rnd()}
    else if(i<150){const a=6.283*rnd(),r=21*Math.sqrt(rnd());p[0]=-20.468+r*Math.cos(a);p[1]=-323;p[2]=-360.134+r*Math.sin(a)}
    else if(i<255){p[0]=-266+170*rnd();p[1]=270+159*rnd();p[2]=-420+735*rnd()}
    else for(let j=0;j<3;j++)p[j]=bx[j]+size[j]*rnd();
 }
 for(let i=0;i<M;i++){
   let life=0,tag=0;
   for(let n=0;n<83;n++){
    if(life<=0){
      for(let m=0;m<80;m++){start(i);if(sample(...p,n,v))break}
      tag++;life=(n?14:1)+Math.floor(rnd()*33);
    }
    if(!sample(...p,n,v)){life=0;continue}
    const j=5*(n*M+i),s=Math.hypot(...v);
    data[j]=p[0];data[j+1]=p[1];data[j+2]=p[2];data[j+3]=s;data[j+4]=tag;
    life--;let t=n;
    while(t<n+1&&life>0){
       let step=Math.min((n+1-t)/8,6/Math.max(1,Math.hypot(...v)));
       if(!sample(p[0]+v[0]*step*.5,p[1]+v[1]*step*.5,p[2]+v[2]*step*.5,Math.min(82,t+step*4),w)){life=0;break}
       for(let j=0;j<3;j++)p[j]+=step*w[j];t+=8*step;
       if(!sample(...p,Math.min(82,t),v)){life=0;break}
       if(near&&(p[0]>-82||p[1]<258||p[2]>320||p[2]<-430)){life=0;break}
    }
   }
 }
 return {M,data}
}
function sceneRenderer(make){
 const cad=CAD(make),tex=make(120,100),ct=tex.getContext('2d'),im=ct.createImageData(120,100);
 function line(g,q,stroke,width,fill){
   g.beginPath();for(const a of q)g.lineTo(a[0],a[1]);if(fill){g.closePath();g.fillStyle=fill;g.fill()}
   g.strokeStyle=stroke;g.lineWidth=width;g.stroke();
 }
 function label(g,x,y,t,c='#fff'){
   g.font='bold 21px Arial';g.textAlign='left';let w=g.measureText(t).width+22;
   x=clamp(x,6,1113-w);y=clamp(y,38,1035);
   g.fillStyle='#071a2fe8';g.fillRect(x,y-26,w,35);g.fillStyle=c;g.fillText(t,x+11,y)
 }
 function box(g,P,L,H,color,w){
   for(let a=0;a<3;a++)for(let j=0;j<4;j++){
     let p=L.slice(),q=L.slice();q[a]=H[a];
     for(let k=0;k<2;k++){let b=(a+k+1)%3;if(j&(1<<k))q[b]=p[b]=H[b]}
     line(g,[P(p),P(q)],color,w)
   }
 }
 function slice(g,cfg,key,n,deg,sample){
   const z=cfg.z,x=a=>560+(a-186.8)*1.16,y=a=>520-(a-52.255)*1.16;
   const u=[0,0,0],buf=im.data;
   for(let j=0;j<100;j++)for(let i=0;i<120;i++){
     const a=bx[0]+907*(i+.5)/120,b=hi[1]-757.09*(j+.5)/100,k=4*(120*j+i);
     const good=sample(a,b,z,n,u),c=good?color(Math.hypot(...u)):'rgb(29,45,61)';
     const rgb=c.slice(4,-1).split(',');buf[k]=+rgb[0];buf[k+1]=+rgb[1];buf[k+2]=+rgb[2];buf[k+3]=255;
   }
   ct.putImageData(im,0,0);g.drawImage(tex,x(bx[0]),y(hi[1]),907*1.16,757.09*1.16);
   if(z<182&&z>-421){
     let c=Math.cos(deg*Math.PI/180),s=Math.sin(deg*Math.PI/180);
     hulls.forEach((h,i)=>line(g,h.map(([a,b])=>[x(262.45+c*(a-262.45)-s*(b-51.8)),y(51.8+s*(a-262.45)+c*(b-51.8))]),i===6?'#fff275':'#162e48a6',i===6?4:2,'#04192d10'))
   }
   g.beginPath();
   for(let i=0;i<30;i++)for(let j=0;j<25;j++){
      let a=bx[0]+(i+.5)*907/30,b=bx[1]+(j+.5)*757.09/25;if(!sample(a,b,z,n,u))continue;
      let d=Math.hypot(u[0],u[1]);if(d<1)continue;
      let A=9*u[0]/d,B=-9*u[1]/d,X=x(a),Y=y(b);
      g.moveTo(X-A,Y-B);g.lineTo(X+A,Y+B);g.lineTo(X+.3*A-.4*B,Y+.3*B+.4*A);g.moveTo(X+A,Y+B);g.lineTo(X+.3*A+.4*B,Y+.3*B-.4*A)
   }
   g.lineWidth=4;g.strokeStyle='#0b294ba0';g.stroke();g.lineWidth=1.8;g.strokeStyle='#fff';g.stroke();
   if(z>=-300&&z<180){
     g.lineWidth=3;g.strokeStyle='#ffb566';g.strokeRect(x(-266.7),y(355.1),76.7*1.16,80.1*1.16);
     g.strokeStyle='#fff';g.strokeRect(x(-237),y(430.8),139.6*1.16,75.7*1.16);
   }
   if(z<315&&z>-434)label(g,x(-201),y(229),'Scanner','#ffc785');
   label(g,492,45,'REAR');label(g,485,1012,'FRONT');
 }
 return function(canvas,cfg,key,n,track,sample){
   const g=canvas.getContext('2d'),deg=angle(key,n),near=cfg.view==='scanner';
   g.clearRect(0,0,1120,1050);
   if(cfg.view==='slice')return slice(g,cfg,key,n,deg,sample);
   const P=cad(g,cfg,deg);
   if(!near){
     box(g,P,bx,hi,'#8dc4da69',1.5);
     for(let h of vanes(key))line(g,h.map(P),'#ffdd7c',2,'#f8ae34a0');
     if(cfg.hardware){
       let r=deg*Math.PI/180,a=262.45+355*Math.cos(r),b=51.8+355*Math.sin(r);
       line(g,[P([a,b,-410]),P([a,b,170])],'#ffe4a2a8',3);
     }
     for(let z of [-360.134,239.866]){
       let q=[];for(let i=0;i<=48;i++)q.push(P([-20.468+25*Math.cos(i*Math.PI/24),-326.29,z+25*Math.sin(i*Math.PI/24)]));
       line(g,q,z<0?'#86f7df':'#ffbe6d',3.8)
     }
   }else{
     box(g,P,[-266.7,275,-300],[-190,355.1,180],'#ffb869b0',2);
     box(g,P,[-237,355.1,-300],[-97.4,430.8,180],'#9fcdf1b0',2)
   }
   const {M,data:a}=track;
   g.lineCap='round';g.lineJoin='round';
   for(let i=0;i<M;i++){
     let ix=(n*M+i)*5,tag=a[ix+4];if(!tag)continue;
     let speed=a[ix+3],q=P([a[ix],a[ix+1],a[ix+2]]);
     if(q[0]<-10||q[0]>1130||q[1]<-10||q[1]>1060)continue;
     let fade=clamp(.77+q[2]/1750,.36,1);
     const hue=color(speed);
     g.globalAlpha=fade;g.fillStyle=hue;
     const radius=(near?2.3:1.95)*clamp(cfg.zoom,.85,1.6);
     g.beginPath();g.arc(q[0],q[1],radius,0,Math.PI*2);g.fill();
     let size=0;g.beginPath();g.moveTo(q[0],q[1]);
     for(let h=1;h<=Math.min(6,n);h++){
       let k=ix-h*M*5;if(a[k+4]!==tag)break;
       const b=P([a[k],a[k+1],a[k+2]]);
       size+=Math.hypot(q[0]-b[0],q[1]-b[1]);
       g.lineTo(b[0],b[1]);q=b;
       if(size>60)break
     }
     if(size>1){g.globalAlpha=.74*fade;g.strokeStyle=hue;g.lineWidth=near?2.2:1.85;g.stroke()}
   }
   g.globalAlpha=1;
   if(cfg.labels){
    if(near){label(g,...P([-266,313,197]).slice(0,2),'Cover gap','#ffbc72');label(g,...P([-124,407,-325]).slice(0,2),'Rear gap','#9fcdf1')}
    else{
      for(const [point,t,c] of [[[-20,-326,-360],'IN','#86f7df'],[[-20,-326,240],'OUT','#ffbe6d'],[[-156,262,277],'Scanner','#ffbe6d'],[[264,60,229],'Carousel','#f1f8ff']]){
       let [x,y]=P(point);label(g,x+16,y+5,t,c)
      }
    }
   }
 }
}
