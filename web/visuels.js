'use strict';
/* ---------- Visuels ---------- */
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),num=x=>typeof x==='number'&&isFinite(x);
const fr=x=>x.toLocaleString('fr-FR',{maximumFractionDigits:Math.abs(x)<100?2:Math.abs(x)<1000?1:0}),txt=(x,n)=>String(x??'').trim().slice(0,n);
/* Ne garde que ce qui est bien formé */
function cleanViz(list){return(Array.isArray(list)?list:[]).map(v=>{
  if(!v||typeof v!=='object')return null;const o={type:v.type,titre:txt(v.titre,80),unite:txt(v.unite,10)},it=Array.isArray(v.items)?v.items.filter(Boolean):[];
  if(v.type==='courbe'){o.points=(Array.isArray(v.points)?v.points:[]).filter(p=>p&&num(p.y)).slice(0,80).map(p=>({x:txt(p.x,24),y:p.y}));return o.points.length>1?o:null}
  if(v.type==='barres'||v.type==='parts'){o.items=it.filter(i=>num(i.valeur)&&i.valeur>=0).slice(0,8).map(i=>({nom:txt(i.nom,60),valeur:i.valeur}));return o.items.length>1&&o.items.some(i=>i.valeur>0)?o:null}
  if(v.type==='chiffres'){o.items=it.slice(0,6).map(i=>({nom:txt(i.nom,50),valeur:txt(i.valeur,18),evolution:txt(i.evolution,18)})).filter(i=>i.valeur);return o.items.length?o:null}
  if(v.type==='camera'){o.youtube=/^[\w-]{11}$/.test(v.youtube||'')?v.youtube:'';return o.youtube?o:null}
  if(v.type==='globe'){o.lieux=(Array.isArray(v.lieux)?v.lieux:[]).filter(p=>p&&num(p.lat)&&num(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180).slice(0,20).map(p=>({nom:txt(p.nom,30),lat:p.lat,lon:p.lon}));return o.lieux.length?o:null}
  if(v.type==='3d'){o.pieces=cleanPieces(v.pieces);return o.pieces.length?o:null}
  if(v.type==='jauge'){if(!num(v.valeur)||!num(v.max)||v.max<=0)return null;o.valeur=v.valeur;o.max=v.max;return o}
  if(v.type==='etapes'){o.items=it.slice(0,10).map(i=>({quand:txt(i.quand,24),quoi:txt(i.quoi,110)})).filter(i=>i.quoi);return o.items.length?o:null}
  if(v.type==='points'){o.items=it.slice(0,6).map(i=>({nom:txt(i.nom,70),detail:txt(i.detail,90)})).filter(i=>i.nom);return o.items.length?o:null}
  if(v.type==='tableau'){o.colonnes=(Array.isArray(v.colonnes)?v.colonnes:[]).slice(0,5).map(c=>txt(c,30));o.lignes=(Array.isArray(v.lignes)?v.lignes:[]).filter(Array.isArray).slice(0,10).map(l=>o.colonnes.map((_,i)=>txt(l[i],60)));return o.colonnes.length>1&&o.lignes.length?o:null}
  return null}).filter(Boolean).slice(0,4)}
function curve(v,el){
  const P=v.points,n=P.length,W=el.wide?900:370,H=el.wide?360:190,l=4,rt=el.wide?64:52,tp=14,bt=26,ys=P.map(p=>p.y),lo=Math.min(...ys),hi=Math.max(...ys),sp=hi-lo||Math.abs(hi)||1,X=i=>l+i/(n-1)*(W-l-rt),Y=y=>tp+(hi+sp*.06-y)/(sp*1.12)*(H-tp-bt),id='g'+Math.random().toString(36).slice(2);
  const d=P.map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p.y).toFixed(1)).join(''),u=v.unite?' '+v.unite:'',show=i=>{const p=P[i],k=p.y-P[0].y,pc=P[0].y?k/Math.abs(P[0].y)*100:0;return`<strong>${esc(fr(p.y)+u)}</strong>${i?`<span class="${k<0?'down':'up'}">${k<0?'▼':'▲'} ${esc(fr(Math.abs(pc)))} %</span>`:''}<small>${esc(p.x)}</small>`};
  const lab=n>2?[0,Math.floor((n-1)/2),n-1]:[0,1];
  el.innerHTML=`<b>${esc(v.titre)}</b><div class="big">${show(n-1)}</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(v.titre)}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fb4ff" stop-opacity=".45"/><stop offset="1" stop-color="#2fb4ff" stop-opacity="0"/></linearGradient></defs>
${[hi,lo].map(y=>`<path d="M${l} ${Y(y)}H${W-rt}" stroke="#1b3f5c" stroke-dasharray="3 5"/><text x="${W-rt+6}" y="${Y(y)+4}">${esc(fr(y))}</text>`).join('')}
<path d="${d}L${X(n-1)} ${H-bt}L${l} ${H-bt}Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="#4cc3ff" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/>
${n<16?P.map((p,i)=>`<circle cx="${X(i)}" cy="${Y(p.y)}" r="2.500" fill="#bfe8ff"/>`).join(''):''}<path class="cur" d="" stroke="#dff4ff" stroke-width="1"/><circle class="dot" cx="${X(n-1)}" cy="${Y(P[n-1].y)}" r="5" fill="#eaf8ff"/>
${lab.map((i,k)=>`<text x="${X(i)}" y="${H-6}" text-anchor="${k===0?'start':k===lab.length-1?'end':'middle'}">${esc(P[i].x)}</text>`).join('')}</svg>`;
  const sv=el.querySelector('svg'),at=i=>{el.querySelector('.big').innerHTML=show(i);const c=el.querySelector('.dot');c.setAttribute('cx',X(i));c.setAttribute('cy',Y(P[i].y));el.querySelector('.cur').setAttribute('d',i===n-1?'':`M${X(i)} ${tp}V${H-bt}`)};
  sv.onpointermove=e=>{const b=sv.getBoundingClientRect();at(Math.max(0,Math.min(n-1,Math.round(((e.clientX-b.left)/b.width*W-l)/(W-l-rt)*(n-1)))))};sv.onpointerleave=()=>at(n-1)}
const PAL=['#dff4ff','#4cc3ff','#1f86c9','#7fe0d0','#5b7cfa','#9fb9cc','#2d5f86','#b9a6ff'];
function viz(v,wide){
  const el=document.createElement(wide?'div':'button');el.className='viz';el.wide=wide;if(!wide){el.type='button';el.title='Agrandir';el.onclick=()=>{$('vbox').textContent='';$('vbox').append(viz(v,true));$('vdlg').showModal()}}
  const u=v.unite?' '+v.unite:'',h=v.titre?`<b>${esc(v.titre)}</b>`:'';
  if(v.type==='courbe')curve(v,el);
  else if(v.type==='barres'){const m=Math.max(...v.items.map(i=>i.valeur));el.innerHTML=h+v.items.map(i=>`<div class="hb${i.valeur===m?' mx':''}"><span>${esc(i.nom)}</span><span>${esc(fr(i.valeur)+u)}</span><i style="width:${Math.max(1.5,i.valeur/m*100)}%"></i></div>`).join('')}
  else if(v.type==='parts'){const t=v.items.reduce((a,i)=>a+i.valeur,0);el.innerHTML=h+`<div class="share">${v.items.map((i,k)=>`<i style="flex:${i.valeur/t};background:${PAL[k]}"></i>`).join('')}</div><div class="keys">${v.items.map((i,k)=>`<span style="--c:${PAL[k]}">${esc(i.nom)} <strong>${esc(fr(i.valeur)+u)}</strong></span>`).join('')}</div>`}
  else if(v.type==='camera'){el.innerHTML=h+'<div class="kpi"><div><strong>En direct</strong><small>Clique pour voir la caméra</small></div></div>';el.onclick=()=>natif('lien',{url:'https://www.youtube.com/watch?v='+v.youtube})}
  else if(v.type==='globe'){el.innerHTML=h;const b=document.createElement('div');b.className='gb';el.append(b);globe(b,{},v.lieux)}
  else if(v.type==='3d'){el.innerHTML=h;el.append(volume(v.pieces,{nom:v.titre}))}
  else if(v.type==='chiffres')el.innerHTML=h+`<div class="kpi">${v.items.map(i=>`<div><strong>${esc(i.valeur)}</strong><small>${esc(i.nom)}</small>${i.evolution?`<small class="${/^\s*[-−–]/.test(i.evolution)?'down':/^\s*\+/.test(i.evolution)?'up':''}">${esc(i.evolution)}</small>`:''}</div>`).join('')}</div>`;
  else if(v.type==='jauge'){const f=Math.max(0,Math.min(1,v.valeur/v.max)),C=2*Math.PI*62*.75;el.innerHTML=h+`<svg viewBox="0 0 160 140" style="max-width:${wide?380:210}px;margin:auto" role="img" aria-label="${esc(fr(v.valeur)+u)}"><g transform="rotate(135 80 76)" fill="none" stroke-width="15"><circle cx="80" cy="76" r="62" stroke="#0f2f49" stroke-dasharray="${C} 999"/><circle cx="80" cy="76" r="62" stroke="#3db4ff" stroke-dasharray="${C*f} 999"/></g><text x="80" y="84" text-anchor="middle" style="font-size:29px;font-weight:700;fill:#eaf8ff">${esc(fr(v.valeur)+u)}</text><text x="80" y="106" text-anchor="middle">sur ${esc(fr(v.max)+u)}</text></svg>`}
  else if(v.type==='etapes')el.innerHTML=h+`<div class="steps">${v.items.map(i=>`<div><strong>${esc(i.quand)}</strong><span>${esc(i.quoi)}</span></div>`).join('')}</div>`;
  else if(v.type==='points')el.innerHTML=h+`<div class="pts">${v.items.map(i=>`<div>${esc(i.nom)}${i.detail?`<small>${esc(i.detail)}</small>`:''}</div>`).join('')}</div>`;
  else if(v.type==='tableau')el.innerHTML=h+`<div class="tab"><table><tr>${v.colonnes.map(c=>`<th>${esc(c)}</th>`).join('')}</tr>${v.lignes.map(l=>`<tr>${l.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  return el}
$('vx').onclick=()=>$('vdlg').close();$('vdlg').onclick=e=>{if(e.target===$('vdlg'))$('vdlg').close()};
function turnBox(t,full){
  const m=document.createElement('div');m.className='msg';
  if(t.q&&full){const q=document.createElement('p');q.className='q';q.textContent=t.q;m.append(q)}
  const V=t.viz||(t.bars?[{type:'barres',...t.bars}]:[]),i=t.a.search(/\n\s*\n/),h=i>0?t.a.slice(0,i).trim():t.a,rest=[i>0?t.a.slice(i).trim():'',t.detail||''].filter(Boolean).join('\n\n');
  if(t.wait){const w=document.createElement('div');w.className='wait';m.append(w)}
  else if(!V.length||!full){const b=document.createElement('p');b.className='a';b.textContent=h;m.append(b)}
  for(const v of V)m.append(viz(v));
  let fold=null;if(rest||(full&&!t.wait&&((t.team||[]).length||(t.src||[]).length))){const d=fold=document.createElement('details'),s=document.createElement('summary'),p=document.createElement('p');s.textContent='Détails';p.textContent=rest;p.hidden=!rest;d.append(s,p);m.append(d)}
  const row=document.createElement('div');row.className='row';
  for(const x of t.team||[]){const b=document.createElement('button');b.textContent=x.nom;b.title='Voir le travail de cet agent';b.onclick=()=>openAgent(x,b);row.append(b)}
  for(const s of t.src||[]){const l=document.createElement('a'),sp=document.createElement('span');l.href=s.url;l.target='_blank';l.rel='noopener';sp.textContent=s.title;l.append(sp);row.append(l)}
  if(row.childNodes.length)(fold||m).append(row);return m}
const title=(id,t)=>{const h=document.createElement('h2');h.textContent=t;$(id).append(h)};
