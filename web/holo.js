'use strict';
/* ---------- Mode Holo : la caméra en fond, des fenêtres de lumière qu'on attrape avec les mains ou la souris ----------
   L'image de la caméra reste dans l'appli (Sources/Holo.swift) : la page ne reçoit que la position des doigts. */
let holo=false,camera=false,fens=[],zf=10,fermees=[];
const CAMS=[['Tokyo','Carrefour de Shibuya',35.66,139.70,'dfVK7ld38Ys'],['Venise','Ponte delle Guglie',45.44,12.32,'mt7uE-n0YPI'],['Los Angeles','Venice Beach',33.99,-118.47,'EO_1LWqsCNE'],['Sydney','Le port',-33.86,151.21,'5uZa3-RMFos'],['Amsterdam','Place du Dam',52.37,4.89,'Gd9d4q6WvUY'],['Dublin','Temple Bar',53.35,-6.26,'3nyPER2kzqk'],['Londres','Abbey Road',51.53,-.18,'zMCea32gpmg'],['Koh Samui','Soi Green Mango',9.53,100.06,'DwKCna1mumk'],['Miami','Hollywood Beach',26.01,-80.12,'cmkAbDUEoyA'],['Lanzarote','L’aéroport',28.95,-13.60,'AAlo3eCPVbk'],['Shinjuku','Kabukicho',35.69,139.70,'DjdUEyjx8GM'],['Aéroport de LA','Les pistes',33.94,-118.40,'n4I0d44oBEs']];
const N=(n,c,t)=>{const x=document.createElement(n);if(c)x.className=c;if(t!=null)x.textContent=t;return x},plat=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

/* ---------- Fenêtres ---------- */
function ouvre(o){
  const deja=o.cle&&fens.find(f=>f.cle===o.cle);if(deja){avant(deja);return deja}
  while(fens.length>=12)ferme(fens[0],true);
  const f={...o,id:'f'+(++zf),z:zf,w:o.w||400,h:o.h||270},el=f.el=N('section','holof'+(o.video?' trou':'')+(o.rond?' rond':'')),t=N('header','',o.titre),x=N('button','hx'),c=f.corps=N('div','hc'),r=N('i','coin');
  x.setAttribute('aria-label','Fermer '+o.titre);x.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';x.onclick=()=>ferme(f);
  if(o.sous)t.append(N('small','',o.sous));el.setAttribute('aria-label',o.titre);el.append(t,c,x,r);if(o.rond)t.append(x);el._f=f;f.min=[190,130];
  const[lx,ly]=o.x!=null?[o.x,o.y]:placeLibre(f.w,f.h);f.x=lx;f.y=ly;
  $('fens').append(el);fens.push(f);place(f);o.f?.(c,f);if(o.video)natif('video',{id:f.id,yt:o.video,...cadre(f)});root.classList.add('plein');heat=1;return f}
/* Une nouvelle fenêtre va là où elle en recouvre le moins d'autres */
function placeLibre(w,h){const L=innerWidth,H=innerHeight-150;let best=[1e12,(L-w)/2,70];
  for(let i=0;i<=8;i++)for(let j=0;j<=5;j++){const x=20+(L-w-40)*i/8,y=64+Math.max(0,H-h-64)*j/5;let r=0;for(const f of fens)r+=Math.max(0,Math.min(x+w+12,f.x+f.w)-Math.max(x-12,f.x))*Math.max(0,Math.min(y+h+12,f.y+f.h)-Math.max(y-12,f.y));r+=Math.hypot(x+w/2-L/2,(y+h/2-H/2)*1.3)*8;if(r<best[0])best=[r,x,y]}return best.slice(1)}
const cadre=f=>({x:f.x,y:f.y+34,w:f.w,h:f.h-34,z:f.z});
function place(f){f.el.style.cssText=`transform:translate(${f.x}px,${f.y}px);width:${f.w}px;height:${f.h}px;z-index:${f.z}`;if(f.video)natif('videoPlace',{id:f.id,...cadre(f)})}
function avant(f){if(f.z===zf)return;f.z=++zf;place(f)}
function ferme(f,vite){if(!fens.includes(f))return;fens=fens.filter(x=>x!==f);if(f.video)natif('videoFin',{id:f.id});f.fin?.();f.el.classList.add('part');setTimeout(()=>f.el.remove(),vite?0:260);if(!fens.length)root.classList.remove('plein')}
function toutFermer(){if(!fens.length)return;fermees=fens.map(({el,corps,...o})=>o);for(const f of[...fens])ferme(f);sous('Table rase. « Rouvre » pour tout remettre.')}
function rouvrir(){for(const o of fermees)ouvre(o);fermees=[]}
/* Tout s'aligne en grille, chaque fenêtre glisse à sa place */
function ranger(){const n=fens.length;if(!n)return;const L=innerWidth-80,H=innerHeight-290,k=Math.ceil(Math.sqrt(n*L/H*.62)),lg=Math.ceil(n/k),w=Math.min(520,(L-(k-1)*16)/k),h=Math.min(w*.62+34,(H-(lg-1)*16)/lg);
  fens.forEach((f,i)=>{const li=i/k|0,ds=Math.min(k,n-li*k),bw=ds*w+(ds-1)*16,B={x:(innerWidth-bw)/2+(i%k)*(w+16),y:66+(H-lg*h-(lg-1)*16)/2+li*(h+16),w,h},A={x:f.x,y:f.y,w:f.w,h:f.h},t0=performance.now();
    (function pas(){const u=calm?1:Math.min(1,(performance.now()-t0)/520),e=1-Math.pow(1-u,3);for(const q in B)f[q]=A[q]+(B[q]-A[q])*e;place(f);if(u<1&&fens.includes(f))requestAnimationFrame(pas)})()})}
let sousT=0;const sous=t=>{caption(t,.05);setMode(ctl?mode:'idle')};
new MutationObserver(()=>{root.classList.remove('muet');clearTimeout(sousT);sousT=setTimeout(()=>{if(holo&&fens.length&&!ctl)root.classList.add('muet')},7000)}).observe($('state'),{childList:true});

/* ---------- Le globe : la vraie Terre, avec le jour et la nuit en ce moment ---------- */
const RAD=Math.PI/180,vec=(lo,la)=>[Math.cos(la)*Math.sin(lo),Math.sin(la),Math.cos(la)*Math.cos(lo)];
const SOL=[];for(let i=0;i<TERRE.length;i+=2)SOL.push(vec(TERRE[i]*RAD/10,TERRE[i+1]*RAD/10));
const BORDS=COTES.map(c=>{const l=[];for(let i=0;i<c.length;i+=2)l.push(vec(c[i]*RAD/10,c[i+1]*RAD/10));return l});
function globe(box,f,lieux){
  const c=N('canvas','globe'),x=c.getContext('2d');c.setAttribute('role','img');c.setAttribute('aria-label','Globe terrestre');box.append(c);
  const P=(lieux||CAMS.map(([nom,,lat,lon,yt])=>({nom,lat,lon,yt}))).map(p=>({...p,v:vec(p.lon*RAD,p.lat*RAD)}));
  Object.assign(f,{lon:(P[0]?.lon||2)*RAD,lat:.35,zoom:1,tourne:true,dl:0});if(lieux){f.lat=P[0].lat*RAD*.8;f.tourne=false}
  let w=0,h=0,t0=performance.now();
  f.vers=(lo,la)=>{const a=f.lon,b=f.lat,d=((lo*RAD-a+Math.PI*3)%(Math.PI*2))-Math.PI,s=performance.now();f.tourne=false;(function pas(){const u=Math.min(1,(performance.now()-s)/900),e=u*u*(3-2*u);f.lon=a+d*e;f.lat=b+(la*RAD*.8-b)*e;if(u<1&&c.isConnected)requestAnimationFrame(pas)})()};
  f.lieux=()=>{const b=c.getBoundingClientRect();return P.filter(p=>p.vu).map(p=>[b.left+p.X,b.top+p.Y,p.nom])};
  f.touche=(px,py)=>{const b=c.getBoundingClientRect();let m=null,q=26;for(const p of P)if(p.vu){const d=Math.hypot(px-b.left-p.X,py-b.top-p.Y);if(d<q){q=d;m=p}}if(m){f.vers(m.lon,m.lat);if(m.yt)camOuvre(CAMS.find(k=>k[4]===m.yt)||[m.nom,'',m.lat,m.lon,m.yt])}};
  (function pas(now){if(!c.isConnected&&now-t0>400)return;requestAnimationFrame(pas);const d=Math.min(2,devicePixelRatio||1);if(c.clientWidth!==w||c.clientHeight!==h){w=c.clientWidth;h=c.clientHeight;c.width=w*d;c.height=h*d}if(!w)return;
    if(f.tourne&&!calm)f.lon-=.0016;f.lon+=f.dl;f.dl*=.94;f.lat=Math.max(-1.4,Math.min(1.4,f.lat));
    const R=Math.min(w,h)*.43*f.zoom,X0=w/2,Y0=h/2,cl=Math.cos(f.lon),sl=Math.sin(f.lon),ca=Math.cos(f.lat),sa=Math.sin(f.lat),pr=v=>{const a=v[0]*cl-v[2]*sl,z=v[2]*cl+v[0]*sl;return[X0+a*R,Y0-(v[1]*ca-z*sa)*R,z*ca+v[1]*sa]};
    const T=new Date(),J=(T-Date.UTC(T.getUTCFullYear(),0,0))/864e5,so=vec((12-T.getUTCHours()-T.getUTCMinutes()/60)*15*RAD,-23.44*RAD*Math.cos(2*Math.PI*(J+10)/365.25));
    x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);const o=x.createRadialGradient(X0,Y0,R*.2,X0,Y0,R*1.16);o.addColorStop(0,'rgba(6,38,74,.86)');o.addColorStop(.84,'rgba(8,60,112,.82)');o.addColorStop(.865,'rgba(120,205,255,.75)');o.addColorStop(.9,'rgba(60,160,255,.26)');o.addColorStop(1,'rgba(40,130,255,0)');x.fillStyle=o;x.beginPath();x.arc(X0,Y0,R*1.16,0,7);x.fill();
    x.lineWidth=1;x.strokeStyle='rgba(120,205,255,.55)';x.beginPath();for(const l of BORDS){let vu=false;for(const v of l){const p=pr(v);if(p[2]>0){vu?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]);vu=true}else vu=false}}x.stroke();
    const r=Math.max(1.1,R*.0085);for(let jour=0;jour<2;jour++){x.fillStyle=jour?'#d8f3ff':'#2d86cf';for(const v of SOL){if((v[0]*so[0]+v[1]*so[1]+v[2]*so[2]>0?1:0)!==jour)continue;const p=pr(v);if(p[2]<=.02||p[0]<0||p[0]>w||p[1]<0||p[1]>h)continue;x.globalAlpha=(jour?.35:.25)+.6*p[2];x.fillRect(p[0]-r/2,p[1]-r/2,r,r)}}
    x.font='600 '+Math.max(11,Math.min(15,R*.05))+'px -apple-system,sans-serif';const pris=[];for(const p of P){const q=pr(p.v);p.vu=q[2]>.1;if(!p.vu)continue;p.X=q[0];p.Y=q[1];const on=1+.5*Math.sin(now/300+p.lon);x.globalAlpha=1;x.fillStyle='#fff';x.beginPath();x.arc(q[0],q[1],3.4,0,7);x.fill();x.strokeStyle='#7fe0ff';x.globalAlpha=.7;x.beginPath();x.arc(q[0],q[1],6+on*3,0,7);x.stroke();
      if(pris.some(k=>Math.abs(k[1]-q[1])<16&&Math.abs(k[0]-q[0])<90))continue;pris.push(q);x.globalAlpha=1;x.lineWidth=3;x.strokeStyle='rgba(3,16,30,.85)';x.strokeText(p.nom,q[0]+12,q[1]+4);x.fillStyle='#eafaff';x.fillText(p.nom,q[0]+12,q[1]+4);x.lineWidth=1}
    x.globalAlpha=1})(t0)}

/* ---------- Ce que la barre ouvre ---------- */
const camOuvre=([v,l,,,yt])=>ouvre({cle:'c'+yt,titre:v,sous:l,video:yt,w:400,h:259});
const OBJ={
  globe:()=>ouvre({cle:'globe',titre:'La Terre',sous:'en ce moment',rond:true,w:Math.min(520,innerHeight*.62),h:Math.min(554,innerHeight*.62+34),x:innerWidth/2-Math.min(520,innerHeight*.62)/2,y:70,f:(b,f)=>globe(b,f)}),
  cameras:()=>{for(const c of CAMS.slice(0,6))camOuvre(c);ranger()},
  mac:()=>ouvre({cle:'mac',titre:'Ton Mac',w:400,h:250,f:(b,f)=>{b.append(N('p','attend','Je regarde…'));natif('systeme');const t=setInterval(()=>natif('systeme'),2500);f.fin=()=>clearInterval(t)}}),
  fichiers:()=>ouvre({cle:'fichiers',titre:'Téléchargements',sous:'les plus récents',w:420,h:330,f:b=>{b.append(N('p','attend','Je regarde…'));natif('recents')}}),
  memoire:()=>ouvre({cle:'memoire',titre:'Ma mémoire',w:420,h:300,f:b=>{b.append(N('p','attend','Je relis…'));natif('memoire')}}),
  objet:()=>ouvre({cle:'phenix',titre:'Phénix',w:560,h:440,f:b=>b.append(volume(phenix(),{nom:'Un phénix',bat:.14,vitesse:.24,total:9000}))})};
const DOCK=[['parler','Parler','<path d="M12 4a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3zM6 12a6 6 0 0 0 12 0M12 18v3"/>',()=>$('talk').click()],['globe','Terre',ICO0('web'),OBJ.globe],['cameras','Caméras','<rect x="3" y="7" width="12" height="10" rx="2"/><path d="M15 11l6-3v8l-6-3z"/>',OBJ.cameras],['mac','Mac','<rect x="3" y="5" width="18" height="11" rx="2"/><path d="M8 20h8M12 16v4"/>',OBJ.mac],['fichiers','Fichiers',ICO0('dossier'),OBJ.fichiers],['memoire','Mémoire',ICO0('memoire'),OBJ.memoire],['objet','3D',ICO0('cube'),OBJ.objet],['ranger','Ranger','<rect x="4" y="4" width="7" height="7" rx="1.500"/><rect x="13" y="4" width="7" height="7" rx="1.500"/><rect x="4" y="13" width="7" height="7" rx="1.500"/><rect x="13" y="13" width="7" height="7" rx="1.500"/>',ranger],['vide','Tout fermer','<path d="M9 12H2M5 9l-3 3 3 3M15 12h7M19 9l3 3-3 3"/>',()=>fens.length?toutFermer():rouvrir()],['sortir','Quitter','<path d="M14 4H6v16h8M10 12h11M18 9l3 3-3 3"/>',()=>natif('holo',{on:false})]];
function ICO0(n){return{web:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',dossier:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',memoire:'<path d="M6 3h12v18l-6-4.500L6 21z"/>',cube:'<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>'}[n]}
for(const[k,n,i,f]of DOCK){const b=N('button');b.dataset.k=k;b.innerHTML='<i><svg viewBox="0 0 24 24" aria-hidden="true">'+i+'</svg></i>';b.append(N('span','',n));b.onclick=f;$('dock').append(b)}
function infos(m){
  const f=k=>fens.find(x=>x.cle===k)?.corps;
  if(m.t==='systeme'&&f('mac')){const b=f('mac');b.textContent='';const g=N('div','jauges');for(const[n,v,t]of[['Processeur',m.cpu],['Mémoire',m.mem],['Disque',m.disque,m.libre?m.libre+' Go libres':''],...(m.batterie==null?[]:[['Batterie',m.batterie,m.charge?'en charge':'']])]){const d=N('div','jg'),s=N('s'),i=N('i');i.style.width=Math.max(1,Math.min(100,v))+'%';s.append(i);d.append(N('b','',n),N('strong','',Math.round(v)+' %'),s);if(t)d.append(N('small','',t));g.append(d)}b.append(g)}
  if(m.t==='recents'&&f('fichiers')){const b=f('fichiers');b.textContent='';if(!m.l.length)b.append(N('p','attend',m.erreur||'Rien ici.'));for(const x of m.l){const k=N('button','hf');k.append(N('b','',x.nom),N('small','',x.taille+' · '+x.quand));k.title='Montrer dans le Finder';k.onclick=()=>natif('montre',{texte:x.nom});b.append(k)}}
  if(m.t==='memoire'&&f('memoire')){const b=f('memoire');b.textContent='';b.append(N('p','memo',m.texte||'Je n’ai encore rien noté. Dis-moi « retiens que… ».'))}}

/* ---------- Souris et mains : le même geste ---------- */
const PR=new Map();
function saisir(k,x,y,cible){let f,quoi;
  if(cible){if(cible.b){PR.set(k,{b:cible.b,x,y,d:0});return true}f=cible.f;quoi=cible.quoi}
  else{const e=document.elementFromPoint(x,y);if(!e||e.closest('button,a'))return;f=e.closest('.holof')?._f;if(!f)return;quoi=zone(e)}
  if(!f||!fens.includes(f))return;avant(f);const autre=[...PR.values()].find(p=>p.f===f),p={f,x,y,d:0,quoi,lieu:cible?.lieu};
  if(autre&&cible){const d=Math.max(40,Math.hypot(x-autre.x,y-autre.y));p.duo=autre;autre.duo=p;p.chef=true;p.dep={d,w:f.w,h:f.h,zoom:f.zoom,cx:f.x+f.w/2,cy:f.y+f.h/2,mx:(x+autre.x)/2,my:(y+autre.y)/2}}
  PR.set(k,p);return true}
const zone=e=>e.closest('.coin')?'taille':e.closest('.globe')?'globe':e.closest('.vol')?'vol':'bouge';
function bouger(k,x,y){const p=PR.get(k);if(!p)return;const dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;p.d=(p.d||0)+Math.abs(dx)+Math.abs(dy);if(p.b||!fens.includes(p.f))return;const f=p.f;
  if(p.duo){const c=p.chef?p:p.duo,a=c.duo,D=c.dep,s=Math.hypot(c.x-a.x,c.y-a.y)/D.d;if(c.quoi==='globe'&&a.quoi==='globe'){f.zoom=Math.max(.8,Math.min(4,D.zoom*s));return}
    const q=Math.max(.4,Math.min(4,s));f.w=Math.max(f.min[0],Math.min(innerWidth*.9,D.w*q));f.h=Math.max(f.min[1],Math.min(innerHeight*.8,D.h*q));f.x=D.cx+(c.x+a.x)/2-D.mx-f.w/2;f.y=D.cy+(c.y+a.y)/2-D.my-f.h/2}
  else if(p.quoi==='globe'){f.tourne=false;const r=Math.min(f.w,f.h)*.43*f.zoom;f.lon-=dx/r;f.lat+=dy/r;f.dl=-dx/r*.6}
  else if(p.quoi==='taille'){f.w=Math.max(f.min[0],f.w+dx);f.h=Math.max(f.min[1],f.h+dy)}
  else if(p.quoi==='vol'&&k!=='s')f.corps.querySelector('.vol')?.tourner?.(dx);else if(p.quoi!=='vol'){f.x+=dx;f.y+=dy}
  f.x=Math.max(60-f.w,Math.min(innerWidth-60,f.x));f.y=Math.max(0,Math.min(innerHeight-60,f.y));place(f)}
function lacher(k){const p=PR.get(k);if(!p)return;PR.delete(k);if(p.b){if(p.d<150&&p.b.isConnected)p.b.click()}else if(p.duo){p.duo.duo=null;p.duo.chef=false}else if(p.quoi==='globe'&&p.d<(p.lieu?60:14))p.f.touche(p.lieu?p.lieu[0]:p.x,p.lieu?p.lieu[1]:p.y)}
addEventListener('pointerdown',e=>{if(holo&&!e.button&&saisir('s',e.clientX,e.clientY))e.preventDefault()});addEventListener('pointermove',e=>{if(holo)bouger('s',e.clientX,e.clientY)});addEventListener('pointerup',()=>lacher('s'));addEventListener('pointercancel',()=>lacher('s'));
addEventListener('wheel',e=>{const f=holo&&e.target.closest?.('.globe')?.closest('.holof')?._f;if(f)f.zoom=Math.max(.8,Math.min(4,f.zoom*Math.exp(-e.deltaY*.002)))},{passive:true});

/* ---------- Les mains ----------
   Pincer = attraper, relâcher = lâcher, les deux mains ouvertes qui s'écartent = tout fermer.
   La cible est choisie AVANT que les doigts se ferment, puis verrouillée : le geste de pincer ne fait plus rater. */
let MAINS=[],ecart=null,aideMain=0;const hc=$('hmains'),hx=hc.getContext('2d'),DOIGTS=[[0,1,2,3,4],[0,5,6,7,8],[0,9,10,11,12],[0,13,14,15,16],[0,17,18,19,20],[5,9,13,17]];
/* Filtre « One Euro » : très stable quand la main est lente, sans retard quand elle va vite */
function euro(o,v,dt){if(o.v==null){o.v=v;o.dv=0;return v}const al=f=>1/(1+1/(2*Math.PI*f*dt)),d=(v-o.v)/dt;o.dv+=al(1)*(d-o.dv);o.v+=al(.75+.0095*Math.abs(o.dv))*(v-o.v);return o.v}
/* Ce que vise la main : le bouton le plus proche (aimanté), sinon la fenêtre du dessus à cet endroit */
function viser(x,y,avantC){
  const dessus=document.elementFromPoint(Math.max(0,Math.min(innerWidth-1,x)),Math.max(0,Math.min(innerHeight-1,y)));if(dessus?.closest('.perm,dialog,#right'))return{interdit:true};
  const f=[...fens].sort((a,b)=>b.z-a.z).find(f=>x>=f.x&&x<=f.x+f.w&&y>=f.y&&y<=f.y+f.h),C=[];
  const pose=(k,cx,cy,r,o)=>{let d=Math.hypot(x-cx,y-cy)/r;if(avantC?.k===k)d*=.72;if(d<1)C.push({k,d,cx,cy,...o})};
  for(const b of document.querySelectorAll('#dock button')){const r=b.firstChild.getBoundingClientRect();pose(b.dataset.k,r.x+r.width/2,r.y+r.height/2,66,{b,nom:b.textContent})}
  if(f){pose(f.id+'x',f.el.querySelector('.hx').getBoundingClientRect().x+22,f.y+17,30,{b:f.el.querySelector('.hx'),nom:'Fermer '+f.titre});pose(f.id+'t',f.x+f.w-8,f.y+f.h-8,36,{f,quoi:'taille',nom:'Agrandir'});
    if(f.lieux)for(const[a,b,n]of f.lieux())pose(f.id+n,a,b,34,{f,quoi:'globe',lieu:[a,b],nom:n});
    for(const b of f.el.querySelectorAll('.hf')){const r=b.getBoundingClientRect();if(x>=r.x&&x<=r.right&&y>=r.y&&y<=r.bottom&&y>f.y+34)C.push({k:f.id+b.textContent,d:.5,cx:x,cy:y,b,nom:b.firstChild.textContent})}}
  if(C.length)return C.sort((a,b)=>a.d-b.d)[0];
  /* Deux fenêtres superposées : on garde celle qu'on visait tant que la main n'en est pas vraiment sortie */
  const g=avantC?.f&&fens.includes(avantC.f)&&x>avantC.f.x-14&&x<avantC.f.x+avantC.f.w+14&&y>avantC.f.y-14&&y<avantC.f.y+avantC.f.h+14&&(!f||f===avantC.f||f.z<avantC.f.z||performance.now()-(avantC.neuf||0)<220)?avantC.f:f;
  if(!g)return null;const h=y>g.y+38&&g.zoom&&Math.hypot(x-g.x-g.w/2,y-g.y-34-(g.h-34)/2)<Math.min(g.w,g.h-34)*.5?'globe':y>g.y+38&&g.el.querySelector('.vol')?'vol':'bouge';
  return{k:g.id,f:g,quoi:h,nom:g.titre,neuf:g===avantC?.f?(f===g?0:avantC.neuf||performance.now()):0}}
function mains(m){
  if(!holo)return;const now=performance.now(),L=innerWidth,H=innerHeight,s=Math.max(L/m.ar,H),lg=s*m.ar,ox=(L-lg)/2,oy=(H-s)/2,vus=[];
  m.m.forEach((pts,n)=>{const q=pts.map(p=>p&&[ox+p[0]*lg,oy+p[1]*s]);if(!q[4]||!q[8]||!(q[9]||q[5]))return;
    const brut=[(q[4][0]+q[8][0])/2,(q[4][1]+q[8][1])/2],cote=m.c?.[n]||'',D=a=>Math.hypot(a.brut[0]-brut[0],a.brut[1]-brut[1])+(cote&&a.cote&&a.cote!==cote?L*.18:0),lib=MAINS.filter(a=>!vus.includes(a)).sort((a,b)=>D(a)-D(b))[0];
    let a=lib&&D(lib)<L*.3?lib:null;if(!a){a={k:'m'+now+Math.random(),q,pince:false,n:0,fx:{},fy:{},t:now-33,lache:0,cible:null};MAINS.push(a)}vus.push(a);const dt=Math.max(.008,Math.min(.1,(now-a.t)/1000));a.t=now;a.n++;a.brut=brut;a.cote=cote||a.cote;
    a.q=q.map((p,i)=>p?(a.q[i]?[a.q[i][0]+(p[0]-a.q[i][0])*.55,a.q[i][1]+(p[1]-a.q[i][1])*.55]:p):a.q[i]);
    /* La taille de la paume sert de règle ; si le poignet sort de l'image, on la déduit de la largeur de la main */
    const pm=q[0]&&q[9]?Math.hypot(q[0][0]-q[9][0],q[0][1]-q[9][1]):q[5]&&q[17]?Math.hypot(q[5][0]-q[17][0],q[5][1]-q[17][1])*1.35:a.paume;if(!pm)return;a.paume=a.paume?a.paume+(pm-a.paume)*.3:pm;
    const d=Math.hypot(q[4][0]-q[8][0],q[4][1]-q[8][1])/a.paume,loin=i=>q[i]&&q[0]&&Math.hypot(q[i][0]-q[0][0],q[i][1]-q[0][1])/a.paume>1.55;a.serre=Math.max(0,Math.min(1,(.62-d)/.35));a.ouverte=d>.6&&loin(8)&&loin(12)&&loin(16);
    a.c=[euro(a.fx,brut[0],dt),euro(a.fy,brut[1],dt)];
    if(a.pince){if(d>.44){if(++a.lache>1){a.pince=false;a.lache=0;a.fini=now;a.cible=null;lacher(a.k)}}else{a.lache=0;bouger(a.k,...a.c)}return}
    /* Les doigts commencent à se fermer : la cible est verrouillée */
    if(d>.52||!a.verrou||Math.hypot(a.c[0]-a.verrou[0],a.c[1]-a.verrou[1])>85){a.cible=viser(...a.c,a.cible);a.verrou=d<=.52?[...a.c]:null}
    if(d<.28&&a.n>3&&now-(a.fini||0)>140){a.pince=true;a.lache=0;if(a.cible?.interdit)$('goal').textContent='Pour ça, clique avec la souris';else if(a.cible)saisir(a.k,...a.c,a.cible)}});
  const o=MAINS.filter(a=>vus.includes(a)&&a.ouverte&&a.q[9]);if(o.length===2){const d=Math.abs(o[0].q[9][0]-o[1].q[9][0])/L;if(d<.34)ecart=now;else if(ecart&&d>.62&&now-ecart<1100){ecart=null;toutFermer()}}
  if(vus.length&&!aideMain){aideMain=1;if(!fens.length)sous('Je vois tes mains. Pince une icône pour l’ouvrir.')}}
function dessineMains(){if(!holo){hx.clearRect(0,0,hc.width,hc.height);return}requestAnimationFrame(dessineMains);const now=performance.now(),dp=Math.min(2,devicePixelRatio||1);if(hc.width!==innerWidth*dp||hc.height!==innerHeight*dp){hc.width=innerWidth*dp;hc.height=innerHeight*dp;hc.style.width='100%';hc.style.height='100%'}hx.setTransform(dp,0,0,dp,0,0);hx.clearRect(0,0,innerWidth,innerHeight);
  for(const a of MAINS)if(now-a.t>500)lacher(a.k);MAINS=MAINS.filter(a=>now-a.t<500);const V=new Set();
  for(const a of MAINS){if(!a.c)continue;hx.lineCap='round';hx.strokeStyle='rgba(140,220,255,.3)';hx.lineWidth=2;hx.beginPath();for(const l of DOIGTS){let v=false;for(const i of l){const p=a.q[i];if(!p){v=false;continue}v?hx.lineTo(p[0],p[1]):hx.moveTo(p[0],p[1]);v=true}}hx.stroke();
    const p=PR.get(a.k),c=a.cible&&!a.cible.interdit?a.cible:null,e=p?p.b||p.f?.el:c?.b||c?.f?.el;if(e)V.add(e);if(!a.pince&&c?.quoi==='taille')V.add(c.f.el.querySelector('.coin'));const[x,y]=a.c;
    /* Un trait relie la main au bouton aimanté */
    if(!a.pince&&c?.cx!=null&&Math.hypot(c.cx-x,c.cy-y)>16){hx.strokeStyle='rgba(223,246,255,.75)';hx.lineWidth=2;hx.beginPath();hx.moveTo(x,y);hx.lineTo(c.cx,c.cy);hx.stroke();hx.beginPath();hx.arc(c.cx,c.cy,5,0,7);hx.fillStyle='#fff';hx.fill()}
    /* L'anneau se referme avec les doigts : plein = attrapé */
    const r=a.pince?10:26-13*a.serre;hx.strokeStyle='rgba(2,16,32,.55)';hx.lineWidth=7;hx.beginPath();hx.arc(x,y,r,0,7);hx.stroke();hx.strokeStyle=a.pince?'#fff':'#6fd6ff';hx.lineWidth=a.pince?5:3;hx.beginPath();hx.arc(x,y,r,0,7);hx.stroke();hx.fillStyle=a.pince?'#38b2ff':'#fff';hx.beginPath();hx.arc(x,y,a.pince?7:2.5,0,7);hx.fill();
    const nom=!a.pince&&c?.nom;if(nom){hx.font='600 15px -apple-system,sans-serif';const w=hx.measureText(nom).width,tx=Math.min(innerWidth-w-24,x+34),ty=Math.max(24,y-26);hx.fillStyle='rgba(4,28,54,.88)';hx.beginPath();hx.roundRect(tx-10,ty-18,w+20,27,13);hx.fill();hx.fillStyle='#eafaff';hx.fillText(nom,tx,ty)}}
  document.querySelectorAll('.vise').forEach(e=>{if(!V.has(e))e.classList.remove('vise')});V.forEach(e=>e.classList.add('vise'));$('fens').classList.toggle('choisi',[...V].some(e=>e.classList.contains('holof')))}

/* ---------- Entrer, sortir, et les ordres courts sans attendre Claude ---------- */
function modeHolo(m){const on=m.on;camera=!!m.camera;if(on===holo){root.classList.toggle('filme',camera);return}holo=on;grande(null);root.classList.toggle('holo',on);root.classList.toggle('filme',on&&camera);$('holo').setAttribute('aria-pressed',on);$('app').classList.remove('hist');
  if(on){aideMain=0;requestAnimationFrame(dessineMains);sous(m.erreur||(camera?'Montre-moi tes mains.':'Mode Holo.'))}else{for(const f of[...fens])ferme(f,true);PR.clear();MAINS=[];sous('Retour à la normale.')}}
$('holo').onclick=()=>natif('holo',{on:!holo});
function ordre(t){
  const p=plat(t).replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();if(/^(?:lance |passe en |active |ouvre )?(?:le )?mode holo(?:gramme)?$/.test(p)){natif('holo',{on:true});return true}if(!holo)return false;
  if(/^(?:quitte|ferme|sors du) (?:le )?(?:mode )?holo(?:gramme)?$/.test(p)){natif('holo',{on:false});return true}
  if(/^(?:ferme|vire|enleve) (?:tout|toutes? les fenetres)$|^table rase$/.test(p)){toutFermer();return true}if(/^(?:range|aligne)(?: tout| les fenetres)?$/.test(p)){ranger();return true}if(/^rouvre(?: tout)?$/.test(p)){rouvrir();return true}
  const o=p.match(/^(?:ouvre|montre|affiche)(?: moi)? (.+)$/);if(!o)return false;const q=o[1];
  if(/^(?:la |le )?(?:terre|globe)$/.test(q)){OBJ.globe();return true}if(/^(?:les |des )?cameras(?: en direct)?$/.test(q)){OBJ.cameras();sous('Six caméras en direct.');return true}
  const c=CAMS.filter(x=>q===plat(x[0])||new RegExp('^(?:la |les |une )?cameras?(?: en direct)? (?:de |d |a |du )?'+plat(x[0])+'$').test(q));if(c.length){c.forEach(camOuvre);const g=fens.find(f=>f.cle==='globe');g?.vers?.(c[0][3],c[0][2]);sous(c[0][0]+', en direct.');return true}return false}
/* En mode Holo, chaque visuel d'une réponse devient une fenêtre */
function enFenetres(t){const V=t.viz||[];V.forEach((v,i)=>{if(v.type==='camera')return ouvre({titre:v.titre,sous:'en direct',video:v.youtube});if(v.type==='globe')return ouvre({titre:v.titre||'La Terre',rond:true,w:440,h:474,f:(b,f)=>globe(b,f,v.lieux)});const g=['tableau','etapes','points'].includes(v.type);ouvre({titre:v.titre||court(t.q,40),w:v.type==='3d'?520:420,h:v.type==='3d'?420:g?320:300,f:b=>{const k=viz({...v,titre:''},true);b.append(k)}})});if(V.length>1)ranger()}
