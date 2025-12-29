(function(){
  'use strict';

  const KEY = 'vnSimple.v1';
  const SAVE_KEY = KEY + '.saves';
  const AUTO_KEY = KEY + '.autos';
  const QUICK_KEY = KEY + '.quick';

  const $ = (id)=>document.getElementById(id);

  const el = {
    app: $('app'),
    bg: $('bg'),
    sprL: $('sprLeft'),
    sprC: $('sprCenter'),
    sprR: $('sprRight'),
    speaker: $('speaker'),
    text: $('text'),
    choices: $('choices'),
    badge: $('badge'),
    overlay: $('overlay'),
    modal: $('modal'),
    btnMenu: $('btnMenu'),
    btnQS: $('btnQS'),
    btnQL: $('btnQL'),
    dialogue: $('dialogue')
  };

  const state = {
    story: window.VN_STORY,
    charMap: {},
    chapterId: 'ch1',
    episodeId: 'ep1',
    scene: null,
    i: 0,
    dirty: false,
    autosRot: 0,
    lastSpeakerPos: 'center' // for dimming, simple
  };

  function setBadge(){
    const w = innerWidth, h = innerHeight;
    const mobile = (h>=w) || w<720;
    el.app.classList.toggle('mobile', mobile);
    el.app.classList.toggle('desktop', !mobile);
    el.badge.textContent = mobile ? 'Mobile layout' : 'Desktop layout';
  }

  function clearChoices(){ el.choices.innerHTML=''; }

  function setSpeaker(name){
    el.speaker.textContent = name || '';
    el.speaker.style.visibility = name ? 'visible' : 'hidden';
  }

  function setText(t){ el.text.textContent = t || ''; }

  function setBg(src){
    // If file doesn't exist, browser just won't show it. We still keep the UI working.
    el.bg.style.backgroundImage = src ? `url("${src}")` : '';
  }

  function setSprite(pos, src){
    const img = pos==='left'?el.sprL : pos==='right'?el.sprR : el.sprC;
    img.src = src || '';
    img.classList.toggle('show', !!src);
  }

  function dimSprites(activePos){
    const all = [ ['left',el.sprL], ['center',el.sprC], ['right',el.sprR] ];
    all.forEach(([pos,img])=>{
      if(!img.classList.contains('show')) { img.classList.remove('dim'); return; }
      img.classList.toggle('dim', pos !== activePos);
    });
  }

  function isMobile(){
    const w = innerWidth, h = innerHeight;
    return (h>=w) || w<720;
  }

  function applyMobileSpeakerSprite(speakerName){
    if(!isMobile()) return;
    if(!speakerName) return; // narration
    const entry = state.charMap[speakerName];
    if(!entry || !entry.src) return;
    // On mobile we only show center sprite in CSS; swap to current speaker.
    setSprite('center', entry.src);
    state.lastSpeakerPos = 'center';
  }


  function showOverlay(title, bodyNode){
    el.overlay.innerHTML='';
    el.overlay.classList.add('on');
    el.overlay.setAttribute('aria-hidden','false');

    const scrim=document.createElement('div');
    scrim.className='scrim';
    scrim.onclick=closeOverlay;

    const panel=document.createElement('div');
    panel.className='panel';

    const hd=document.createElement('div');
    hd.className='panelHd';

    const t=document.createElement('div');
    t.className='panelT';
    t.textContent=title;

    const x=document.createElement('button');
    x.className='btn';
    x.textContent='Close';
    x.onclick=closeOverlay;

    hd.appendChild(t); hd.appendChild(x);

    const bd=document.createElement('div');
    bd.className='panelBd';
    bd.appendChild(bodyNode);

    panel.appendChild(hd); panel.appendChild(bd);

    el.overlay.appendChild(scrim);
    el.overlay.appendChild(panel);
    x.focus();
  }

  function closeOverlay(){
    el.overlay.classList.remove('on');
    el.overlay.setAttribute('aria-hidden','true');
    el.overlay.innerHTML='';
  }

  function showModal(title, msg, buttons){
    el.modal.innerHTML='';
    el.modal.classList.add('on');
    el.modal.setAttribute('aria-hidden','false');

    const scrim=document.createElement('div');
    scrim.className='scrim';

    const panel=document.createElement('div');
    panel.className='panel';

    const hd=document.createElement('div');
    hd.className='panelHd';

    const t=document.createElement('div');
    t.className='panelT';
    t.textContent=title;

    hd.appendChild(t);

    const bd=document.createElement('div');
    bd.className='panelBd';

    const box=document.createElement('div');
    box.className='text';
    box.style.minHeight='auto';
    box.textContent=msg;

    const row=document.createElement('div');
    row.className='row';
    row.style.marginTop='12px';

    buttons.forEach((b, idx)=>{
      const btn=document.createElement('button');
      btn.className='btn';
      if(b.kind==='primary') btn.classList.add('btnPrimary');
      if(b.kind==='danger') btn.classList.add('btnDanger');
      btn.textContent=b.label;
      btn.onclick=b.onClick;
      row.appendChild(btn);
      if(idx===0) setTimeout(()=>btn.focus(),0);
    });

    bd.appendChild(box);
    bd.appendChild(row);

    panel.appendChild(hd); panel.appendChild(bd);

    el.modal.appendChild(scrim);
    el.modal.appendChild(panel);
  }

  function closeModal(){
    el.modal.classList.remove('on');
    el.modal.setAttribute('aria-hidden','true');
    el.modal.innerHTML='';
  }

  function loadBucket(key, fallback){
    try{
      const raw=localStorage.getItem(key);
      return raw?JSON.parse(raw):fallback;
    }catch{ return fallback; }
  }
  function saveBucket(key, val){ localStorage.setItem(key, JSON.stringify(val)); }

  function saves(){ return loadBucket(SAVE_KEY, Array(12).fill(null)); }
  function autos(){ return loadBucket(AUTO_KEY, Array(2).fill(null)); }
  function quick(){ return loadBucket(QUICK_KEY, null); }

  function makePayload(label){
    return {
      meta:{ label, ts: new Date().toISOString() },
      data:{ chapterId: state.chapterId, episodeId: state.episodeId, scene: state.scene, i: state.i }
    };
  }

  function applyPayload(p){
    const d=p.data;
    state.chapterId=d.chapterId; state.episodeId=d.episodeId;
    state.scene=d.scene; state.i=d.i;
    state.dirty=false;
    render(true);
  }

  function autosave(reason){
    const arr=autos();
    arr[state.autosRot%2]=makePayload('Autosave — ' + reason);
    saveBucket(AUTO_KEY, arr);
    state.autosRot=(state.autosRot+1)%2;
    state.dirty=false;
  }

  function quickSave(){
    saveBucket(QUICK_KEY, makePayload('Quick Save'));
    state.dirty=false;
  }
  function quickLoad(){
    const p=quick();
    if(!p){ showModal('Quick Load','No quick save yet.',[{label:'OK',kind:'primary',onClick:()=>{closeModal();}}]); return; }
    applyPayload(p);
  }

  function chapterEpisodeSelect(){
    const body=document.createElement('div');

    const info=document.createElement('div');
    info.className='text';
    info.style.minHeight='auto';
    info.textContent='Select a chapter/episode to start (you can revisit any episode).';
    body.appendChild(info);

    const list=document.createElement('div');
    list.style.marginTop='12px';
    list.style.display='grid';
    list.style.gap='10px';

    state.story.chapters.forEach(ch=>{
      const chBox=document.createElement('div');
      chBox.className='slot';
      chBox.innerHTML = `<b>${ch.title}</b><small>${ch.episodes.length} episode(s)</small>`;
      list.appendChild(chBox);

      ch.episodes.forEach(ep=>{
        const btn=document.createElement('button');
        btn.className='btn';
        btn.style.width='100%';
        btn.textContent='▶ ' + ep.title;
        btn.onclick=()=>{
          closeOverlay();
          state.chapterId=ch.id;
          state.episodeId=ep.id;
          state.scene=ep.entry.scene;
          state.i=ep.entry.i||0;
          state.dirty=false;
          render(true);
        };
        list.appendChild(btn);
      });
    });

    body.appendChild(list);
    showOverlay('Chapter Select', body);
  }

  function openSave(){
    const body=document.createElement('div');

    const grid=document.createElement('div');
    grid.className='grid';

    const arr=saves();
    arr.forEach((p, idx)=>{
      const slot=document.createElement('div');
      slot.className='slot';
      const title = p ? p.meta.label : 'Empty';
      const meta = p ? new Date(p.meta.ts).toLocaleString() : '—';
      slot.innerHTML = `<b>Slot ${idx+1} — ${title}</b><small>${meta}</small>`;
      slot.onclick=()=>{
        if(p){
          showModal('Overwrite Save?',`Overwrite Slot ${idx+1}?`,[
            {label:'Overwrite',kind:'danger',onClick:()=>{
              closeModal();
              const a=saves(); a[idx]=makePayload('Manual Save');
              saveBucket(SAVE_KEY,a);
              state.dirty=false;
              closeOverlay();
            }},
            {label:'Cancel',kind:'primary',onClick:()=>closeModal()}
          ]);
        }else{
          const a=saves(); a[idx]=makePayload('Manual Save');
          saveBucket(SAVE_KEY,a);
          state.dirty=false;
          closeOverlay();
        }
      };
      grid.appendChild(slot);
    });

    body.appendChild(grid);
    showOverlay('Save Game', body);
  }

  function openLoad(){
    const body=document.createElement('div');

    function section(title, nodes){
      const wrap=document.createElement('div');
      wrap.style.marginBottom='14px';
      const h=document.createElement('div');
      h.style.fontWeight='900';
      h.style.margin='6px 0';
      h.textContent=title;
      wrap.appendChild(h);
      wrap.appendChild(nodes);
      body.appendChild(wrap);
    }

    const gA=document.createElement('div'); gA.className='grid';
    autos().forEach((p,idx)=>{
      const slot=document.createElement('div'); slot.className='slot';
      const title=p?p.meta.label:'Empty';
      const meta=p?new Date(p.meta.ts).toLocaleString():'—';
      slot.innerHTML=`<b>Auto ${idx+1} — ${title}</b><small>${meta}</small>`;
      slot.onclick=()=>{ if(p){ applyPayload(p); closeOverlay(); } };
      gA.appendChild(slot);
    });
    section('Autosaves', gA);

    const gQ=document.createElement('div'); gQ.className='grid';
    const qp=quick();
    const qslot=document.createElement('div'); qslot.className='slot';
    qslot.innerHTML=`<b>Quick — ${qp?qp.meta.label:'Empty'}</b><small>${qp?new Date(qp.meta.ts).toLocaleString():'—'}</small>`;
    qslot.onclick=()=>{ if(qp){ applyPayload(qp); closeOverlay(); } };
    gQ.appendChild(qslot);
    section('Quick Save', gQ);

    const gM=document.createElement('div'); gM.className='grid';
    saves().forEach((p,idx)=>{
      const slot=document.createElement('div'); slot.className='slot';
      const title=p?p.meta.label:'Empty';
      const meta=p?new Date(p.meta.ts).toLocaleString():'—';
      slot.innerHTML=`<b>Slot ${idx+1} — ${title}</b><small>${meta}</small>`;
      slot.onclick=()=>{ if(p){ applyPayload(p); closeOverlay(); } };
      gM.appendChild(slot);
    });
    section('Manual Saves', gM);

    showOverlay('Load Game', body);
  }

  function guardDirty(title, proceedLabel, onProceed){
    if(!state.dirty){ onProceed(); return; }
    showModal(title, 'You have unsaved progress. What do you want to do?', [
      {label:'Save First',kind:'primary',onClick:()=>{ closeModal(); openSave(); }},
      {label:proceedLabel,kind:'danger',onClick:()=>{ closeModal(); onProceed(); }},
      {label:'Cancel',kind:'primary',onClick:()=>closeModal()}
    ]);
  }

  function mainMenu(){
    const body=document.createElement('div');
    body.className='row';
    body.style.flexDirection='column';

    const title=document.createElement('div');
    title.style.fontSize='18px';
    title.style.fontWeight='900';
    title.style.marginBottom='10px';
    title.textContent = state.story.meta.title || 'VN Shell';
    body.appendChild(title);

    const startBtn=document.createElement('button');
    startBtn.className='btn btnPrimary';
    startBtn.textContent='Start / Chapter Select';
    startBtn.onclick=()=>{ closeOverlay(); chapterEpisodeSelect(); };

    const loadBtn=document.createElement('button');
    loadBtn.className='btn';
    loadBtn.textContent='Load';
    loadBtn.onclick=()=>{ closeOverlay(); openLoad(); };

    body.appendChild(startBtn);
    body.appendChild(loadBtn);

    showOverlay('Main Menu', body);
  }

  function pauseMenu(){
    const body=document.createElement('div');
    body.className='row';
    body.style.flexDirection='column';

    const resume=document.createElement('button');
    resume.className='btn btnPrimary';
    resume.textContent='Resume';
    resume.onclick=()=>closeOverlay();

    const save=document.createElement('button');
    save.className='btn';
    save.textContent='Save';
    save.onclick=()=>{ closeOverlay(); openSave(); };

    const load=document.createElement('button');
    load.className='btn';
    load.textContent='Load';
    load.onclick=()=>{ closeOverlay(); guardDirty('Load Game?','Load Without Saving',openLoad); };

    const chapters=document.createElement('button');
    chapters.className='btn';
    chapters.textContent='Chapter Select';
    chapters.onclick=()=>{ closeOverlay(); guardDirty('Go to Chapter Select?','Continue Without Saving',chapterEpisodeSelect); };

    const menu=document.createElement('button');
    menu.className='btn btnDanger';
    menu.textContent='Main Menu';
    menu.onclick=()=>{ closeOverlay(); guardDirty('Return to Main Menu?','Return Without Saving',mainMenu); };

    body.append(resume, save, load, chapters, menu);
    showOverlay('Menu', body);
  }

  function render(freshScene){
    clearChoices();

    const sceneArr = state.story.scenes[state.scene];
    if(!sceneArr){
      setSpeaker('System'); setText('Scene not found: ' + state.scene);
      return;
    }

    // Apply any leading commands at current index (supports multiple commands in a row)
    while(state.i < sceneArr.length){
      const node = sceneArr[state.i];
      if(node && node.cmd){
        if(node.cmd==='bg'){ setBg(node.src||''); }
        if(node.cmd==='show'){
          const pos = node.pos||'center';
          const src = node.src||'';
          setSprite(pos, src);
          if(node.name){ state.charMap[node.name] = { src, pos }; }
          // also set speaker highlight baseline
          state.lastSpeakerPos = pos;
        }
        if(node.cmd==='hide'){ setSprite(node.pos||'center', ''); }
        state.i += 1;
        continue;
      }
      break;
    }

    const node = sceneArr[state.i];
    if(!node){
      setSpeaker(''); setText('—');
      return;
    }

    if(node.say){
      const who = node.say.who || '';
      setSpeaker(who);
      setText(node.say.text || '');
      // Update lastSpeakerPos from speaker mapping (desktop dim/highlight)
      if(who && state.charMap[who] && state.charMap[who].pos){ state.lastSpeakerPos = state.charMap[who].pos; }
      // Mobile: swap center sprite to current speaker
      applyMobileSpeakerSprite(who);
      // dim based on last shown pos
      dimSprites(state.lastSpeakerPos || 'center');
      return;
    }

    if(node.choice){
      setSpeaker('');
      setText('');
      const p = document.createElement('div');
      p.className='text';
      p.style.minHeight='auto';
      p.textContent = node.choice.prompt || 'Choose:';
      el.choices.appendChild(p);

      node.choice.options.forEach(opt=>{
        const btn=document.createElement('button');
        btn.className='choiceBtn';
        btn.textContent=opt.text;
        btn.onclick=()=>{
          state.dirty = true;
          autosave('Choice');
          state.scene = opt.goto.scene;
          state.i = opt.goto.i || 0;
          render(true);
        };
        el.choices.appendChild(btn);
      });
      return;
    }

    if(node.end){
      setSpeaker('');
      setText('(END)');
      return;
    }

    setSpeaker('System');
    setText('Unknown node at ' + state.scene + ':' + state.i);
  }

  function canAdvance(){
    const arr = state.story.scenes[state.scene];
    const node = arr && arr[state.i];
    if(!node) return false;
    return !node.choice && !node.end;
  }

  function advance(){
    const arr = state.story.scenes[state.scene];
    const node = arr && arr[state.i];
    if(!node) return;

    if(node.say){
      state.dirty = true; // mark as progress
      state.i += 1;
      render(false);
      return;
    }
  }

  function init(){
    if(!state.story){
      document.body.innerHTML='<pre style="color:white;padding:20px">Missing data/story.js (window.VN_STORY).</pre>';
      return;
    }
    setBadge();
    addEventListener('resize', setBadge);
    addEventListener('orientationchange', setBadge);

    // default start position = episode entry
    const ch = state.story.chapters.find(c=>c.id===state.chapterId);
    const ep = ch.episodes.find(e=>e.id===state.episodeId);
    state.scene = ep.entry.scene;
    state.i = ep.entry.i||0;

    // Inputs
    el.dialogue.addEventListener('click',(e)=>{
      if((e.target && e.target.tagName||'').toLowerCase()==='button') return;
      if(el.choices.children.length>0) return;
      if(canAdvance()) advance();
    });

    addEventListener('keydown',(e)=>{
      if(e.repeat) return;
      if(e.code==='Space' || e.code==='Enter'){
        if(el.choices.children.length>0) return;
        if(canAdvance()) advance();
      }
      if(e.code==='Escape') pauseMenu();
    });

    el.btnMenu.onclick = pauseMenu;

    el.btnQS.onclick = ()=>{
      quickSave();
      showModal('Quick Save','Saved.',[{label:'OK',kind:'primary',onClick:()=>closeModal()}]);
    };

    el.btnQL.onclick = ()=>guardDirty('Quick Load?','Load Without Saving',quickLoad);

    // Warn on tab close
    addEventListener('beforeunload',(e)=>{
      if(!state.dirty) return;
      e.preventDefault();
      e.returnValue = '';
    });

    render(true);
    mainMenu();
  }

  init();
})();