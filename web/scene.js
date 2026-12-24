'use strict';
/* La sphère, ses rubans et ses agents (repris d'Azur). */
let ctl=null; /* vrai pendant qu'Azur travaille */
const $=i=>document.getElementById(i), app=$('app'), stage=$('stage'), cv=$('cv'), g=cv.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Scène : le cœur et ses agents ---------- */
let floating=false,mini=false;
let W=0,H=0,mode='idle',agents=[],pulses=[],heat=0,rot=0,clock=0,last=0;
const cur={r:.3,spin:.25,turb:.1,glow:.5,amp:0};
const MODES={ /* amp : ouverture du ruban (serré quand il écoute, large quand il parle) */
  idle:{r:.2,spin:.2,turb:.06,glow:.7,amp:.72}, listen:{r:.21,spin:.35,turb:.25,glow:1,amp:.1},
  plan:{r:.17,spin:1.9,turb:.3,glow:1,amp:.85}, work:{r:.13,spin:.7,turb:.15,glow:.9,amp:.3},
  merge:{r:.14,spin:1.3,turb:.2,glow:1,amp:.45}, speak:{r:.205,spin:.4,turb:.3,glow:1,amp:.98}};
const ball=n=>Array.from({length:n},(_,i)=>{const y=1-2*(i+.5)/n,s=Math.sqrt(1-y*y),a=i*2.399963;return[Math.cos(a)*s,y,Math.sin(a)*s,Math.random()*6.28]});
const MINI=ball(70), DUST=Array.from({length:70},()=>[Math.random(),Math.random(),Math.random()]);
const glow=document.createElement('canvas');glow.width=glow.height=128;
{const c=glow.getContext('2d'),r=c.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(190,235,255,1)');r.addColorStop(.2,'rgba(60,175,255,.55)');r.addColorStop(1,'rgba(10,80,200,0)');c.fillStyle=r;c.fillRect(0,0,128,128)}
const halo=(x,y,r,a)=>{g.globalAlpha=Math.min(1,a);g.drawImage(glow,x-r,y-r,r*2,r*2)};

function orb(pts,cx,cy,R,ry,turb,step,color,size){
  const c=Math.cos(ry),s=Math.sin(ry),ct=Math.cos(.42),st=Math.sin(.42),P=[];
  for(const[x,y,z,k]of pts){
    const q=1+turb*.28*Math.sin(k*3+clock*2.4), X=x*c+z*s, Z=z*c-x*s, Y=y*ct-Z*st, D=y*st+Z*ct, f=(1+D*.22)*q;
    P.push([cx+X*R*f,cy+Y*R*f,D]);
  }
  g.strokeStyle=color;g.lineWidth=.7;
  for(const front of[0,1]){
    g.globalAlpha=front?.34:.09;g.beginPath();
    for(const d of step)for(let i=0;i+d<P.length;i++){const a=P[i],b=P[i+d];if((a[2]>0)==!!front){g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1])}}
    g.stroke();
  }
  g.fillStyle=color;
  for(const p of P){g.globalAlpha=.2+.4*(p[2]+1);const r=size*(.6+.4*(p[2]+1));g.fillRect(p[0]-r/2,p[1]-r/2,r,r)}
}
const TONE=Array.from({length:34},(_,i)=>{const u=i/33;return`hsl(${198+u*12} 100% ${90-u*38}%)`});
const SPARK=Array.from({length:110},()=>[Math.random()*6.28,1.25+Math.random()**1.6*1.7,.04+Math.random()*.16,Math.random()]);
let flow=0;
function ribbon(cx,cy,R,amp){
  const n=W<600?20:34,seg=W<600?80:120,t=flow,base=1.5;
  for(let k=0;k<n;k++){const u=k/(n-1);g.strokeStyle=TONE[u*33|0];g.globalAlpha=(mini?.75:.42)*(1-u)**1.6+(mini?.2:.17);g.lineWidth=k?1:1.7;g.beginPath();
    for(let i=0;i<=seg;i++){const a=i/seg*6.28319,n1=.55*Math.sin(2*a+t*.9)+.3*Math.sin(3*a-t*1.2+1.3)+.15*Math.sin(5*a+t*.7),n2=.6*Math.sin(2*a-t*.6+2)+.4*Math.sin(3*a+t*.8);
      const r=R*(base+amp*(.2*n1+u*(.46+.42*n2)+.014*u*Math.sin(20*a+t*5+u*9))),x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;i?g.lineTo(x,y):g.moveTo(x,y)}
    g.stroke();if(!k){g.globalAlpha=.16;g.lineWidth=9;g.stroke();g.globalAlpha=.3;g.lineWidth=4;g.stroke()}}
}
/* Petites sphères en orbite : elles passent derrière puis devant le cœur */
const ORBITS=[[1.98,.66,-.38,.62,0],[1.8,.86,.78,-.47,2.1],[1.9,.5,1.75,.38,4.2]];
function orbits(cx,cy,R,front){
  ORBITS.forEach(([a,b,tilt0,v,ph],i)=>{const tilt=tilt0+Math.sin(clock*.25+i)*.09,ct=Math.cos(tilt),st=Math.sin(tilt),at=q=>{const x=Math.cos(q)*a*R,y=Math.sin(q)*b*R;return[cx+x*ct-y*st,cy+x*st+y*ct]};
    g.globalAlpha=front?(mini?.85:.55):(mini?.35:.2);g.strokeStyle=mini?'#2fa8f5':'#5cc4ff';g.lineWidth=front?1.3:1;g.beginPath();g.ellipse(cx,cy,a*R,b*R,tilt,front?0:Math.PI,front?Math.PI:6.28319);g.stroke();
    const q=flow*v*1.5+ph,z=Math.sin(q);if(z>=0!==front)return;const w=R*(.15+.045*z);
    for(let k=1;k<9;k++){const[x,y]=at(q-k*.055*Math.sign(v));halo(x,y,w*(1.5-k*.13),(.42-k*.045)*(front?1:.6))}
    const[x,y]=at(q);halo(x,y,w*3,front?.8:.4);
    const f=g.createRadialGradient(x-w*.3,y-w*.35,0,x,y,w);f.addColorStop(0,'#e9f8ff');f.addColorStop(.45,'#3db4ff');f.addColorStop(1,'#0b559c');const op=g.globalCompositeOperation;g.globalCompositeOperation='source-over';g.globalAlpha=front?1:.7;g.fillStyle=f;g.beginPath();g.arc(x,y,w,0,6.283);g.fill();g.globalCompositeOperation=op;
    if(!mini)orb(MINI,x,y,w*1.08,rot*1.6+i,.03,[8,13],'#bfe9ff',1.1)});
}
/* Le cœur d'Azur : des courants de lumière qui glissent sur une sphère, comme un océan vu de l'espace */
const LONG=16,hasard=()=>{const y=2*Math.random()-1,a=Math.random()*6.283,s=Math.sqrt(1-y*y);return[Math.cos(a)*s,y,Math.sin(a)*s]};
const neuf=(c,i)=>{c.p=hasard();c.r=i%10<6?1:i%10<9?.68:.38;c.v=.6+Math.random()*.9;c.vie=0;c.fin=3+Math.random()*6;c.q=[];return c};
const COURANTS=Array.from({length:innerWidth<600?250:430},(_,i)=>neuf({},i));
let ondes=[],eruptions=[],naissance=0,pasQ=0,modeVu='idle';
/* Une onde traverse la sphère à chaque changement d'état et au rythme de la voix */
function secousse(f){ondes.push({ax:hasard(),t:0,f});if(ondes.length>4)ondes.shift()}
function coeur(cx,cy,R,dt){
  naissance=Math.min(1,naissance+(calm?1:dt/2.4));const nee=1-Math.pow(1-naissance,3);
  if(mode!==modeVu){modeVu=mode;secousse(mode==='idle'?.5:1)}
  if((mode==='speak'||mode==='listen')&&Math.random()<dt*(mode==='speak'?1.7:.5+heat*4))secousse(.35+heat*.4);
  for(const o of ondes)o.t+=dt;ondes=ondes.filter(o=>o.t<1.7);
  const t=clock*.35,vit=(.56+cur.spin*.5+heat*.9)*dt,garde=(pasQ+=dt)>.034;if(garde)pasQ=0;
  const c=Math.cos(rot*.55),s=Math.sin(rot*.55),ct=Math.cos(.38),st=Math.sin(.38),L=[[],[],[],[],[],[]],tetes=[];
  const proj=(p,r)=>{let k=r*(1+cur.turb*.13*Math.sin(p[0]*4+p[1]*5+clock*2.6));for(const o of ondes){const d=1-(p[0]*o.ax[0]+p[1]*o.ax[1]+p[2]*o.ax[2]),e=d-o.t*1.75;k+=Math.exp(-e*e*22)*.3*o.f*(1-o.t/1.7)}
    k*=1+(1-nee)*2.4;const X=p[0]*c+p[2]*s,Z=p[2]*c-p[0]*s,Y=p[1]*ct-Z*st,D=p[1]*st+Z*ct,f=k*(1+D*k*.16);return[cx+X*R*f,cy+Y*R*f,D]};
  const nb=mini?COURANTS.length*.6|0:COURANTS.length;
  for(let i=0;i<nb;i++){const q=COURANTS[i],p=q.p;q.vie+=dt;if(q.vie>q.fin)neuf(q,i);
    const A=2.1*p[0]+1.3*p[2]+t,B=2.7*p[1]-1.7*p[0]-.8*t,C=2.3*p[2]+1.9*p[1]+.6*t,gx=2.1*Math.cos(A)-1.7*Math.cos(B),gy=2.7*Math.cos(B)-1.9*Math.sin(C),gz=1.3*Math.cos(A)-2.3*Math.sin(C),w=vit*q.v*.42;
    if(!calm||!q.q.length)for(let n=calm?LONG:1;n--;){const v=calm?.03:w,a=p[0]+(p[1]*gz-p[2]*gy)*v,b=p[1]+(p[2]*gx-p[0]*gz)*v+0,d=p[2]+(p[0]*gy-p[1]*gx)*v,m=1/Math.hypot(a,b,d);p[0]=a*m;p[1]=b*m;p[2]=d*m;if(garde||calm){q.q.push([p[0],p[1],p[2]]);if(q.q.length>LONG)q.q.shift()}}
    const vie=Math.min(1,q.vie*1.5,(q.fin-q.vie)*1.5),n=q.q.length;if(vie<=.05||n<2)continue;
    let a=proj(q.q[0],q.r);for(let j=1;j<=n;j++){const b=proj(j<n?q.q[j]:p,q.r),z=Math.min(2,(j/n*vie*3)|0)+(b[2]>0?3:0);L[z].push(a[0],a[1],b[0],b[1]);a=b}
    if(a[2]>-.2)tetes.push(a[0],a[1],(a[2]+.4)*vie*(q.r===1?1:.7))}
  const T=['#1467b8','#2391e6','#48b8ff','#1f86dc','#55c4ff','#d5f2ff'],O=[.16,.24,.34,.38,.62,.95],ep=mini?1.1:Math.max(1,R*.0095);g.lineCap='round';
  L.forEach((l,z)=>{g.strokeStyle=T[z];g.globalAlpha=O[z]*Math.min(1,nee*1.4);g.lineWidth=ep*(z%3===2?1.25:.85);g.beginPath();for(let i=0;i<l.length;i+=4){g.moveTo(l[i],l[i+1]);g.lineTo(l[i+2],l[i+3])}g.stroke()});
  g.fillStyle='#f0fbff';for(let i=0;i<tetes.length;i+=3){g.globalAlpha=Math.min(1,tetes[i+2]*.8);const r=ep*(1.1+tetes[i+2]*.9);g.fillRect(tetes[i]-r/2,tetes[i+1]-r/2,r,r)}
  /* Éruptions : des arcs de lumière sautent d'un point à l'autre, plus nombreux quand il travaille */
  const voulu={idle:1.1,listen:1.5,plan:5,work:4,merge:5,speak:3}[mode]||1;if(!calm&&eruptions.length<9&&Math.random()<dt*voulu){const a=hasard(),b=hasard(),k=.75+Math.random()*.5,e=[0,1,2].map(i=>a[i]+(b[i]-a[i])*.45*k),m=Math.hypot(...e)||1;eruptions.push({a,b:e.map(x=>x/m),h:.22+Math.random()*.42,t:0,d:.9+Math.random()*.9})}
  eruptions=eruptions.filter(e=>(e.t+=dt/e.d)<1);
  for(const e of eruptions){const u0=Math.max(0,e.t*1.7-.7),u1=Math.min(1,e.t*1.7),P=[];for(let i=0;i<=14;i++){const u=u0+(u1-u0)*i/14,v=[0,1,2].map(k=>e.a[k]+(e.b[k]-e.a[k])*u),m=1/(Math.hypot(...v)||1);P.push(proj(v.map(x=>x*m),1+e.h*Math.sin(u*3.1416)))}
    const al=(P[14][2]>-.1?1:.3)*Math.sin(Math.min(1,e.t*1.05)*3.1416);g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.strokeStyle='#2a9cf5';g.globalAlpha=.22*al;g.lineWidth=ep*6;g.stroke();g.strokeStyle='#dff5ff';g.globalAlpha=.9*al;g.lineWidth=ep*1.3;g.stroke();halo(P[14][0],P[14][1],R*.13,.9*al)}
}
/* ---------- Les cœurs au choix : Courants, Tempête, Liquide, Cristal ---------- */
const COEURS=['Courants','Tempête','Liquide','Cristal'];let style=0;
const bruit=(a,b)=>Math.sin(a*1.7+b)*.5+Math.sin(a*3.1-b*1.6)*.3+Math.sin(a*6.3+b*2.3)*.2;
/* Tempête : une boule d'orage, des éclairs partent du centre et courent sur la paroi */
const ECLAIRS=Array.from({length:13},(_,i)=>({a:i*.483,g:Math.random()*99,v:(Math.random()-.5)*.5,n:0,P:[],B:[]}));
function tempete(cx,cy,R,dt){
  const f=.5+cur.spin*.35+heat*.9+(mode==='speak'?.5:0),nb=Math.min(13,Math.round(5+f*5));
  for(let i=0;i<5;i++){const a=clock*(.13+i*.04)+i*1.3,r=R*(.35+.2*Math.sin(clock*.5+i));halo(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.8,R*1.05,.17+heat*.1)}
  const b=g.createRadialGradient(cx,cy,R*.55,cx,cy,R*1.2);b.addColorStop(0,'rgba(20,90,200,0)');b.addColorStop(.86,'rgba(50,150,255,.30)');b.addColorStop(1,'rgba(20,80,190,0)');g.globalAlpha=1;g.fillStyle=b;g.beginPath();g.arc(cx,cy,R*1.2,0,6.283);g.fill();
  ECLAIRS.slice(0,nb).forEach((e,k)=>{e.a=k*2.399+clock*.11+Math.sin(clock*(.4+e.v*.3)+k*2)*.5;e.n-=dt;
    if(e.n<=0||!e.P.length){e.n=calm?1e9:.045+Math.random()*.07;const o=e.a,N=18;e.P=[];let d=0;for(let j=0;j<=N;j++){const u=j/N;d+=(Math.random()-.5)*.2;e.P.push([u*1.06,o+(bruit(u*3,e.g+clock*1.6)*.5+d*.6)*u*(1.25-u*.4)])}
      const q=e.P[N][1],s=Math.random()<.5?-1:1;for(let j=1;j<6;j++)e.P.push([1.06+Math.random()*.03,q+s*j*.055]);
      e.B=Array.from({length:2},()=>{const j=6+Math.random()*9|0,p=e.P[j],w=(Math.random()-.5)*1.1;return[0,1,2,3,4].map(m=>[p[0]+m*.07,p[1]+w*m*.13+(Math.random()-.5)*.1])})}
    const tr=(P,l,al,c)=>{g.strokeStyle=c;g.lineWidth=l;g.globalAlpha=al;g.beginPath();P.forEach(([r,a],j)=>{const x=cx+Math.cos(a)*r*R,y=cy+Math.sin(a)*r*R;j?g.lineTo(x,y):g.moveTo(x,y)});g.stroke()};
    const sc=.6+.4*Math.random(),z=mini?1:Math.max(1,R*.01);g.lineJoin='round';tr(e.P,z*7,.13*sc,'#2b7fff');tr(e.P,z*3,.32*sc,'#4aa8ff');tr(e.P,z*1.1,.95*sc,'#eefaff');for(const B of e.B){tr(B,z*2.2,.2*sc,'#4aa8ff');tr(B,z*.8,.65*sc,'#cfeeff')}
    const p=e.P[18];halo(cx+Math.cos(p[1])*R*1.06,cy+Math.sin(p[1])*R*1.06,R*.2,.65*sc)})}
/* Liquide : du métal bleu qui flotte, se sépare et se recolle */
const LQ=190,lqC=document.createElement('canvas');lqC.width=lqC.height=LQ;const lqX=lqC.getContext('2d'),lqI=lqX.createImageData(LQ,LQ);
function liquide(cx,cy,R){
  const ec=mode==='work'||mode==='plan'||mode==='merge'?.74:mode==='speak'?.6:mode==='listen'?.24:.5,e=liquide.e=(liquide.e??ec)+(ec-(liquide.e??ec))*.05,t=flow*.9,B=[[.07*Math.sin(t),.07*Math.cos(t*.8),.46+heat*.03,1.5]];
  for(let i=0;i<8;i++){const a=t*(.5+i*.07)*(i%2?1:-1)+i*2.399,r=e*(1+.35*Math.sin(t*1.3+i*1.9));B.push([Math.cos(a)*r,Math.sin(a*1.13+i)*r,.16+.07*((i*7)%5)/4,1.1])}
  const D=lqI.data,vb=mode==='speak'?.05*Math.sin(clock*16):heat*.04*Math.sin(clock*22);
  for(let y=0,o=0;y<LQ;y++)for(let x=0;x<LQ;x++,o+=4){const X=(x/LQ-.5)*2.5,Y=(y/LQ-.5)*2.5;let f=0,gx=0,gy=0;for(const b of B){const dx=X-b[0],dy=Y-b[1],s2=b[2]*b[2],d=dx*dx+dy*dy;if(d>s2*9)continue;const q=b[3]*Math.exp(-d/s2),m=2*q/s2;f+=q;gx+=dx*m;gy+=dy*m}
    f+=vb*Math.sin(X*9+Y*7+clock*8);const al=Math.max(0,Math.min(1,(f-.46)/.13));if(!al){D[o+3]=0;continue}
    const h=2*Math.sqrt(Math.max(.004,f-.46)),ux=gx/h*.42,uy=gy/h*.42,s=1/Math.hypot(ux,uy,1),nx=ux*s,ny=uy*s,z=s;
    const env=.5+.5*Math.sin(ny*5.2+nx*2.2+t*.7+Math.sin(nx*4-t)*.9),sp=Math.pow(Math.max(0,-.45*nx-.62*ny+.64*z),26),sp2=Math.pow(Math.max(0,.62*nx+.5*ny+.6*z),40)*.6,rim=Math.pow(1-z,3),k=.16+env*.55;
    D[o]=Math.min(255,8+k*70+sp*250+sp2*120+rim*60);D[o+1]=Math.min(255,34+k*165+sp*245+sp2*210+rim*150);D[o+2]=Math.min(255,96+k*190+sp*200+sp2*240+rim*230);D[o+3]=al*255}
  lqX.putImageData(lqI,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.imageSmoothingQuality='high';const w=R*3.3;g.drawImage(lqC,cx-w/2,cy-w/2,w,w);g.globalCompositeOperation='lighter'}
/* Cristal : une pierre taillée dont les facettes s'écartent quand il travaille */
const CR=(()=>{const V=[[0,1.5,0],[0,-1.75,0]];for(let i=0;i<7;i++){const a=i*.8976;V.push([Math.cos(a)*.72,.72,Math.sin(a)*.72])}for(let i=0;i<7;i++){const a=i*.8976+.4488;V.push([Math.cos(a)*1.02,.02,Math.sin(a)*1.02])}const F=[];for(let i=0;i<7;i++){const n=(i+1)%7;F.push([0,2+i,2+n],[2+i,9+i,2+n],[2+n,9+i,9+n],[1,9+n,9+i])}return{V,F}})();
const ECLATS=Array.from({length:16},(_,i)=>({a:i*2.4,h:(Math.random()-.5)*2.3,r:1.45+Math.random()*.75,s:.05+Math.random()*.09,v:.25+Math.random()*.4}));
function cristal(cx,cy,R){
  const but={idle:.02,listen:0,plan:.5,work:.34,merge:.12,speak:.1}[mode]??.02,o=cristal.o=(cristal.o||0)+(but-(cristal.o||0))*.06,c=Math.cos(rot*.8),s=Math.sin(rot*.8),ct=Math.cos(.24),st=Math.sin(.24);
  const pr=(p,k)=>{const x=p[0]*c+p[2]*s,z=p[2]*c-p[0]*s,y=p[1]*ct-z*st,d=p[1]*st+z*ct,f=k/(1-d*.13);return[cx+x*R*f,cy-y*R*f,d,x,y]};
  const corps=(k,ex,al,inv)=>{const L=CR.F.map((F,i)=>{const P=F.map(j=>CR.V[j]),m=[0,1,2].map(q=>(P[0][q]+P[1][q]+P[2][q])/3),w=ex*(1+.35*Math.sin(clock*2+i*1.7))+(mode==='speak'?.07*Math.max(0,Math.sin(clock*11+i)):0)+heat*.03*Math.sin(clock*20+i*2),Q=P.map(p=>pr(p.map((v,q)=>(v+m[q]*w)*(inv&&q!==1?-1:1)),k)),ux=Q[1][3]-Q[0][3],uy=Q[1][4]-Q[0][4],uz=Q[1][2]-Q[0][2],vx=Q[2][3]-Q[0][3],vy=Q[2][4]-Q[0][4],vz=Q[2][2]-Q[0][2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const n=Math.hypot(nx,ny,nz)||1;return{Q,z:(Q[0][2]+Q[1][2]+Q[2][2])/3,l:Math.abs((nx*.5+ny*.62+nz*.6)/n),e:Math.pow(Math.abs((nx*-.3+ny*.35+nz*.88)/n),9)}}).sort((a,b)=>a.z-b.z);
    for(const f of L){const[a,b,d]=f.Q,dv=f.z>0,q=g.createLinearGradient(a[0],a[1],(b[0]+d[0])/2,(b[1]+d[1])/2),w=28+f.l*42;q.addColorStop(0,`hsla(${198+f.l*8},100%,${w+14}%,${al*(dv?.5:.22)})`);q.addColorStop(1,`hsla(${214-f.l*10},95%,${w-6}%,${al*(dv?.26:.12)})`);
      g.globalAlpha=1;g.fillStyle=q;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(d[0],d[1]);g.closePath();g.fill();if(f.e>.12){g.globalAlpha=Math.min(.75,f.e*.8)*al;g.fillStyle='#e6f8ff';g.fill()}
      g.globalAlpha=(dv?.75:.22)*al;g.strokeStyle='#b9e8ff';g.lineWidth=dv?1.3:.8;g.lineJoin='round';g.stroke()}};
  corps(.46,o*.5,.8,true);halo(cx,cy,R*1.1,.65+heat*.3);corps(.92,o,1);
  g.lineWidth=1;for(const e of ECLATS){const a=e.a+clock*e.v*.6+rot*.2,r=e.r+o*.7,P=[0,1,2,3].map(k=>{const q=k*1.571+clock*e.v*2,w=k%2?e.s*.45:e.s;return pr([Math.cos(a)*r+Math.cos(q)*w,e.h+Math.sin(q)*w+.1*Math.sin(clock+e.a),Math.sin(a)*r],1)});g.globalAlpha=P[0][2]>0?.85:.3;g.fillStyle='#6fc8ff';g.strokeStyle='#e4f7ff';g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();g.stroke()}}
function lecoeur(cx,cy,R,dt){g.lineCap='round';[coeur,tempete,liquide,cristal][style](cx,cy,R,dt)}
/* L'humeur choisit le cœur : calme → Courants, à fond ou alerte → Tempête, détendu → Liquide, concentré → Cristal */
const HUMEURS={calme:0,excite:1,detendu:2,concentre:3},NOMS=['calme','à fond','détendu','concentré'];
let choix=-1,humeur='calme',humT=0,mue=1,prochain=0;try{choix=+(localStorage.getItem('azur-coeur')??-1);if(!(choix>=-1&&choix<4))choix=-1}catch{}
const style0=()=>choix>=0?choix:0;style=style0();
function ressent(h){if(h in HUMEURS){humeur=h;humT=clock}}
/* La mue : l'ancien cœur se replie, un éclat, le nouveau s'ouvre. Rend l'échelle du moment. */
function transforme(dt){
  if(clock-humT>90&&humeur!=='calme')humeur='calme';
  const v=choix>=0?choix:mode==='plan'||mode==='work'||mode==='merge'?3:HUMEURS[humeur];
  if(v!==prochain&&(mue>=1||mue<.35)){if(mue>=1)mue=v===style?1:0;prochain=v}
  if(mue>=1)return 1;const a=mue;mue=calm?1:Math.min(1,mue+dt/1.1);if(a<.35&&mue>=.35){style=prochain;naissance=.45;ondes=[];heat=1}
  if(mue<.35)return 1-.94*Math.pow(mue/.35,2);const u=(mue-.35)/.65-1;return Math.max(.06,1+2.4*u*u*u+1.4*u*u)}
function changeCoeur(){choix=choix>=3?-1:choix+1;try{localStorage.setItem('azur-coeur',choix)}catch{}$('state').className='';$('state').textContent=choix<0?'Cœur : selon mon humeur':'Cœur : '+COEURS[choix];$('goal').textContent='Touche encore pour changer'}
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000||0);last=now;if(!W)return;
  const live=calm?0:dt, M=MODES[mode], k=calm?1:Math.min(1,dt*3);
  clock+=live;for(const i in cur)cur[i]+=((mini&&i==='r'?.2:M[i])-cur[i])*k;
  flow+=live*(.35+cur.spin*.5+cur.amp*.5+heat);heat*=1-Math.min(1,dt*2.5);rot+=live*(cur.spin+heat*.8);
  g.setTransform(cv.width/W,0,0,cv.height/H,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);
  g.globalCompositeOperation='lighter';
  const spread=agents.length&&!mini?1:0, cx=W/2, cy=H/2+(spread?18:0), beat=mode==='speak'?.06*Math.sin(clock*9)*Math.sin(clock*3.1):.02*Math.sin(clock*1.6);
  const R=Math.min(W,H*(W<600?1:1))*cur.r*(1+beat);
  g.fillStyle='#5cc4ff';if(!mini)for(const[x,y,z]of DUST){g.globalAlpha=.1+.3*z;g.fillRect(((x+clock*.004*z)%1)*W,y*H,1+z,1+z)}

  const rx=Math.min(W*.355,430), ry=Math.max(60,H/2-(H<470?76:92)), n=agents.length, tw=Math.min(210,Math.max(104,W*.29));
  stage.style.setProperty('--tw',tw+'px');
  if(!mini)agents.forEach((a,i)=>{
    a.p+=((a.home?0:1)-a.p)*k; a.heat*=1-Math.min(1,dt*2); a.rot+=live*(a.st==='run'?1.4+a.heat*5:.35);
    const t=(n%2?-Math.PI/2:-Math.PI/2+Math.PI/n)+i*2*Math.PI/n, w=a.st==='run'?5:2;
    a.x=cx+Math.cos(t)*rx*a.p+Math.sin(clock*1.3+i*2)*w*a.p; a.y=cy+Math.sin(t)*ry*a.p+Math.cos(clock*1.1+i)*w*a.p;
    a.mx=(cx+a.x)/2-(a.y-cy)*.14; a.my=(cy+a.y)/2+(a.x-cx)*.14;
    g.globalAlpha=(a.st==='run'?.5:.25)*a.p;g.strokeStyle=a.st==='ko'?'#ff6b6b':'#2fb4ff';g.lineWidth=1.2;g.beginPath();g.moveTo(cx,cy);g.quadraticCurveTo(a.mx,a.my,a.x,a.y);g.stroke();
  });
  pulses=pulses.filter(p=>(p.u+=(calm?1:dt*1.1))<1&&agents.includes(p.a));
  if(!mini)for(const{a,u,out}of pulses){const t=out?u:1-u,q=1-t;halo(q*q*cx+2*q*t*a.mx+t*t*a.x,q*q*cy+2*q*t*a.my+t*t*a.y,9,.95)}

  if(!agents.length||mini)orbits(cx,cy,R,false);
  if(mini){const b=g.createRadialGradient(cx-R*.25,cy-R*.3,R*.1,cx,cy,R*1.02);b.addColorStop(0,'rgba(38,140,225,.9)');b.addColorStop(.75,'rgba(9,62,120,.86)');b.addColorStop(1,'rgba(6,44,92,.8)');
    g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle=b;g.beginPath();g.arc(cx,cy,R*1.02,0,6.283);g.fill();g.globalCompositeOperation='lighter'}
  const ec=transforme(dt),flash=mue<1?Math.max(0,1-Math.abs(mue-.35)*4):0;if(flash)halo(cx,cy,R*3.4,flash);
  halo(cx,cy,R*(mini?2.1:3.1),(.3+heat*.25)*cur.glow);
  if(mini)g.globalCompositeOperation='source-over';if(style<2)ribbon(cx,cy,R*ec*(style?1.06:1),Math.min(1.02,cur.amp+heat*.2));g.globalCompositeOperation='lighter';
  lecoeur(cx,cy,R*ec*(style>1?spread?.95:1.3:1.12),live);if(style<2){halo(cx,cy,R*.95,.95*cur.glow);halo(cx,cy,R*.5,.9)}if(!agents.length||mini)orbits(cx,cy,R,true);
  g.fillStyle='#bfe8ff';for(const[a,d,v,z]of SPARK){const q=a+clock*v,e=R*d*(1+heat*.12);if(mini&&d>2.1)continue;g.globalAlpha=(.2+.7*z)*(.6+.4*Math.sin(clock*2+a*9));const w=.8+z*1.6;g.fillRect(cx+Math.cos(q)*e,cy+Math.sin(q)*e,w,w)}

  if(!mini)for(const a of agents){
    const r=(W<600?21:27)*(.35+.65*a.p), red=a.st==='ko', col=red?'#ff6b6b':'#6fd0ff';
    if(!red)halo(a.x,a.y,r*2.4,(.35+a.heat*.5)*a.p);
    orb(MINI,a.x,a.y,r,a.rot,a.st==='run'?.4:.05,[8,13],col,1.4);
    g.globalAlpha=.95*a.p;g.strokeStyle=col;g.lineWidth=2;g.beginPath();
    if(a.st==='run'){const s=clock*3+a.rot*.3;g.arc(a.x,a.y,r+7,s,s+1.5);g.moveTo(a.x-Math.cos(s)*(r+7),a.y-Math.sin(s)*(r+7));g.arc(a.x,a.y,r+7,s+Math.PI,s+Math.PI+.7)}
    else g.arc(a.x,a.y,r+7,0,6.283);
    g.stroke();
    a.el.style.transform=`translate(${(a.x-tw/2).toFixed(1)}px,${(a.y+r+10).toFixed(1)}px)`;a.el.style.opacity=Math.max(0,a.p*1.6-.6);
    if(a.cloud)a.cloud.style.transform=`translate(${(a.x-tw/2).toFixed(1)}px,${(a.y-r-28).toFixed(1)}px) translateY(-100%) scale(${a.p.toFixed(3)})`;
  }
}
const ro=new ResizeObserver(()=>{W=stage.clientWidth;H=stage.clientHeight;stage.classList.toggle('tight',H<470);const d=Math.min(2,devicePixelRatio||1);cv.width=W*d;cv.height=H*d});ro.observe(stage);
requestAnimationFrame(frame);

function setMode(m){mode=m;const t=$('talk');t.textContent=m==='listen'?'J’écoute…':'Parler';t.classList.toggle('on',m==='listen');$('halt').hidden=!(ctl||m==='speak')}
function show(m,title,sub){setMode(m);if(title!=null){$('state').className='';$('state').textContent=title}if(sub!=null)$('goal').textContent=sub}
/* La phrase d'Azur s'écrit mot à mot sous la sphère ; celle de l'utilisateur en bleu */
function caption(t,pace){const p=$('state');p.className='';p.textContent='';t.split(/\s+/).forEach((w,i)=>{const s=document.createElement('span');s.textContent=w;s.style.animationDelay=Math.min(60,i*pace).toFixed(2)+'s';p.append(s,' ')});p.scrollTop=0;$('goal').textContent=''}
function heardText(t){const p=$('state');p.className='you';p.textContent=t}
const head=t=>{const h=t.split(/\n\s*\n/)[0].trim();return h.length>240?h.slice(0,240).replace(/\s+\S*$/,'')+'…':h};
function clearAgents(){for(const a of agents){a.el.remove();a.cloud?.remove()}agents=[];pulses=[]}
function spawn(d){
  const a={...d,p:0,heat:0,rot:0,st:'run',text:'',src:[],home:false,x:0,y:0,mx:0,my:0};
  a.el=document.createElement('button');a.el.className='tag';
  const b=document.createElement('b'),s=document.createElement('span');b.textContent=d.nom;s.textContent='au travail';a.el.append(b,s);a.line=s;
  a.el.onclick=()=>openAgent(a,a.el);
  const c=document.createElement('button'),t=document.createElement('span');c.className='cloud';c.title='Agrandir ce que fait cet agent';c.append(t,document.createElement('i'),document.createElement('i'));
  a.cloud=c;a.say=v=>{c.classList.toggle('think',!v);t.textContent=v||'•••';c.setAttribute('aria-label',`${a.nom} : ${v||'réfléchit'}. Agrandir`)};
  c.onclick=()=>openAgent(a,c);a.say('');stage.append(a.el,c);
  agents.push(a);pulses.push({a,u:0,out:true});return a;
}
let opened=null;
function links(box,title,list){box.textContent='';if(!list?.length)return;const h=document.createElement('h3'),row=document.createElement('div');h.textContent=title;row.className='row';
  for(const x of list){if(!/^https?:\/\//.test(x.url))continue;const l=document.createElement('a'),sp=document.createElement('span');l.href=x.url;l.target='_blank';l.rel='noopener';sp.textContent=x.title;l.append(sp);row.append(l)}box.append(h,row)}
function fillAgent(a){$('dn').textContent=a.nom;$('dm').textContent=a.mission;const run=a.st==='run';
  links($('dq'),'Ses recherches (touche pour ouvrir dans Google)',(a.rech||[]).map(x=>({title:x,url:'https://www.google.com/search?q='+encodeURIComponent(x)})));
  $('dh').textContent=run?(a.text?'Il écrit en ce moment':'Il réfléchit'):'Son résultat';$('dt').textContent=a.text||(run?'…':'Pas de résultat.');
  links($('ds'),'Pages consultées',(a.src||[]).map(x=>({url:String(x.url),title:String(x.title||x.url)})))}
function openAgent(a,from){opened=a;fillAgent(a);const d=$('dlg');if(d.open)return;d.showModal();
  if(from){const b=from.getBoundingClientRect(),w=d.getBoundingClientRect();d.style.setProperty('--ox',b.left+b.width/2-(innerWidth-w.width)/2+'px');d.style.setProperty('--oy',b.top+b.height/2-(innerHeight-d.offsetHeight)/2+'px')}}
$('dx').onclick=()=>$('dlg').close();
$('dlg').onclose=()=>opened=null;
$('dlg').onclick=e=>{if(e.target===$('dlg'))$('dlg').close()};

