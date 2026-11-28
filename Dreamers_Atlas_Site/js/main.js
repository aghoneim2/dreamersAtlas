/* The Dreamer's Atlas — no runtime dependencies or external services. */
(() => {
  'use strict';
  const $ = (q, root=document) => root.querySelector(q);
  const refs = {
    topbar: $('#topbar'), cover: $('#cover'), reading: $('#reading'),
    readingInner: $('#reading-inner'), foot: $('#reader-foot'), progress: $('#chapter-progress'),
    chapterStatus: $('#chapter-status'), atlas: $('#atlas-dialog'), atlasLocations: $('#atlas-locations'),
    unlock: $('#unlock-dialog'), unlockError: $('#unlock-error')
  };
  let story = null, current = -1, visited = new Set(), unlocked = false;
  const stopPositions = [[10,10],[38,24],[77,31],[85,51],[52,65],[22,75],[66,91]];
  const symbols = {star:'✦',cup:'☕',jellyfish:'◉',ring:'◇',flower:'❀',home:'⌂',letter:'✉'};

  function escapeHtml(value) {
    return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  }
  function markup(text) {
    // Only a deliberately small subset of Markdown is supported in our authored story data.
    let t = escapeHtml(text);
    t = t.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
    t = t.replace(/\*([^*]+)\*/g,'<em>$1</em>');
    return t;
  }
  function sceneHTML(ch, index) {
    const id = ch.id;
    const prose = ch.paragraphs.map((p,i) => {
      if (p.startsWith("*Editor's note")) {
        const note = p.replace(/^\*Editor's note:\s*/, '').replace(/\*$/, '');
        return `<details class="annotation"><summary>Editor's annotation</summary><p>${markup(note)}</p></details>`;
      }
      const impactful = p.length < 48 && (p.includes('you.') || p.includes('love you') || p.includes('Toward you.') || p==='Ten minutes.');
      return `<p class="${i===0&&!impactful?'first-paragraph ':''}${impactful?'impact':''}">${markup(p)}</p>`;
    }).join('');
    const next = index === story.chapters.length - 1 ? 'One Last Chapter' : story.chapters[index+1].title;
    return `<article class="chapter" data-scene="${escapeHtml(id)}" id="scene-${escapeHtml(id)}" aria-labelledby="title-${escapeHtml(id)}" hidden>
      <div class="chapter-hero" style="--scene-image:url('./assets/scenes/${escapeHtml(id)}.svg')">
        <div class="chapter-hero-inner"><span class="chapter-index">${escapeHtml(ch.number)}</span><h2 id="title-${escapeHtml(id)}">${escapeHtml(ch.title)}</h2><div class="chapter-date">${escapeHtml(ch.date)}</div><div class="chapter-scroll-note">SCROLL TO READ &nbsp; ↓</div></div>
      </div>
      <div class="chapter-prose"><div class="prose-topline"><span>The story so far</span></div>${prose}<div class="chapter-flourish" aria-hidden="true">✧</div></div>
      <nav class="chapter-footer" aria-label="Story navigation"><button class="back-button" data-back="${index-1}" type="button">← Previous</button><button class="next-button" data-go="${index+1}" type="button">${escapeHtml(next)} &nbsp; →</button></nav>
    </article>`;
  }
  function finaleHTML() {
    const lines = story.finale.map(t=>`<p>${markup(t)}</p>`).join('');
    return `<article class="chapter finale-chapter" id="scene-finale" data-scene="finale" aria-labelledby="finale-title" hidden>
      <div class="chapter-hero" style="--scene-image:url('./assets/scenes/finale.svg')">
        <div class="chapter-hero-inner">
          <span class="chapter-index">THE FINAL CHAPTER · VOLUME I</span>
          <h2 id="finale-title">One Last Chapter</h2>
          <div class="finale-asterisk" aria-hidden="true">✧</div>
          <div class="finale-lines">${lines}</div>
          <p class="finale-caption">THE REST OF THE STORY IS YOURS TO HOLD.</p>
          <p class="finale-end">From the first chapter to everything still ahead.</p>
        </div>
      </div>
      <nav class="chapter-footer" aria-label="Story navigation"><button type="button" class="back-button" data-back="${story.chapters.length-1}">← Return to the previous chapter</button></nav>
    </article>`;
  }
  function build() {
    refs.readingInner.innerHTML = story.chapters.map(sceneHTML).join('')+finaleHTML();
    const stops = [...story.chapters.map(c=>({number:c.number,title:c.title,legend:c.legend,icon:c.icon,id:c.id})),{number:'Final chapter',title:'One Last Chapter',legend:'The promise',icon:'letter',id:'finale'}];
    refs.atlasLocations.innerHTML = stops.map((c,i) => {
      const [x,y] = stopPositions[i];
      return `<button type="button" class="atlas-stop" data-go="${i}" style="left:${x}%;top:${y}%" aria-label="Open ${escapeHtml(c.number)}: ${escapeHtml(c.title)}"><span class="stop-icon" aria-hidden="true">${symbols[c.icon]}</span><span class="stop-number">${escapeHtml(c.number)}</span><span class="stop-title">${escapeHtml(c.title)}</span><span class="stop-label">${escapeHtml(c.legend)}</span></button>`;
    }).join('');
    refs.progress.innerHTML = stops.map((c,i)=>`<button type="button" class="progress-dot" data-go="${i}" aria-label="Go to ${escapeHtml(c.title)}" title="${escapeHtml(c.title)}"></button>`).join('');
  }
  function goCover() {
    current=-1;
    refs.cover.hidden=false;refs.reading.hidden=true;refs.foot.hidden=true;
    refs.topbar.classList.remove('solid');
    try { history.replaceState(null,'',location.pathname+location.search+'#cover'); } catch (_) { /* embedded previews may have no navigable origin */ }
    scrollTo({top:0,behavior:'instant'});
  }
  function showScene(index) {
    if (!story) return;
    if (index<0) {goCover();return;}
    if (index>story.chapters.length) return;
    if (refs.atlas.open) refs.atlas.close();
    current=index;visited.add(index);
    refs.cover.hidden=true;refs.reading.hidden=false;refs.foot.hidden=false;
    refs.topbar.classList.add('solid');
    for (const [i,article] of [...refs.readingInner.children].entries()) article.hidden=i!==index;
    refs.chapterStatus.textContent = index===story.chapters.length?'The final chapter':story.chapters[index].number;
    refs.progress.querySelectorAll('button').forEach((b,i)=>{
      b.classList.toggle('is-active',i===index);b.classList.toggle('is-done',visited.has(i)&&i!==index);
      if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
    });
    const hash = index===story.chapters.length?'finale':story.chapters[index].id;
    try { history.replaceState(null,'',location.pathname+location.search+'#'+hash); } catch (_) { /* embedded previews may have no navigable origin */ }
    scrollTo({top:0,behavior:'instant'});
    $('#main-content').focus({preventScroll:true});
  }
  function showAtlas() {if(story && !refs.atlas.open)refs.atlas.showModal()}
  function bind() {
    $('#begin-button').addEventListener('click',showAtlas);
    $('#atlas-open').addEventListener('click',showAtlas);
    $('#atlas-close').addEventListener('click',()=>refs.atlas.close());
    $('#atlas-continue').addEventListener('click',()=>showScene(0));
    $('#home-link').addEventListener('click',e=>{e.preventDefault();goCover()});
    document.body.addEventListener('click',e=>{
      const g=e.target.closest('[data-go]');
      if(g){showScene(Number(g.dataset.go));return;}
      const b=e.target.closest('[data-back]');
      if(b)showScene(Number(b.dataset.back));
    });
    refs.atlas.addEventListener('click',e=>{if(e.target===refs.atlas)refs.atlas.close()});
  }
  async function decrypt(cipher,passphrase) {
    const bytes = s=>Uint8Array.from(atob(s),v=>v.charCodeAt(0));
    const secret=await crypto.subtle.importKey('raw',new TextEncoder().encode(passphrase),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes(cipher.salt),iterations:cipher.iterations,hash:'SHA-256'},secret,{name:'AES-GCM',length:256},false,['decrypt']);
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(cipher.nonce)},key,bytes(cipher.data));
    return JSON.parse(new TextDecoder().decode(plain));
  }
  async function loadStory() {
    const response=await fetch('./site-config.json',{cache:'no-store'});
    if(!response.ok) throw new Error('Site configuration missing.');
    const config=await response.json();
    if(config.mode==='preview') {
      const r=await fetch('./content/story.json');if(!r.ok)throw new Error('Preview manuscript is missing.');
      story=await r.json();
      const ribbon=document.createElement('div');ribbon.className='preview-ribbon';ribbon.textContent='LOCAL MANUSCRIPT PREVIEW · NOT FOR PUBLIC DEPLOYMENT';document.body.appendChild(ribbon);
      unlocked=true;
    } else if(config.mode==='locked') {
      const r=await fetch('./content/story.encrypted.json');if(!r.ok)throw new Error('Encrypted manuscript is missing.');
      const encrypted=await r.json();
      refs.unlock.showModal();
      story=await new Promise(resolve=>{
        $('#unlock-form').addEventListener('submit',async event=>{
          event.preventDefault();refs.unlockError.textContent='';
          const password=$('#unlock-password').value;
          try{const loaded=await decrypt(encrypted,password);resolve(loaded);refs.unlock.close();$('#unlock-password').value='';}
          catch(err){refs.unlockError.textContent='That passphrase did not open this volume. Please try again.';}
        });
      });
      unlocked=true;
    } else throw new Error('Unrecognized site configuration.');
    build();
  }
  async function init() {
    bind();
    $('#begin-button').disabled=true;$('#atlas-open').disabled=true;
    try {
      await loadStory();
      $('#begin-button').disabled=false;$('#atlas-open').disabled=false;
      const fromHash=decodeURIComponent(location.hash.slice(1));
      const idx=story.chapters.findIndex(ch=>ch.id===fromHash);
      if(idx>=0)showScene(idx);else if(fromHash==='finale')showScene(story.chapters.length);
    } catch(error) {
      console.error(error);
      $('#begin-button').textContent='This volume could not be opened';
      $('#begin-button').disabled=true;
      alert('The story could not be loaded. If you opened index.html directly, please use a local web server as described in the README.');
    }
  }
  init();
})();
