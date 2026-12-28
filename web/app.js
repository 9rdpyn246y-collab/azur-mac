'use strict';
/* Azur Mac : la page parle à l'appli (Sources/main.swift), qui fait tourner Claude Code. */
const natif=(a,x={})=>window.webkit?.messageHandlers?.azur?.postMessage({a,...x});
const root=document.documentElement;
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
let turns=[];try{turns=JSON.parse(store('azur-log'))||[]}catch{}
const save=()=>store('azur-log',JSON.stringify(turns.slice(-30)));
let voiceOn=store('azur-voix')!=='0',pret=false;

/* ---------- Panneau de droite ---------- */
function hist(b){app.classList.toggle('hist',b);$('qh').setAttribute('aria-pressed',b);$('right').scrollTop=0}
$('qc').onclick=()=>{changeCoeur()};
$('qh').onclick=()=>hist(!app.classList.contains('hist'));
function draw(){
  app.classList.remove('busy');for(const i of['now','old'])$(i).textContent='';
  const last=turns[turns.length-1];if(last){title('now','À l’écran');$('now').append(turnBox(last,true))}
  const old=turns.slice(0,-1).reverse();if(old.length){title('old','Avant');for(const t of old){const d=document.createElement('details'),s=document.createElement('summary');s.textContent=t.q||t.a;d.append(s,turnBox(t));$('old').append(d)}}
  $('wipe').hidden=!turns.length;$('qh').hidden=turns.length<2;hist(false)}
function tick(){const n=new Date();$('clock').textContent=n.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});$('date').textContent=n.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}
tick();setInterval(tick,10000);
$('wipe').onclick=()=>{if(ctl)return;natif('silence');natif('nouveau');turns=[];save();grande(null);draw();show('idle','On repart de zéro.','')};
function pure(b){app.classList.toggle('pure',b);store('azur-pure',b?'1':'0');$('pure').setAttribute('aria-pressed',b);$('full').setAttribute('aria-pressed',!b)}
$('pure').onclick=()=>pure(true);$('full').onclick=()=>pure(false);if(store('azur-pure')==='1')pure(true);

/* ---------- La grande scène : la demande, le nom de l'outil en énorme, et ce qui se passe ---------- */
const ICO={sphere:'<circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="10.500" ry="3.500" transform="rotate(-20 12 12)"/>',dossier:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',web:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',courbe:'<path d="M4 4v16h16M7 15l4-5 3 3 5-7"/>',page:'<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7"/>',cube:'<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>',note:'<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',memoire:'<path d="M6 3h12v18l-6-4.500L6 21z"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.500 7l8.500 6 8.500-6"/>',bulle:'<path d="M4 5h16v11h-9l-5 4v-4H4z"/>',maison:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',tel:'<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18.500h2"/>',terminal:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>',agent:'<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>'};
const ICONE={Web:'web',Fichiers:'dossier','Rédaction':'page',Terminal:'terminal'};
let vue='';
function grande(o){const b=$('titre');if(!o){vue='';app.classList.remove('scene');return}
  app.classList.add('scene');app.classList.remove('hist');b.querySelector('p').textContent=o.q?'« '+court(o.q,90)+' »':'';const t=b.querySelector('em');t.textContent=o.tag||'';t.hidden=!o.tag;
  if(vue===o.nom)return;vue=o.nom;const h=b.querySelector('h2');h.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(ICO[o.ico]||ICO.sphere)+'</svg>';h.append(Object.assign(document.createElement('span'),{textContent:o.nom}));h.style.animation='none';h.offsetWidth;h.style.animation=''}
$('ferme').onclick=()=>{if(ctl==='demo')finDemo('Ok, on arrête là.');else grande(null)};
addEventListener('keydown',e=>{if(e.key==='Escape'&&vue&&!document.querySelector('dialog[open]'))$('ferme').click()});

/* ---------- Écrire ---------- */
const q=$('q'),fit=()=>{$('f').classList.toggle('has',!!q.value.trim());q.style.height='auto';q.style.height=Math.min(120,q.scrollHeight+2)+'px'};
q.oninput=fit;
q.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('f').requestSubmit()}};
$('f').onsubmit=e=>{e.preventDefault();const v=q.value.trim();if(!v||ctl)return;q.value='';fit();launch(v)};
$('qd').onclick=()=>demo();
function setGo(b){$('f').classList.toggle('running',b);$('halt').hidden=!b}

/* ---------- Une demande ---------- */
let tour=null; /* {q, texte, equipe, outils, stop} */
function launch(demande){
  if(ctl||!demande)return;
  if(ordre(demande))return;
  if(estDemo(demande)&&holo)natif('holo',{on:false});
  if(estDemo(demande)){if(mini)natif('sphere',{on:false});return void demo()}
  if(!pret){caption('Il me manque encore un réglage, regarde à droite.',.05);return}
  ctl=true;tour={q:demande,texte:'',outils:{},src:[]};natif('silence');unbubble();clearAgents();vider();grande(null);
  app.classList.add('busy');setGo(true);show('plan','Je réfléchis…',demande);
  natif('envoie',{texte:demande})}
$('halt').onclick=()=>{natif('silence');natif('ecouteFin',{jeter:true});if(ctl==='demo')finDemo('Ok, on arrête là.');else if(ctl){tour.stop=true;vider();natif('stop');show('merge','J’arrête…')}else setMode('idle')};

/* Chaque outil de Claude Code devient une petite sphère ; les agents ont chacun la leur */
const FAMILLE={WebSearch:'Web',WebFetch:'Web',Read:'Fichiers',Glob:'Fichiers',Grep:'Fichiers',LS:'Fichiers',Write:'Rédaction',Edit:'Rédaction',MultiEdit:'Rédaction',NotebookEdit:'Rédaction',Bash:'Terminal'};
const bout=p=>String(p||'').split('/').pop(),service=n=>{const m=n.match(/^mcp__(?:claude_ai_)?(.+?)__(.+)$/);return m&&{nom:m[1].replace(/_/g,' '),geste:m[2].replace(/_/g,' ')}};
function geste(n,i){i=i||{};const m=service(n);if(m)return m.geste;
  return{WebSearch:'« '+(i.query||'')+' »',WebFetch:'lit '+String(i.url||'').replace(/^https?:\/\/(www\.)?/,'').split('/')[0],Read:'lit '+bout(i.file_path),Glob:'cherche '+(i.pattern||''),Grep:'cherche « '+(i.pattern||'')+' »',LS:'regarde '+bout(i.path),Write:'écrit '+bout(i.file_path),Edit:'modifie '+bout(i.file_path),MultiEdit:'modifie '+bout(i.file_path),Bash:i.description||i.command||'commande'}[n]||n}
const court=(t,n)=>{t=String(t).replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-1)+'…':t};
function outil(b,parent){
  if(!ctl||!tour||tour.outils[b.id])return;const chef=parent&&tour.outils[parent],agent=b.name==='Agent'||b.name==='Task';let a;
  if(chef)a=chef;
  else{const nom=agent?court(b.input?.description||'Agent',22):FAMILLE[b.name]||service(b.name)?.nom;if(!nom)return;
    a=!agent&&agents.find(x=>x.nom===nom&&!x.agent);
    if(!a){if(agents.length>=6)a=agents[agents.length-1];else{a=spawn({nom:court(nom,22),mission:agent?String(b.input?.prompt||''):'',agent});a.enCours=0}}
    a.enCours++;a.st='run';a.el.classList.remove('ok','ko');a.line.textContent='au travail'}
  tour.outils[b.id]=a;tour.mien=tour.mien||{};if(!chef)tour.mien[b.id]=1;
  const g=agent&&!chef?'':geste(b.name,b.input);if(g){a.say(court(g,46));a.text+=(a.text?'\n':'')+'→ '+court(g,300);pulses.push({a,u:0,out:true});a.heat=1;enDirect(a,g)}
  heat=1;setMode('work');$('state').className='';$('state').textContent=agents.length>1?agents.length+' agents au travail':'Je m’en occupe';if(opened===a)fillAgent(a)}
/* En grand : l'outil en cours et chaque geste, en direct */
function enDirect(a,g){if(holo){$('goal').textContent=court(g,90);return}if(!vue){$('now').textContent='';$('now').append(Object.assign(document.createElement('div'),{className:'direct'}))}
  grande({q:tour.q,nom:a.nom,ico:ICONE[a.nom]||(a.agent?'agent':'sphere')});const d=document.querySelector('#now .direct');if(!d)return;for(const x of d.children)x.classList.add('passe');const p=document.createElement('p');p.textContent=court(g,140);d.append(p);while(d.children.length>9)d.firstChild.remove()}
const texteDe=c=>typeof c==='string'?c:Array.isArray(c)?c.map(x=>x?.type==='text'?x.text:'').join('\n'):'';
function retour(b){
  const a=tour?.outils[b.tool_use_id];if(!a)return;const t=texteDe(b.content).trim();
  if(t)a.text+='\n'+(t.length>700?t.slice(0,700)+'…':t);
  for(const m of t.matchAll(/https:\/\/[^\s"'<>)\]}\\]+/g))if(a.nom==='Web'&&tour.src.length<8&&!tour.src.some(x=>x.url===m[0]))tour.src.push({url:m[0],title:m[0].replace(/^https:\/\/(www\.)?/,'').slice(0,60)});
  if(tour.mien[b.tool_use_id]&&--a.enCours<=0){a.st=b.is_error?'ko':'ok';a.el.classList.add(a.st);a.line.textContent=b.is_error?'pas passé':'terminé'}
  pulses.push({a,u:0,out:false});if(opened===a)fillAgent(a)}

/* Messages de Claude Code (stream-json) */
let direct=false;
function cli(o){
  if(!ctl||!tour)return;
  if(o.type==='stream_event'&&!o.parent_tool_use_id){const e=o.event;
    if(e.type==='message_start'){tour.texte='';direct=false}
    else if(e.type==='content_block_delta'&&e.delta?.type==='text_delta'){tour.texte+=e.delta.text;heat=Math.min(1,heat+.12);
      const v=tour.texte.split('@@')[0].trim();if(!v||tour.stop)return;
      $('state').className='';$('state').textContent=head(v);$('goal').textContent='';
      if(!direct&&!vue&&tour.texte.includes('@@')){direct=true;for(const a of agents)a.home=true;app.classList.remove('busy');$('now').textContent='';title('now','À l’écran');$('now').append(turnBox({q:tour.q,a:v,wait:true},true))}}}
  else if(o.type==='assistant'){for(const b of o.message?.content||[])if(b.type==='tool_use')outil(b,o.parent_tool_use_id)}
  else if(o.type==='user'){const c=o.message?.content;if(Array.isArray(c))for(const b of c)if(b.type==='tool_result')retour(b)}
  else if(o.type==='result')fini(o)}
function lire(t){const k=t.indexOf('@@'),r={a:(k<0?t:t.slice(0,k)).trim(),viz:[],detail:''};
  if(k>=0)try{const x=t.slice(k),c=JSON.parse(x.slice(x.indexOf('{'),x.lastIndexOf('}')+1));r.viz=cleanViz(c.visuels);r.humeur=c.humeur;r.detail=txt(c.detail,1500)}catch{}
  return r}
function fini(o){
  const t=tour,texte=String((typeof o.result==='string'&&o.result)||t.texte||'');terminer();
  if(t.stop){show('idle','Arrêté.','');draw();return}
  if(o.is_error||(o.subtype&&o.subtype!=='success')){
    if(/log ?in|api key|authenticat|oauth/i.test(texte)){natif('verifie');return rate('Je ne suis pas connecté à ton compte Claude. Regarde à droite.',t.q)}
    if(/limit/i.test(texte))return rate('Limite de ton forfait Claude atteinte. '+court(texte,160),t.q);
    return rate(texte?court(texte,200):'Je n’ai pas réussi. Redis-moi ça.',t.q)}
  const r=lire(texte);ressent(r.humeur);if(!r.a)r.a=r.viz.length?'Regarde.':'C’est fait.';
  turns.push({q:t.q,a:r.a,viz:r.viz,detail:r.detail,src:t.src,team:agents.map(a=>({nom:a.nom,mission:a.mission,text:a.text.slice(0,4000),src:[]}))});save();draw();
  if(holo)enFenetres({q:t.q,viz:r.viz});else if(r.viz.length)grande({q:t.q,nom:vue||'Résultat',ico:ICONE[vue]||(r.viz[0].type==='3d'?'cube':'courbe')});else grande(null);
  setTimeout(()=>{if(!ctl)clearAgents()},1500);
  const h=mini?r.a:head(r.a);caption(h,voiceOn?.28:.05);setMode('idle');
  if(voiceOn)natif('parle',{texte:h});bubble(r.a,readTime(r.a));natif('notif',{texte:r.a})}
function terminer(){ctl=null;tour=null;app.classList.remove('busy');setGo(false);vider();for(const a of agents)a.home=true}
function rate(m,demande){ressent('excite');grande(null);draw();clearAgents();show('idle',m,'');bubble(m,9000);if(demande&&!q.value){q.value=demande;fit()}}

/* ---------- Demandes d'accord ---------- */
let attente=[];
function vider(){attente=[];$('todo').textContent='';app.classList.remove('ask')}
function accord(p){attente.push(p);montre();if(mini)bubble('J’ai besoin de ton accord. Clique ici.',0);natif('notif',{texte:'J’ai besoin de ton accord pour continuer.'});show('listen','J’ai besoin de ton accord','Clique sur Autoriser ou Refuser');setMode('idle')}
function detail(p){const i=p.input||{};switch(p.outil){
  case'Bash':return['Lancer une commande sur ton Mac',i.description,i.command];
  case'Write':return['Écrire un fichier',i.file_path,i.content];
  case'Edit':return['Modifier un fichier',i.file_path,'Avant :\n'+i.old_string+'\n\nAprès :\n'+i.new_string];
  case'Read':case'Glob':case'Grep':return['Lire en dehors de ton dossier',i.file_path||i.path,i.pattern||''];
  case'WebFetch':return['Ouvrir une page web',i.url,''];
  default:{const m=service(p.outil);return[m?`Utiliser ${m.nom} : ${m.geste}`:'Utiliser '+p.outil,'',JSON.stringify(i,null,2)]}}}
function montre(){
  const box=$('todo');box.textContent='';app.classList.toggle('ask',!!attente.length);if(!attente.length)return;
  title('todo',attente.length>1?`À toi de décider (${attente.length})`:'À toi de décider');
  for(const p of attente){const[t,d,code]=detail(p),c=document.createElement('div'),b=document.createElement('b'),s=document.createElement('p'),r=document.createElement('div');
    c.className='perm';c.setAttribute('role','group');b.textContent=t;s.textContent=d||'';s.hidden=!d;c.append(b,s);
    if(code){const e=document.createElement('pre');e.textContent=code;c.append(e)}
    const bt=(n,cl,ok,tj)=>{const x=document.createElement('button');x.textContent=n;x.className=cl;x.onclick=()=>{attente=attente.filter(y=>y!==p);natif('reponse',{id:p.id,ok,toujours:!!tj});montre();unbubble();if(ctl&&!attente.length)show('work',ok?'C’est parti':'Ok, je ne le fais pas')};r.append(x)};
    bt('Autoriser','oui',true);bt('Refuser','',false);if(p.toujours)bt('Toujours, jusqu’à la fermeture','',true,true);
    c.append(r);box.append(c)}
  $('right').scrollTop=0}

/* ---------- Installation et connexion de Claude Code ---------- */
function etat(e){pret=e.ok;const box=$('todo');if(ctl)return;box.textContent='';if(e.ok){if(etat.manque)show('idle','C’est bon, je suis prêt.','');etat.manque=false;return}
  etat.manque=true;const c=document.createElement('div');c.className='aide';const abs=e.cause==='absent';
  const el=(n,t,p=c)=>{const x=document.createElement(n);x.textContent=t;p.append(x);return x};
  el('h2',abs?'Il me faut Claude Code':'Connecte ton compte Claude');
  el('p',abs?'C’est mon cerveau : Claude, installé sur ton Mac. Il utilise ton abonnement Claude. Le bouton copie la commande officielle et ouvre le Terminal : colle-la avec ⌘V, puis Entrée.':'Claude Code est installé, mais pas connecté. Le bouton copie la commande et ouvre le Terminal : colle-la avec ⌘V, puis Entrée. Ton navigateur s’ouvre pour te connecter.');
  const pre=document.createElement('pre');pre.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font:13px ui-monospace,Menlo,monospace;margin:0 0 12px;color:#d9f2ff';pre.textContent=e.commande;c.append(pre);
  const r=document.createElement('div');r.className='row';c.append(r);
  el('button','Copier et ouvrir le Terminal',r).onclick=()=>natif('terminal');el('button','C’est fait, vérifier',r).onclick=()=>{$('goal').textContent='Je vérifie…';natif('verifie')};
  box.append(c);show('idle',abs?'Il me manque mon cerveau.':'Il faut me connecter à Claude.','Regarde à droite')}

/* ---------- Voix ---------- */
$('voice').setAttribute('aria-pressed',voiceOn);
$('voice').onclick=()=>{voiceOn=!voiceOn;$('voice').setAttribute('aria-pressed',voiceOn);store('azur-voix',voiceOn?'1':'0');if(!voiceOn)natif('silence')};
let ecoute=false;
$('talk').onclick=()=>{if(ctl)return;natif('silence');natif(ecoute?'ecouteFin':'ecoute')};
function dictee(d){
  if(d.etat==='debut'){ecoute=true;show('listen','Je t’écoute.','');bubble('Je t’écoute.',0,true)}
  else if(d.etat==='texte'){heat=1;heardText(d.texte);bubble(d.texte,0,true)}
  else{ecoute=false;unbubble();setMode('idle');if(d.erreur){show('idle',d.erreur,'');bubble(d.erreur,7000)}else if(d.texte)launch(d.texte);else show('idle','Je n’ai rien entendu.','')}}

/* ---------- Mode sphère ---------- */
let bubT=0;const readTime=t=>Math.min(45000,Math.max(6000,t.length*75));
function bubble(t,ms,heard){if(!mini)return;clearTimeout(bubT);const b=$('bub');b.textContent=t;b.classList.toggle('heard',!!heard);b.hidden=false;b.scrollTop=0;
  if(!root.classList.contains('talking')){root.classList.add('talking');natif('taille',{grand:true})}if(ms)bubT=setTimeout(unbubble,ms)}
function unbubble(){clearTimeout(bubT);if(!root.classList.contains('talking'))return;$('bub').hidden=true;root.classList.remove('talking');natif('taille',{grand:false})}
function sphere(on){if(on&&holo)modeHolo({on:false});if(!on)unbubble();mini=floating=on;root.classList.toggle('float',on);root.classList.toggle('mini',on);if(!on){fit();if(attente.length)montre()}}
$('flot').onclick=()=>natif('sphere',{on:true});$('bub').onclick=()=>natif('sphere',{on:false});
/* Glisser la sphère la déplace, un simple clic ouvre la fenêtre */
let prise=null;
stage.addEventListener('pointerdown',e=>{if(!mini||e.button)return;prise={x:e.screenX,y:e.screenY,d:0};stage.setPointerCapture(e.pointerId)});
stage.addEventListener('pointermove',e=>{if(!prise)return;const dx=e.screenX-prise.x,dy=e.screenY-prise.y;prise.d+=Math.abs(dx)+Math.abs(dy);if(prise.d<4)return;prise.x=e.screenX;prise.y=e.screenY;natif('bouge',{dx,dy})});
stage.addEventListener('pointerup',()=>{const p=prise;prise=null;if(p&&p.d<4)natif('sphere',{on:false})});
$('core').onkeydown=e=>{if(e.key==='Enter'||e.key===' ')natif('sphere',{on:false})};
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(a){e.preventDefault();if(/^https?:/.test(a.href))natif('lien',{url:a.href})}});

/* ---------- Ce que l'appli envoie ---------- */
let finVoix=null;
window.Azur={recois(m){switch(m.t){
  case'cli':cli(m.o);break;case'accord':accord(m);break;case'annule':attente=attente.filter(p=>p.id!==m.id);montre();break;
  case'etat':etat(m);break;case'dictee':dictee(m);break;case'sphere':sphere(m.on);break;
  case'voix':if(!m.on&&finVoix){finVoix();finVoix=null}if(ctl||ecoute)break;if(m.on)setMode('speak');else if(mode==='speak')setMode('idle');break;
  case'mort':if(ctl){const d=tour.q,s=tour.stop;terminer();s?rate('Arrêté.'):rate(m.erreur||'Claude Code s’est arrêté. Relance ta demande.',d)}break;
  case'demande':launch(m.texte);break;case'holo':modeHolo(m);break;case'mains':mains(m);break;case'systeme':case'recents':case'memoire':infos(m);break;case'champ':q.focus();break}}};

/* ---------- Intro : la sphère s'allume, puis le nom ---------- */
function intro(){
  const nom=$('nom'),t0=performance.now(),D=calm?600:4800;let fin=false;cur.r=.004;cur.amp=0;cur.glow=0;
  const sortir=()=>{if(fin)return;fin=true;nom.style.transition='opacity .4s';nom.style.opacity=0;root.classList.remove('intro');root.classList.add('sortie');removeEventListener('pointerdown',sortir);
    setTimeout(()=>{nom.remove();root.classList.remove('sortie')},600);if(!etat.manque)caption(new Date().getHours()<18&&new Date().getHours()>4?'Salut. On fait quoi ?':'Bonsoir. On fait quoi ?',.06);q.focus()};
  addEventListener('pointerdown',sortir);mode='idle';if(!calm){mode='plan';setTimeout(()=>{mode='speak'},1500);setTimeout(()=>{if(!fin)mode='idle'},3400)}
  setTimeout(()=>nom.classList.add('la'),calm?0:1900);
  (function pas(){const u=Math.min(1,(performance.now()-t0)/D);nom.style.setProperty('--p',(u*100).toFixed(1)+'%');if(u<1){if(!fin)requestAnimationFrame(pas)}else sortir()})()}
addEventListener('load',()=>{draw();intro();natif('pret')});
