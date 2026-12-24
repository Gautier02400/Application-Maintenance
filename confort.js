/* ============================================================================
   confort.js : CONFORT D'UTILISATION (chargé après depannage.js et autopub.js, avant anim.js)
   ----------------------------------------------------------------------------
   1) RECHERCHE PARTOUT      : bouton loupe dans le bandeau, sur toutes les pages (raccourcis : Ctrl+K ou « / »).
   2) VUS RÉCEMMENT          : les derniers tutos, fiches, pannes et machines ouverts, proposés dans la recherche.
   3) TUTO COMMENCÉ          : les étapes validées sont gardées sur l'appareil si l'appli est fermée ou rechargée.
                               Au retour, la liste de sécurité est redemandée avant de continuer.
   4) BROUILLON              : un tuto en cours d'écriture est gardé si on quitte la page sans enregistrer.
   5) CLAVIER ET ÉTIQUETTES  : cartes utilisables au clavier, étiquettes reliées aux champs.
   6) RÉINITIALISER       : un référent ou l'administrateur peut effacer la validation d'un tuto, pour tous ou pour une personne.
   Seules les réinitialisations sont publiées (donnees.json) ; le reste ne quitte pas l'appareil.
   Pour tout retirer : enlevez la ligne confort.js de index.html et de sw.js.
   ============================================================================ */
(function(){
  const rd=k=>{ try{ const o=JSON.parse(localStorage.getItem(k)); return o&&typeof o==='object'?o:{}; }catch(e){ return {}; } };
  const wr=(k,o)=>{ try{ localStorage.setItem(k,JSON.stringify(o)); }catch(e){} };
  const me=()=>(settings&&settings.id)||'';
  const out=()=>document.body.classList.contains('nolog');

  /* ---------- 2. VUS RÉCEMMENT ---------- */
  const RK='sibelco_recents_v1';
  function seen(k,id){
    if(!me()||!id) return;
    const o=rd(RK), a=(Array.isArray(o[me()])?o[me()]:[]).filter(x=>x&&!(x.k===k&&x.id===id));
    a.unshift({k,id}); o[me()]=a.slice(0,6); wr(RK,o);
  }
  function recents(){
    const a=rd(RK)[me()]; if(!Array.isArray(a)) return [];
    return a.map(x=>{
      if(x.k==='t'){ const r=tutos.find(t=>t.id===x.id); return r&&tutoVisible(r)&&{...x,l:L('Tuto','Tutorial'),t:view(r).title}; }
      if(x.k==='f'){ const f=fiches.find(z=>z.id===x.id); return f&&{...x,l:L('Fiche','Sheet'),t:f.title}; }
      if(x.k==='p'){ const p=dpList().find(z=>z.id===x.id); return p&&{...x,l:L('Panne','Fault'),t:dpT(p)}; }
      if(x.k==='m'){ const m=mxAll().find(z=>z.k===x.id); return m&&{...x,l:L('Machine','Machine'),t:m.label+' · '+m.siteName}; }
      return null;
    }).filter(Boolean);
  }
  const reopen=(k,id)=>{ if(k==='t') openTuto(id); else if(k==='f') openFiche(id); else if(k==='p') openPanne(id); else mxGo(id); };
  { const f=window.openTuto; window.openTuto=function(id){ const r=f.apply(this,arguments); if(state.view==='view'&&state.id===id) seen('t',id); return r; }; }
  { const f=window.openFiche; window.openFiche=function(id){ const r=f.apply(this,arguments); if(state.view==='fiche') seen('f',id); return r; }; }
  { const f=window.openPanne; window.openPanne=function(id){ const r=f.apply(this,arguments); if(state.view==='panne') seen('p',id); return r; }; }
  { const f=window.renderMachine; window.renderMachine=function(m){ const r=f.apply(this,arguments); const k=String(state.mach||m||'').replace(/^m:/,''); if(mxAll().some(z=>z.k===k)) seen('m',k); return r; }; }
  { const f=window.mxGo; window.mxGo=function(k){ const r=f.apply(this,arguments); if(r) seen('m',k); return r; }; }

  /* ---------- 1. RECHERCHE PARTOUT ---------- */
  const LOUPE='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg>';
  function dlg(){
    let d=$('gsDlg'); if(d) return d;
    d=document.createElement('dialog'); d.id='gsDlg'; d.className='gsdlg noprint';
    document.body.appendChild(d);
    d.addEventListener('click',e=>{
      if(e.target===d) return d.close();                         // clic à côté de la fenêtre
      const r=e.target.closest('[data-rk]'); if(r){ d.close(); return reopen(r.dataset.rk,r.dataset.ri); }
      if(e.target.closest('.gr,[data-go]')) d.close();           // un résultat a été choisi (son onclick a déjà ouvert la page)
    });
    d.addEventListener('keydown',e=>{                            // flèches haut / bas dans les résultats
      if(e.key!=='ArrowDown'&&e.key!=='ArrowUp') return;
      const l=[...d.querySelectorAll('input,.gr')], i=l.indexOf(document.activeElement); if(i<0) return;
      e.preventDefault(); l[Math.max(0,Math.min(l.length-1,i+(e.key==='ArrowDown'?1:-1)))].focus();
    });
    return d;
  }
  window.searchOpen=function(){
    if(out()) return; const d=dlg(); if(d.open) return;
    const rec=recents();
    d.innerHTML=`<div class="gsd-top"><label for="gsQ" class="gsd-ic">${LOUPE}</label><input id="gsQ" type="search" autocomplete="off" enterkeyhint="search" aria-label="${L('Rechercher partout','Search everywhere')}" placeholder="${L('Panne, tuto, machine, mot…','Fault, tutorial, machine, word…')}"><button type="button" onclick="this.closest('dialog').close()">${L('Fermer','Close')}</button></div>
      <div id="gsRes" class="gres" role="list"></div>
      <div id="gsDef">${rec.length?`<h3>${L('Vus récemment','Recently opened')}</h3><div class="gres" role="list">${rec.map(x=>`<button class="gr" role="listitem" data-rk="${x.k}" data-ri="${esc(x.id)}"><span class="gk ${x.k}">${x.l}</span><span class="gt">${esc(x.t)}</span></button>`).join('')}</div>`:''}
      <h3>${L('Aller à','Go to')}</h3><div class="gsd-go">${['depan','tutos','constructeur','consommables','flowsheet','glossaire'].map(k=>`<button type="button" data-go="${k}" onclick="go('${k}')">${esc(T((NAV.find(n=>n[0]===k)||[])[2]))}</button>`).join('')}</div></div>`;
    const q=$('gsQ');
    q.addEventListener('input',()=>{ gSearch(q.value,'gsRes'); $('gsDef').hidden=!!$('gsRes').innerHTML; });
    q.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); const r=$('gsRes').querySelector('.gr'); if(r) r.click(); } });
    d.showModal(); q.focus();
  };
  function headBtn(){
    const row=document.querySelector('header .row'); if(!row) return;
    let b=$('bSearch');
    if(!b){ b=document.createElement('button'); b.id='bSearch'; b.type='button'; b.className='sitechip'; b.onclick=()=>searchOpen(); row.insertBefore(b,row.firstChild); }
    b.innerHTML=LOUPE+`<span class="sr-l">${L('Rechercher','Search')}</span>`;
    b.title=L('Rechercher partout (Ctrl+K)','Search everywhere (Ctrl+K)'); b.setAttribute('aria-label',L('Rechercher partout','Search everywhere'));
  }
  headBtn();
  { const f=window.setLang; window.setLang=function(){ const r=f.apply(this,arguments); headBtn(); return r; }; }
  { const f=window.logout; window.logout=function(){ drFlush(); const d=$('gsDlg'); if(d&&d.open) d.close(); return f.apply(this,arguments); }; }
  window.addEventListener('popstate',()=>{ const d=$('gsDlg'); if(d&&d.open) d.close(); });
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&String(e.key).toLowerCase()==='k'){ if(out()||document.querySelector('[aria-modal="true"]')) return; e.preventDefault(); searchOpen(); return; }
    if(e.key!=='/'||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey) return;     // « / » : si la page n'a pas son propre champ de recherche
    const a=document.activeElement; if(a&&(/^(input|textarea|select)$/i.test(a.tagName)||a.isContentEditable)) return;
    if(!out()&&!document.querySelector('[aria-modal="true"]')){ e.preventDefault(); searchOpen(); }
  });

  /* ---------- 3. TUTO COMMENCÉ : étapes gardées sans limite de temps, par personne ----------
     h = empreinte de chaque étape : si le référent modifie le tuto, on garde les étapes validées jusqu'à la première étape changée. */
  const PK='sibelco_encours_v1';
  const stepH=s=>shHash(JSON.stringify([s.text||'',s.warn||'',s.check||'',s.q||'']));
  const progSet=(id,v)=>{ const o=rd(PK), u=me(); if(!u) return; o[u]=o[u]||{}; if(v) o[u][id]=v; else delete o[u][id]; wr(PK,o); };
  function progLoad(uid){
    const o=rd(PK)[uid]||{}; state.done=state.done||{}; state.rst={};
    Object.keys(o).forEach(id=>{
      const p=o[id], t=tutos.find(x=>x.id===id); if(!p||!t||!Array.isArray(p.d)||!Array.isArray(p.h)) return;
      const S=t.steps||[], d=[]; for(let i=0;i<S.length-1&&p.d[i]&&p.h[i]===stepH(S[i]);i++) d.push(true);
      if(d.length&&!(state.done[id]||[]).some(Boolean)){ state.done[id]=d; state.rst[id]=true; }
    });
  }

  /* ---------- 3 bis. RÉINITIALISER LA VALIDATION D'UN TUTO (référents et administrateurs) ----------
     RK2 = {"idTuto|*": date, "idTuto|identifiant": date} : toute validation plus ancienne que cette date est effacée.
     Cette liste fait partie de donnees.json : une fois publiée, chaque appareil l'applique à la connexion.
     La classe de la personne ne change pas, l'historique des interventions reste, et refaire le tuto ne redonne pas de points. */
  const RK2='sibelco_reinit_v1';
  function rsApply(extra){
    const r=rd(RK2), at=(t,u)=>Math.max(+r[t+'|*']||0,+r[t+'|'+u]||0), pr=rd(PK); let cu=false, cp=false;
    [...new Set([...users,extra].filter(Boolean))].forEach(u=>{
      const dt=u.doneTutos||{};
      Object.keys(dt).forEach(t=>{ if(dt[t]<=at(t,u.id)){ delete dt[t]; (u.redo=u.redo||{})[t]=1; if((tutos.find(x=>x.id===t)||{}).mandatory) u.trained=0; cu=true; } });
    });
    Object.keys(pr).forEach(u=>Object.keys(pr[u]||{}).forEach(t=>{ if((+pr[u][t].t||0)<=at(t,u)){ delete pr[u][t]; cp=true; } }));
    if(cu) saveUsers(); if(cp) wr(PK,pr);
  }
  { const f=window.giveReward; window.giveReward=function(t,first){ return f.call(this,t,first&&!((settings.redo||{})[t.id])); }; }
  { const f=window.rewardTxt; window.rewardTxt=function(t){ return (settings.redo||{})[t.id]&&normReward(rewardOf(t)).mode==='pct'?'':f.apply(this,arguments); }; }
  { const f=window.gsPurge; if(f) window.gsPurge=function(id){       // personne supprimée : ses traces ici partent aussi
      const r=f.apply(this,arguments); [PK,RK].forEach(k=>{ const o=rd(k); if(o[id]){ delete o[id]; wr(k,o); } });
      const o=rd(RK2), l=Object.keys(o).filter(k=>k.endsWith('|'+id)); if(l.length){ l.forEach(k=>delete o[k]); wr(RK2,o); } return r; }; }
  function rsHTML(id){
    const pr=rd(PK), d=dirGet(), n=((tutos.find(t=>t.id===id)||{}).steps||[]).length, P={};
    Object.keys(d).forEach(u=>{ P[u]={n:d[u].name||u,s:''}; });
    users.forEach(u=>{ const k=((pr[u.id]||{})[id]||{}).d, c=(k||[]).filter(Boolean).length, dt=(u.doneTutos||{})[id];
      P[u.id]={n:u.name||u.id, s:dt?L('validé le ','completed on ')+fmtDate(dt):c?L(`en cours, ${c}/${n}`,`in progress, ${c}/${n}`):''}; });
    const l=Object.keys(P).sort((a,b)=>(P[b].s?1:0)-(P[a].s?1:0)||P[a].n.localeCompare(P[b].n));
    return `<details class="tulog" id="rsBox"><summary>${L('Réinitialiser la validation','Reset completion')}</summary>
      <p class="meta">${L('La personne devra refaire ce tuto depuis le début. Sa classe et l’historique ne changent pas.','The person will have to redo this tutorial from the start. Their class and the history do not change.')}</p>
      <label for="rsWho">${L('Pour qui ?','For whom?')}</label><select id="rsWho"><option value="*">${L('Tout le monde','Everyone')}</option>${l.map(u=>`<option value="${esc(u)}">${esc(P[u].n)}${P[u].s?' ('+esc(P[u].s)+')':''}</option>`).join('')}<option value="?">${L('Autre identifiant…','Other login…')}</option></select>
      <button class="danger" onclick="rsGo('${esc(id)}')">${L('Réinitialiser','Reset')}</button></details>`;
  }
  window.rsGo=async function(id){
    if(!canEditTutos()){ toast(T('need_cls3')); return; }
    const t=tutos.find(x=>x.id===id), s=$('rsWho'); if(!t||!s) return;
    let w=s.value, nm=w==='*'?L('tout le monde','everyone'):s.options[s.selectedIndex].text.replace(/ \([^()]*\)$/,'');
    if(w==='?'){ w=await askVal(L('Identifiant de la personne (celui qu’elle tape pour se connecter) :','The person’s login (what they type to sign in):'),{ok:L('Continuer','Continue')}); if(w===null) return;
      w=w.trim().toLowerCase(); nm=w; if(!validId(w)){ toast(L('Identifiant incorrect','Invalid login')); return; } }
    if(!(await askOk(L(`Réinitialiser « ${view(t).title} » pour ${nm} ?`,`Reset “${view(t).title}” for ${nm}?`)))) return;
    const o=rd(RK2), now=Date.now();
    if(w==='*') Object.keys(o).forEach(k=>{ if(k.startsWith(id+'|')) delete o[k]; });      // « tout le monde » remplace les demandes individuelles
    o[id+'|'+w]=now; try{ localStorage.setItem(RK2,JSON.stringify(o)); }catch(e){ toast(T('storage_full')); return; }
    rsApply(settings); try{ bkSchedule(); }catch(e){}
    if(w==='*'||w===me()){ delete state.done[id]; ['pre','t0','rst','cur'].forEach(k=>{ if(state[k]) delete state[k][id]; }); }
    openTuto(id);
    let auto=false; try{ auto=isAdmin()&&localStorage.getItem('sibelco_ap_on')==='1'&&!!siteKey(); }catch(e){}
    toast(auto?L('Réinitialisé. Les autres appareils suivront après la publication.','Reset. Other devices will follow once published.')
              :L('Réinitialisé sur cet appareil. Pour les autres : Paramètres > Publier.','Reset on this device. For the others: Settings > Publish.'));
  };
  { const f=window.logTutoHTML; window.logTutoHTML=function(id){ return f.apply(this,arguments)+rsHTML(id); }; }
  { const f=window.gValidate; window.gValidate=function(id){
      const r=f.apply(this,arguments), t=tutos.find(x=>x.id===id), n=((t||{}).steps||[]).length, d=(state.done[id]||[]).slice(0,n);
      if(t&&d.some(Boolean)) progSet(id, Array.from({length:n},(_,i)=>!!d[i]).every(Boolean)?null:{d:Array.from(d,Boolean),h:t.steps.map(stepH),t:Date.now()});
      return r; }; }
  { const f=window.redoTuto; window.redoTuto=function(id){ progSet(id,null); if(state.rst) delete state.rst[id]; return f.apply(this,arguments); }; }
  { const f=window.enter; window.enter=function(u){ if(u&&u.id){ rsApply(u); progLoad(u.id); } const r=f.apply(this,arguments); headBtn(); drLoad(); return r; }; }

  /* ---------- 4. BROUILLON D'UN TUTO EN COURS D'ÉCRITURE ---------- */
  const DR={on:false,base:'',last:'',saved:null};
  const dk=()=>'brouillon:'+me();
  function drStart(){ DR.on=true; DR.base=DR.last=JSON.stringify(state.draft); }
  function drFlush(){
    if(!DR.on||!state.draft||!me()) return;
    const j=JSON.stringify(state.draft); if(j===DR.last) return; DR.last=j;
    if(j===DR.base) return drClear(true);
    DR.saved={draft:JSON.parse(j),isNew:!!state.isNew,vtmp:JSON.parse(JSON.stringify(state.vtmp||{add:[],del:[]})),at:Date.now()};
    idbPut(dk(),DR.saved).catch(()=>{});
  }
  function drClear(keepOn){ if(!keepOn) DR.on=false; DR.saved=null; if(me()) idbDel(dk()).catch(()=>{}); }
  function drLoad(){ DR.on=false; DR.saved=null; const u=me(); if(!u) return; idbGet(dk()).then(v=>{ if(v&&v.draft&&me()===u&&!DR.saved){ DR.saved=v; drBar(); } }).catch(()=>{}); }
  function drBar(){
    const old=$('drBar'); if(old) old.remove();
    if(!DR.saved||!canEditTutos()||state.view!=='list') return;
    const s=DR.saved, b=document.createElement('div'); b.id='drBar'; b.className='box drbar noprint';
    b.innerHTML=`<div><b>${L('Tuto non enregistré','Unsaved tutorial')} : ${esc(s.draft.title||L('sans titre','untitled'))}</b><span class="meta">${L('Gardé sur cet appareil le ','Kept on this device on ')}${esc(new Date(s.at).toLocaleString(lang==='en'?'en-GB':'fr-FR',{dateStyle:'short',timeStyle:'short'}))}</span></div><div class="row"><button class="primary" onclick="drResume()">${L('Continuer','Continue')}</button><button onclick="drDrop()">${L('Jeter','Discard')}</button></div>`;
    $('app').prepend(b);
  }
  window.drResume=function(){
    const s=DR.saved; if(!s||!canEditTutos()) return;
    const cur=tutos.find(t=>t.id===s.draft.id);
    state.draft=JSON.parse(JSON.stringify(s.draft)); state.isNew=!cur; state.vtmp=s.vtmp||{add:[],del:[]};
    DR.on=true; DR.last=JSON.stringify(state.draft); DR.base=''; renderEditor();
    if(cur&&(cur.updated||0)>s.at) toast(L('Attention : ce tuto a été modifié depuis. Enregistrer remplacera cette version.','Careful: this tutorial has changed since. Saving will replace that version.'));
  };
  window.drDrop=async function(){
    if(!DR.saved||!(await askOk(L('Jeter ce tuto non enregistré ?','Discard this unsaved tutorial?')))) return;
    ((DR.saved&&DR.saved.vtmp&&DR.saved.vtmp.add)||[]).forEach(k=>idbDel(k).catch(()=>{})); drClear(); const b=$('drBar'); if(b) b.remove();
  };
  ['newTuto','editTuto'].forEach(n=>{ const f=window[n]; window[n]=function(){ drFlush(); const r=f.apply(this,arguments); if(state.view==='edit') drStart(); return r; }; });
  { const f=window.saveDraft; window.saveDraft=function(){ const r=f.apply(this,arguments); if(state.view!=='edit') drClear(); return r; }; }
  { const f=window.cancelEdit; window.cancelEdit=function(){ drClear(); return f.apply(this,arguments); }; }
  { const f=window.delTuto; window.delTuto=async function(){ const id=state.draft&&state.draft.id, r=await f.apply(this,arguments); if(!tutos.some(t=>t.id===id)) drClear(); return r; }; }
  { const f=window.renderList; window.renderList=function(){ drFlush(); if(DR.on) DR.on=false; const r=f.apply(this,arguments); drBar(); return r; }; }
  { const f=window.go; window.go=function(){ drFlush(); return f.apply(this,arguments); }; }
  setInterval(()=>{ if(state.view==='edit') drFlush(); },2500);
  window.addEventListener('pagehide',drFlush);
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden') drFlush(); });

  /* ---------- 4 bis. PARAMÈTRES : toujours ouverts sur « Mon compte » quand on clique sur Paramètres ----------
     Avant, la page rouvrait le dernier onglet visité (souvent celui des tutos). */
  { const f=window.go; window.go=function(k){ if(k==='settings') GST='compte'; const r=f.apply(this,arguments); if(k==='settings') window.scrollTo(0,0); return r; }; }
  /* Protection : pendant 2 s après l'ouverture de Paramètres, seul un nouveau clic (ou le bouton Retour) peut afficher les tutos.
     Un double-clic ne compte pas comme un nouveau clic. Ce qui est bloqué est noté dans localStorage 'sibelco_nav_trace' (sur l'appareil). */
  let sT=0, act=0, blk=false;
  const late=()=>Date.now()-sT<2000;
  window.addEventListener('click',e=>{ if(e.isTrusted&&Date.now()-sT<450&&!e.target.closest('.gsnav,.gspick')){ e.preventDefault(); e.stopPropagation(); } },true);
  ['pointerdown','keydown'].forEach(n=>window.addEventListener(n,()=>{ if(Date.now()-sT>=450) act=Date.now(); },true));
  { const f=window.renderSettings; window.renderSettings=function(){ if(state.view!=='settings') sT=Date.now(); return f.apply(this,arguments); }; }
  ['renderList','openTuto'].forEach(n=>{ const f=window[n]; window[n]=function(){
    if(!blk&&!histLock&&late()&&act<=sT){ try{ localStorage.setItem('sibelco_nav_trace',JSON.stringify({f:n,v:APP_VER,at:new Date().toISOString(),d:String(new Error().stack).slice(0,900)})); }catch(e){}
      blk=true; try{ renderSettings(); }finally{ blk=false; } return; }
    return f.apply(this,arguments); }; });

  /* ---------- 4 ter. TÉLÉPHONE : barre d'onglets en bas ; langue et installation dans le menu de la photo ---------- */
  const svg=p=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const BAR=[['home','Accueil','Home','<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'],['depan','Dépannage','Faults',ICO.depan],['machines','Machines','Machines','<rect x="3" y="8" width="18" height="11" rx="1.5"/><path d="M8 8V4h8v4M7 13h4M15 13h2"/>'],['tutos','Tutos','Tutorials',ICO.tutos],['menu','Menu','Menu','<path d="M4 7h16M4 12h16M4 17h16"/>']];
  const bar=document.createElement('nav'); bar.id='mbar'; bar.className='noprint'; document.body.appendChild(bar);
  function barDraw(){
    const on=state.view==='home'?'home':state.section;
    bar.setAttribute('aria-label',L('Navigation principale','Main navigation'));
    bar.innerHTML=BAR.map(([k,fr,en,p])=>`<button type="button" data-k="${k}" ${k===on?'aria-current="page"':''}>${svg(p)}<span>${L(fr,en)}</span></button>`).join('');
    document.body.classList.toggle('mb-off',['edit','fedit','pedit'].includes(state.view));   // pas de barre pendant qu'on écrit un tuto ou une fiche
  }
  bar.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; e.stopPropagation(); const k=b.dataset.k;
    if(k==='menu') return toggleNav(); toggleNav(false); go(k); window.scrollTo(0,0); });
  { const f=window.buildNav; window.buildNav=function(){ const r=f.apply(this,arguments); barDraw(); return r; }; }
  new MutationObserver(barDraw).observe($('app'),{childList:true}); barDraw();
  { const f=window.avMenu; window.avMenu=function(){ const r=f.apply(this,arguments), m=$('avMenu'); if(!m||innerWidth>600) return r;
      const inst=$('bInstall'), can=inst&&!inst.hidden&&!inst.classList.contains('hidden')&&inst.style.display!=='none';
      m.querySelector('.out').insertAdjacentHTML('beforebegin',`<div class="avlang" role="group" aria-label="Langue / Language"><button type="button" onclick="avClose();setLang('fr')" ${lang==='en'?'':'aria-pressed="true"'}>Français</button><button type="button" onclick="avClose();setLang('en')" ${lang==='en'?'aria-pressed="true"':''}>English</button></div>${can?`<button role="menuitem" onclick="avClose();document.getElementById('bInstall').click()">${L('Installer l’appli','Install the app')}</button>`:''}`);
      return r; }; }
  // Paramètres sur téléphone : une liste déroulante montre tous les onglets, au lieu d'une bande à faire glisser
  { const f=window.renderSettings; window.renderSettings=function(){ const r=f.apply(this,arguments), n=document.querySelector('.gsnav'); if(!n) return r;
      n.insertAdjacentHTML('beforebegin',`<label class="gspick noprint"><span>${L('Rubrique','Section')}</span><select onchange="gsGo(this.value)">${GST==='guide'?`<option value="guide" selected>${L('Guide','Guide')}</option>`:''}${gsTabs().map(([k,t])=>`<option value="${k}" ${k===GST?'selected':''}>${t}</option>`).join('')}</select></label>`); return r; }; }

  /* ---------- 5. CLAVIER ET ÉTIQUETTES ---------- */
  let nid=0, wait=0;
  function a11y(){
    wait=0;
    document.querySelectorAll('#app div[onclick]:not([tabindex]),#app article[onclick]:not([tabindex])').forEach(e=>{
      if(/^\s*event\.stopPropagation/.test(e.getAttribute('onclick'))) return;
      e.tabIndex=0; if(!e.querySelector('button,a,input,select')) e.setAttribute('role','button');
    });
    document.querySelectorAll('#app input:not([type=hidden]),#app select,#app textarea').forEach(f=>{
      if((f.labels&&f.labels.length)||f.getAttribute('aria-label')||f.title) return;
      const ok=x=>x&&x.tagName==='LABEL'&&!x.htmlFor&&!x.querySelector('input,select,textarea');
      const l=[f.previousElementSibling,f.parentElement&&f.parentElement.previousElementSibling].find(ok);
      if(l){ if(!f.id) f.id='fld'+(++nid); l.htmlFor=f.id; }
      else { const t=f.placeholder||(f.options&&f.options[0]&&f.options[0].text); if(t) f.setAttribute('aria-label',t); }
    });
  }
  new MutationObserver(()=>{ if(!wait) wait=setTimeout(a11y,60); }).observe($('app'),{childList:true,subtree:true});
  document.addEventListener('keydown',e=>{
    const t=e.target; if((e.key!=='Enter'&&e.key!==' ')||!t.matches||!t.matches('#app div[onclick][tabindex],#app article[onclick][tabindex]')||t.classList.contains('glf')) return;
    e.preventDefault(); t.click();
  });
})();

/* CURSEUR DES MODÈLES 3D : l'afficheur (model-viewer) impose sa propre main ; on lui donne celle du site (--cur3 / --cur4, design.css) */
document.addEventListener('pointerover', e => {
  const m = e.target && e.target.closest && e.target.closest('model-viewer'), r = m && m.shadowRoot;
  if (!r || r.getElementById('curSib')) return;
  const s = document.createElement('style'); s.id = 'curSib';
  s.textContent = '[style*="cursor: grab"]{cursor:var(--cur3,grab)!important}[style*="cursor: grabbing"]{cursor:var(--cur4,grabbing)!important}';
  r.appendChild(s);
}, { passive: true });
