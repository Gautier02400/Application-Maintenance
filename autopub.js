/* ============================================================================
 PUBLICATION AUTOMATIQUE (administrateur seulement) : autopub.js
 Quand l'ADMINISTRATEUR (classe 4) modifie le site (tuto, fiche, PDF, mot-clé, organigramme, textes…), le contenu
 partagé part tout seul sur GitHub, quelques secondes après la dernière modification. Plus besoin de
 « Préparer donnees.json » puis de le déposer à la main.

 Comment ça marche :
   - l'administrateur colle UNE fois, sur SON appareil, un « jeton GitHub » (Paramètres > Publier) ;
   - le jeton reste sur cet appareil : il n'est jamais mis dans donnees.json, ni dans les sauvegardes ;
   - chaque modification du contenu partagé (les mêmes données que « Préparer donnees.json ») est envoyée,
     chiffrée avec la clé du site, dans le fichier donnees.json du dépôt ;
   - les PDF et PowerPoint ajoutés aux fiches sont envoyés dans le dossier documents/ du dépôt
     (c'est là que les autres appareils vont les chercher) ;
   - si quelqu'un d'autre a publié entre-temps, rien n'est écrasé : l'appareil reprend d'abord le contenu en ligne
     (même fusion que d'habitude), puis renvoie ;
   - les autres classes (0 à 3) ne publient jamais automatiquement : pour elles, rien ne change.
 Conditions : être connecté en administrateur, avoir le jeton, avoir la clé du site, avoir Internet.
 ============================================================================ */
(function(){
  const TOK='sibelco_gh_token', ON='sibelco_ap_on', DIRTY='sibelco_ap_dirty', LAST='sibelco_ap_state';
  const WAIT=6000;                                   // délai après la dernière modification avant l'envoi
  const ls=localStorage, raw={set:Storage.prototype.setItem, rm:Storage.prototype.removeItem};
  const get=k=>{ try{ return ls.getItem(k); }catch(e){ return null; } };
  const put=(k,v)=>{ try{ raw.set.call(ls,k,v); }catch(e){} };
  const del=k=>{ try{ raw.rm.call(ls,k); }catch(e){} };
  const WATCH=()=>[...SH_ARR,...SH_OBJ,ADM_KEY];
  let mute=0, timer=null, busy=false, again=false, gen=0, retry=0;

  function repo(){ const m=/github\.com\/([\w.-]+)\/([\w.-]+)/i.exec(gsRepo()); return m?{o:m[1],r:m[2]}:null; }
  function active(){ return !!(get(ON)==='1'&&get(TOK)&&typeof isAdmin==='function'&&isAdmin()&&!document.body.classList.contains('nolog')); }
  function setSt(ok,msg){ put(LAST,JSON.stringify({t:Date.now(),ok,msg})); }
  function lastState(){ try{ return JSON.parse(get(LAST))||null; }catch(e){ return null; } }

  async function gh(path,opt){
    const rp=repo(); if(!rp) throw new Error('repo');
    opt=opt||{};
    const r=await fetch(`https://api.github.com/repos/${rp.o}/${rp.r}${path}`,{method:opt.method||'GET',cache:'no-store',
      headers:Object.assign({'Accept':'application/vnd.github+json','Authorization':'Bearer '+get(TOK),'X-GitHub-Api-Version':'2022-11-28'},opt.body?{'Content-Type':'application/json'}:{}),
      body:opt.body?JSON.stringify(opt.body):undefined});
    return r;
  }
  const encPath=p=>p.split('/').map(encodeURIComponent).join('/');
  function why(r){
    if(!r) return L('pas de connexion Internet','no Internet connection');
    if(r.status===401) return L('jeton GitHub refusé ou expiré : collez-en un nouveau (Paramètres > Publier)','GitHub token refused or expired: paste a new one (Settings > Publish)');
    if(r.status===403||r.status===404) return L('le jeton n’a pas le droit d’écrire dans ce dépôt','the token is not allowed to write to this repository');
    return L('erreur GitHub ','GitHub error ')+r.status;
  }

  // ---- 1) repérer les modifications du contenu partagé ----
  Storage.prototype.setItem=function(k,v){ const r=raw.set.call(this,k,v); if(this===ls) touched(k); return r; };
  Storage.prototype.removeItem=function(k){ const r=raw.rm.call(this,k); if(this===ls) touched(k); return r; };
  function touched(k){
    if(mute||!WATCH().includes(k)) return;
    if(typeof isAdmin!=='function'||!isAdmin()) return;      // seules les modifications de l'administrateur partent seules
    put(DIRTY,'1'); gen++; schedule(WAIT);
  }
  // la fusion d'un donnees.json venu d'ailleurs n'est pas une modification de l'administrateur
  { const ss=window.sharedSync; window.sharedSync=async function(){ mute++; try{ return await ss.apply(this,arguments); } finally{ mute--; } }; }
  function schedule(ms){ clearTimeout(timer); timer=setTimeout(()=>run().catch(()=>{}),ms); }

  // ---- 2) envoyer donnees.json ----
  async function run(){
    if(!active()||get(DIRTY)!=='1') return;
    if(busy){ again=true; return; }
    if(!navigator.onLine){ schedule(60000); return; }
    const key=siteKey();
    if(!key){ setSt(false,L('Pas de clé du site : rien n’est publié automatiquement (Paramètres > Sécurité).','No site key: nothing is published automatically (Settings > Security).')); return; }
    busy=true; again=false; const g=gen;
    try{
      let r=null; try{ r=await gh('/contents/donnees.json'); }catch(e){}
      if(!r||(r.status!==200&&r.status!==404)){ fail(why(r)); return; }
      let sha;
      if(r.status===200){
        const j=await r.json(); sha=j.sha;
        const txt=new TextDecoder().decode(b64d((j.content||'').replace(/\s/g,'')));
        const h=shHash(txt);
        if(j.content&&h!==get(SH_HASH)&&!shSeen().includes(h)){          // quelqu'un d'autre a publié entre-temps
          if(!SITE_LOCK&&await sharedSync()) return;                       // fusion puis rechargement ; l'envoi reprend après
          setSt(false,L('Quelqu’un d’autre vient de publier : le site en ligne se met à jour. Nouvel essai dans 2 minutes.','Someone else just published: the online site is updating. Retrying in 2 minutes.'));
          if(++retry<=10) schedule(120000); return;
        }
      }
      const data={}; [...SH_ARR,...SH_OBJ].forEach(k=>{ const v=get(k); if(v!==null) data[k]=v; });
      const adm=admGet(), env={app:'sibelco-tutos',version:2,date:new Date().toISOString()}; if(adm) env.adm=adm;
      const e=JSON.parse(await siteEncrypt(JSON.stringify(Object.assign({},env,{data})),key)); if(adm) e.adm=adm;
      const out=JSON.stringify(e);
      let w=null; try{ w=await gh('/contents/donnees.json',{method:'PUT',body:{message:L('Mise à jour du contenu','Content update')+' ('+new Date().toLocaleString('fr-FR')+')',content:b64e(new TextEncoder().encode(out)),sha}}); }catch(x){}
      if(w&&(w.status===409||w.status===422)){ busy=false; if(++retry<=3) schedule(3000); else fail(why(w)); return; }   // le fichier a bougé pendant l'envoi : on recommence
      if(!w||!(w.status===200||w.status===201)){ fail(why(w)); return; }
      // même suivi que « Préparer donnees.json » : cet appareil a déjà ce contenu
      mute++;
      try{
        shSee(get(SH_HASH)); put(SH_HASH,shHash(out));
        put(SH_PREV,JSON.stringify(shPrevOf(data)));
        let ids={}; try{ ids=JSON.parse(get(SH_IDS))||{}; }catch(x){}
        put(SH_IDS,JSON.stringify(Object.assign(ids,shIdsOf(data))));
        del('sibelco_adm_new'); put(PUB_T,String(Date.now()));
      } finally{ mute--; }
      if(gen===g) del(DIRTY); retry=0;
      setSt(true,L('Publié en ligne.','Published online.'));
      toast(L('Publié en ligne : visible partout dans 1 à 5 minutes','Published online: visible everywhere in 1 to 5 minutes'));
      if(state.view==='settings'&&typeof GST!=='undefined'&&GST==='publier') renderSettings();
    } catch(x){ fail(L('envoi impossible','sending failed')); }
    finally{ busy=false; if(again||(get(DIRTY)==='1'&&gen!==g)) schedule(WAIT); }
  }
  function fail(m){
    setSt(false,L('Pas publié : ','Not published: ')+m+'.');
    if(typeof gsBar==='function') gsBar(L('Publication automatique impossible : ','Automatic publishing failed: ')+m+'.',L('Réessayer','Retry'),()=>{ retry=0; run().catch(()=>{}); });
  }

  // ---- 3) envoyer les PDF / PowerPoint ajoutés aux fiches dans documents/ ----
  const queue=[]; let qBusy=false;
  { const io=window.idbOp; window.idbOp=async function(m,k,v){ const r=await io.apply(this,arguments); if(m!=='put') return r;
      try{ if(active()&&v instanceof Blob&&v.name&&/\.(pdf|pptx?|ppsx?|odp)$/i.test(v.name)&&!/[\\\/]/.test(v.name)){ queue.push(v); pump(); } }catch(e){}
      return r; }; }
  async function pump(){
    if(qBusy) return; qBusy=true;
    try{
      while(queue.length){
        const f=queue.shift(), p='/contents/'+encPath('documents/'+f.name);
        let sha, r=null; try{ r=await gh(p); }catch(e){}
        if(r&&r.status===200){ const j=await r.json(); if(j.size===f.size) continue; sha=j.sha; }
        else if(!r||r.status!==404){ fail(why(r)+' ('+f.name+')'); continue; }
        const b64=b64e(new Uint8Array(await f.arrayBuffer()));
        let w=null; try{ w=await gh(p,{method:'PUT',body:{message:L('Ajout du document ','Add document ')+f.name,content:b64,sha}}); }catch(e){}
        if(w&&(w.status===200||w.status===201)) toast(L('Document envoyé en ligne : ','Document sent online: ')+f.name);
        else fail(why(w)+' ('+f.name+')');
      }
    } finally{ qBusy=false; }
  }

  // ---- 4) reprise : après la connexion, ou au retour d'Internet, s'il reste un envoi en attente ----
  { const en=window.enter; window.enter=function(){ const r=en.apply(this,arguments); setTimeout(()=>{ if(get(DIRTY)==='1') run().catch(()=>{}); },5000); return r; }; }
  window.addEventListener('online',()=>{ if(get(DIRTY)==='1') schedule(3000); });
  setTimeout(()=>{ if(get(DIRTY)==='1') run().catch(()=>{}); },8000);

  // ---- 5) réglage dans Paramètres > Publier ----
  window.apSave=async function(){
    const v=($('aptok').value||'').trim();
    if(!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(v)){ toast(L('Ce n’est pas un jeton GitHub (il commence par github_pat_)','This is not a GitHub token (it starts with github_pat_)')); return; }
    const s=$('apmsg'); s.className=''; s.textContent=L('Vérification…','Checking…');
    put(TOK,v);
    let r=null; try{ r=await gh(''); }catch(e){}
    let ok=r&&r.status===200; if(ok){ const j=await r.json(); if(j.permissions&&j.permissions.push===false) ok=false; }
    if(!ok){ del(TOK); s.className='stko'; s.textContent=r&&r.status===200?L('Ce jeton ne peut que lire le dépôt : donnez-lui « Contents : Read and write ».','This token can only read: give it “Contents: Read and write”.'):why(r); return; }
    put(ON,'1'); setSt(true,L('Activée.','Enabled.')); toast(L('Publication automatique activée','Automatic publishing enabled')); renderSettings();
  };
  window.apOff=function(){ del(ON); renderSettings(); toast(L('Publication automatique arrêtée','Automatic publishing stopped')); };
  window.apOn=function(){ put(ON,'1'); renderSettings(); };
  window.apForget=function(){ del(TOK); del(ON); renderSettings(); toast(L('Jeton effacé de cet appareil','Token erased from this device')); };
  window.apNow=function(){ put(DIRTY,'1'); gen++; retry=0; toast(L('Envoi en cours…','Sending…')); run().catch(()=>{}); };

  function panel(){
    if(!isAdmin()) return `<div class="panel"><h3>${L('Publication automatique','Automatic publishing')}</h3><p class="meta">${L('Réservée à l’administrateur. Vos modifications se publient avec les étapes ci-dessous.','Reserved to the administrator. Your changes are published with the steps below.')}</p></div>`;
    const has=!!get(TOK), on=has&&get(ON)==='1', st=lastState(), wait=get(DIRTY)==='1';
    const info=st?`<p class="${st.ok?'stok':'stko'}">${esc(st.msg)} <span class="meta">${fmtD(st.t)}</span></p>`:'';
    if(has) return `<div class="panel"><h3>${L('Publication automatique','Automatic publishing')} : ${on?L('activée','on'):L('arrêtée','off')}</h3>
      <p>${on?L('Ce que vous modifiez en tant qu’administrateur part tout seul en ligne, quelques secondes après. Les PDF ajoutés aux fiches aussi.','What you change as administrator goes online by itself a few seconds later. PDFs added to sheets too.'):L('Vos modifications restent sur cet appareil jusqu’à ce que vous la réactiviez.','Your changes stay on this device until you turn it back on.')}</p>
      ${!siteKey()?`<p class="stko">${L('Il manque la clé du site (Paramètres > Sécurité) : sans elle, rien n’est envoyé.','The site key is missing (Settings > Security): without it, nothing is sent.')}</p>`:''}
      ${wait&&on?`<p class="meta">${L('Un envoi est en attente.','A send is pending.')}</p>`:''}${info}
      <div class="row">${on?`<button class="primary" onclick="apNow()">${L('Publier maintenant','Publish now')}</button><button onclick="apOff()">${L('Arrêter','Stop')}</button>`:`<button class="primary" onclick="apOn()">${L('Réactiver','Turn back on')}</button>`}<button class="danger" onclick="apForget()">${L('Effacer le jeton de cet appareil','Erase the token from this device')}</button></div></div>`;
    return `<div class="panel"><h3>${L('Publication automatique','Automatic publishing')}</h3>
      <p>${L('Pour que vos modifications partent seules en ligne, collez ici un jeton GitHub. À faire une seule fois, sur votre appareil :','To have your changes go online by themselves, paste a GitHub token here. Do it once, on your device:')}</p>
      <ol class="meta">
        <li>${L('Ouvrez','Open')} <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com/settings/personal-access-tokens/new</a> ${L('(connecté avec le compte du site).','(signed in with the site’s account).')}</li>
        <li>${L('Nom : « Tutos Maintenance ». Expiration : 1 an.','Name: “Tutos Maintenance”. Expiration: 1 year.')}</li>
        <li>${L('Repository access : <b>Only select repositories</b>, puis choisissez <b>','Repository access: <b>Only select repositories</b>, then choose <b>')}${esc((repo()||{}).r||'Application-Maintenance')}</b>.</li>
        <li>${L('Permissions : <b>Contents</b> → <b>Read and write</b>. Rien d’autre.','Permissions: <b>Contents</b> → <b>Read and write</b>. Nothing else.')}</li>
        <li>${L('Cliquez sur <b>Generate token</b>, copiez-le et collez-le ci-dessous.','Click <b>Generate token</b>, copy it and paste it below.')}</li>
      </ol>
      <label for="aptok">${L('Jeton GitHub','GitHub token')}</label>
      <div class="row"><input id="aptok" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…" style="flex:1"><button class="primary" onclick="apSave()">${L('Vérifier et activer','Check and enable')}</button></div>
      <p id="apmsg" class="meta">${L('Le jeton reste sur cet appareil. Il n’est jamais publié ni mis dans les sauvegardes. Ne le donnez à personne et ne le mettez sur aucun appareil partagé.','The token stays on this device. It is never published nor put in backups. Give it to nobody and do not put it on a shared device.')}</p></div>`;
  }
  { const gp=window.gsPublier; window.gsPublier=function(){ return panel()+gp.apply(this,arguments); }; }
})();
