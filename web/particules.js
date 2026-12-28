'use strict';
/* ---------- La 3D en particules ----------
   Une forme = des pièces simples (ellipse, boîte, cylindre, cône, anneau, trait). Claude les décrit, on les dessine en points lumineux. */
const hexa=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'#5cc4ff',borne=(x,a,b,d)=>num(+x)?Math.max(a,Math.min(b,+x)):d;
function cleanPieces(l){return(Array.isArray(l)?l:[]).filter(p=>p&&typeof p==='object').slice(0,60).map(p=>{
  const forme=['ellipse','boite','cylindre','cone','anneau','trait'].includes(p.forme)?p.forme:'ellipse',v=(a,n,lo,hi,d)=>Array.from({length:n},(_,i)=>borne(a?.[i],lo,hi,d));
  return{forme,pos:v(p.pos,3,-5,5,0),taille:v(p.taille,3,.01,5,.3),rot:v(p.rot,3,-360,360,0).map(x=>x*Math.PI/180),couleur:hexa(p.couleur),
    points:forme==='trait'?(Array.isArray(p.points)?p.points:[]).slice(0,30).map(q=>v(q,3,-5,5,0)):[]}}).filter(p=>p.forme!=='trait'||p.points.length>1)}
function semer(pieces,total){
  const R=Math.random,T=Math.PI*2,poids=p=>{const[a,b,c]=p.taille;if(p.forme==='trait'){let l=0;for(let i=1;i<p.points.length;i++)l+=Math.hypot(...p.points[i].map((x,k)=>x-p.points[i-1][k]));return l*(.35+a*2)+.05}return a*b+b*c+a*c+.03};
  const W=pieces.map(poids),S=W.reduce((a,b)=>a+b,0),out=[];
  pieces.forEach((p,i)=>{const n=Math.max(12,Math.round(total*W[i]/S)),[a,b,c]=p.taille,[rx,ry,rz]=p.rot;
    for(let k=0;k<n;k++){let x,y,z;const t=R()*T,u=R();
      if(p.forme==='trait'){const m=p.points.length-1,s=u*m,j=Math.min(m-1,s|0),f=s-j,g=(d,q)=>{const P=x=>p.points[Math.max(0,Math.min(m,x))][d];const A=P(j-1),B=P(j),C=P(j+1),D=P(j+2);return .5*(2*B+(C-A)*q+(2*A-5*B+4*C-D)*q*q+(3*B-A-3*C+D)*q*q*q)},e=a*Math.sqrt(R())*(1-.75*u);
        out.push([g(0,f)+Math.cos(t)*e,g(1,f)+Math.sin(t)*e,g(2,f)+(R()-.5)*e*2,p.couleur,R()]);continue}
      if(p.forme==='ellipse'){const h=1-2*u,q=Math.sqrt(1-h*h);x=a*q*Math.cos(t);y=b*h;z=c*q*Math.sin(t)}
      else if(p.forme==='boite'){const f=R()*3|0,s=R()<.5?-1:1,q=[R()*2-1,R()*2-1,R()*2-1];q[f]=s;x=a*q[0];y=b*q[1];z=c*q[2]}
      else if(p.forme==='anneau'){const q=R()*T,e=c*.5;x=(a+e*Math.cos(q))*Math.cos(t);z=(b+e*Math.cos(q))*Math.sin(t);y=e*Math.sin(q)}
      else{const q=p.forme==='cone'?1-Math.sqrt(u):1,h=p.forme==='cone'?1-2*q:2*u-1;const rr=p.forme==='cone'?Math.sqrt(u):1;x=a*rr*Math.cos(t);z=c*rr*Math.sin(t);y=b*(p.forme==='cone'?1-2*rr:h)}
      let Y=y*Math.cos(rx)-z*Math.sin(rx),Z=y*Math.sin(rx)+z*Math.cos(rx);y=Y;z=Z;let X=x*Math.cos(ry)+z*Math.sin(ry);z=z*Math.cos(ry)-x*Math.sin(ry);x=X;X=x*Math.cos(rz)-y*Math.sin(rz);y=x*Math.sin(rz)+y*Math.cos(rz);x=X;
      out.push([x+p.pos[0],y+p.pos[1],z+p.pos[2],p.couleur,R()])}});
  return out}
/* Les points arrivent de partout et forment l'objet, qui tourne doucement ; on peut le faire tourner à la souris */
function volume(pieces,o={}){
  const c=document.createElement('canvas');c.className='vol';c.setAttribute('role','img');c.setAttribute('aria-label',o.nom||'Objet en 3D');
  const P=semer(pieces,o.total||4200),x=c.getContext('2d');let mx=0,lo=1e9,hi=-1e9;for(const p of P){mx=Math.max(mx,Math.hypot(p[0],p[2]));lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1])}
  const my=(lo+hi)/2,par={};for(const p of P)(par[p[3]]=par[p[3]]||[]).push(p);const loin=P.map(()=>[(Math.random()-.5)*7,(Math.random()-.5)*5,(Math.random()-.5)*7]);P.forEach((p,i)=>p.push(loin[i]));
  const ci=Math.cos(o.incl||0),si=Math.sin(o.incl||0);let t0=0,ang=o.angle||0,tire=null,w=0,h=0,av=0;
  c.onpointerdown=e=>{tire=e.clientX;c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(tire!==null){ang+=(e.clientX-tire)*.01;tire=e.clientX}};c.onpointerup=()=>tire=null;c.onclick=e=>e.stopPropagation();c.tourner=dx=>{ang+=dx*.01};
  const pas=now=>{if(!c.isConnected){if(t0)return;requestAnimationFrame(pas);return}t0=t0||now;const d=Math.min(2,devicePixelRatio||1);if(c.clientWidth!==w||c.clientHeight!==h){w=c.clientWidth;h=c.clientHeight;c.width=w*d;c.height=h*d}
    const s=(now-t0)/1000,k=calm?1:1-Math.pow(1-Math.min(1,s/1.7),4);if(tire===null&&!calm)ang+=Math.min(.05,s-av)*(o.vitesse??.42);av=s;const ech=Math.min(w/(mx*2.25||1),h/(((hi-lo)*Math.abs(ci)+mx*2*Math.abs(si))*1.2||1)),ca=Math.cos(ang),sa=Math.sin(ang);
    x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);x.globalCompositeOperation='lighter';
    const g=x.createRadialGradient(w/2,h*.93,0,w/2,h*.93,w*.4);g.addColorStop(0,'rgba(47,180,255,.16)');g.addColorStop(1,'rgba(47,180,255,0)');if(!o.sansSol){x.save();x.translate(0,h*.93*.86);x.scale(1,.14);x.fillStyle=g;x.fillRect(0,0,w,h*2);x.restore()}
    for(const col in par){x.fillStyle=col;for(const p of par[col]){const L=p[5],bat=o.bat?Math.sin(s*2.6)*o.bat*Math.max(0,Math.abs(p[0])-.25)**1.5:0,X=L[0]+(p[0]-L[0])*k,Y0=L[1]+(p[1]+bat-my-L[1])*k,Z=L[2]+(p[2]-L[2])*k,U=X*ca+Z*sa,V0=Z*ca-X*sa,Y=Y0*ci-V0*si,V=V0*ci+Y0*si,f=1/(1-V/(mx*6||6));
      x.globalAlpha=Math.min(1,(.42+.36*(V/(mx||1)+1))*(.65+.35*Math.sin(s*3+p[4]*9)));const r=(1.2+p[4]*1.9)*f*Math.max(.8,w/700);x.fillRect(w/2+U*ech*f-r/2,h/2-Y*ech*f-r/2,r,r)}}
    requestAnimationFrame(pas)};requestAnimationFrame(pas);return c}
