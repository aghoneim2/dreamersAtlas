/* The Dreamer's Atlas — no runtime dependencies or external services. */
(() => {
  'use strict';
  const $ = (q, root=document) => root.querySelector(q);
  const refs = {
    topbar: $('#topbar'), cover: $('#cover'), reading: $('#reading'),
    readingInner: $('#reading-inner'), foot: $('#reader-foot'), progress: $('#chapter-progress'),
    chapterStatus: $('#chapter-status'), atlas: $('#atlas-dialog'), atlasLocations: $('#atlas-locations'),
  };
  let story = null, current = -1, visited = new Set();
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
    const mediaByParagraph = new Map();
    for (const item of (ch.media || [])) {
      if (!mediaByParagraph.has(item.after)) mediaByParagraph.set(item.after, []);
      mediaByParagraph.get(item.after).push(item);
    }
    function mediaHTML(item) {
      const src=escapeHtml(item.src), alt=escapeHtml(item.alt), caption=escapeHtml(item.caption);
      const label=item.kind==='message'?'A message kept':'A moment kept';
      return `<figure class="memory ${item.kind==='message'?'memory-message':'memory-photo'}">
        <span class="memory-kicker">✧ ${label} ✧</span>
        <button type="button" class="memory-open" data-memory-src="${src}" data-memory-alt="${alt}" aria-label="Enlarge memory: ${alt}">
          <img src="${src}" alt="${alt}" loading="lazy" decoding="async" />
          <span class="memory-expand" aria-hidden="true">View larger ↗</span>
        </button>
        <figcaption>${caption}</figcaption>
      </figure>`;
    }
    const prose = ch.sections ? [
      `<div class="observation-intro">${(ch.intro || []).map((p,i)=>`<p class="${i===0?'first-paragraph':''}">${markup(p)}</p>`).join('')}</div>`,
      ...ch.sections.map((s,i) => {
        const photo=s.photo;
        const src=escapeHtml(photo.src), alt=escapeHtml(photo.alt);
        const written=s.paragraphs.map(p=>`<p>${markup(p)}</p>`).join('');
        return `<section class="observation ${i===0?'observation-featured':''}" aria-labelledby="observation-${i+1}">
          <div class="observation-heading"><span class="observation-kicker">A MOMENT I WANT TO REMEMBER · ${String(i+1).padStart(2,'0')}</span><h3 id="observation-${i+1}">${escapeHtml(s.heading)}</h3></div>
          <div class="observation-layout">
            <figure class="observation-photo"><button type="button" class="memory-open" data-memory-src="${src}" data-memory-alt="${alt}" aria-label="Enlarge photograph: ${alt}"><img src="${src}" alt="${alt}" loading="lazy" decoding="async" /><span class="memory-expand" aria-hidden="true">View larger ↗</span></button></figure>
            <div class="observation-words">${written}</div>
          </div></section>`;
      })
    ].join('') : ch.paragraphs.map((p,i) => {
      let paragraph;
      if (p.startsWith("*Editor's note")) {
        const note = p.replace(/^\*Editor's note:\s*/, '').replace(/\*$/, '');
        paragraph=`<details class="annotation"><summary>Editor's annotation</summary><p>${markup(note)}</p></details>`;
      } else {
        const impactful = p.length < 48 && (p.includes('you.') || p.includes('love you') || p.includes('Toward you.') || p==='Ten minutes.');
        paragraph=`<p class="${i===0&&!impactful?'first-paragraph ':''}${impactful?'impact':''}">${markup(p)}</p>`;
      }
      return paragraph+(mediaByParagraph.get(i)||[]).map(mediaHTML).join('');
    }).join('');
    // The Prologue's approved illustration is intentionally shown uncropped, not as a background:
    // both people, their phones and the connecting golden thread remain visible on narrow phones.
    const prologueArtwork = id === 'prologue' ? `<figure class="prologue-illustration">
      <button type="button" class="memory-open" data-memory-src="./assets/scenes/prologue-texting.webp?v=2" data-memory-alt="A bearded man in a blue shirt and a woman wearing a burgundy hijab and green cardigan smile at their phones in separate cozy rooms, connected by a glowing golden thread." aria-label="Enlarge the illustration of our first messages">
        <img src="./assets/scenes/prologue-texting.webp?v=2" width="1448" height="1086" alt="A bearded man in a blue shirt and a woman wearing a burgundy hijab and green cardigan smile at their phones in separate cozy rooms, connected by a glowing golden thread." decoding="async" fetchpriority="high" />
        <span class="memory-expand" aria-hidden="true">View illustration ↗</span>
      </button>
      <figcaption>Two conversations. One improbable beginning.</figcaption>
    </figure>` : '';
    // Chapter I previously used its cafe scene only as a dimmed CSS background.
    // Present it as a readable, uncropped illustration as well, with optional enlargement.
    const cafeArtwork = id === 'cafe' ? `<figure class="cafe-illustration">
      <button type="button" class="memory-open" data-memory-src="./assets/scenes/cafe.svg?v=2" data-memory-alt="An atmospheric illustration inspired by Yaffa Cafe, with a warm interior, window, and two cups representing s'mores hot chocolate and Palestinian mint tea." aria-label="Enlarge the Yaffa Cafe illustration">
        <img src="./assets/scenes/cafe.svg?v=2" width="1600" height="900" alt="Illustrated recollection of Yaffa Cafe: a glowing window, cozy interior, and two cups." decoding="async" />
        <span class="memory-expand" aria-hidden="true">View illustration ↗</span>
      </button>
      <figcaption>Two cups. Ten minutes. A moment I never forgot.</figcaption>
    </figure>` : '';
    const next = index === story.chapters.length - 1 ? 'One Last Chapter' : story.chapters[index+1].title;
    return `<article class="chapter" data-scene="${escapeHtml(id)}" id="scene-${escapeHtml(id)}" aria-labelledby="title-${escapeHtml(id)}" hidden>
      <div class="chapter-hero ${id==='prologue'?'chapter-hero-prologue':''} ${id==='cafe'?'chapter-hero-cafe':''}" style="--scene-image:${id==='cafe'?'none':`url('./assets/scenes/${escapeHtml(id)}.svg')`}">
        <div class="chapter-hero-inner"><span class="chapter-index">${escapeHtml(ch.number)}</span><h2 id="title-${escapeHtml(id)}">${escapeHtml(ch.title)}</h2><div class="chapter-date">${escapeHtml(ch.date)}</div>${id==='prologue'||id==='cafe'?'':'<div class="chapter-scroll-note">SCROLL TO READ &nbsp; ↓</div>'}</div>
        ${prologueArtwork}
      </div>
      ${id==='cafe'?`<div class="cafe-artwork-panel">${cafeArtwork}<p class="cafe-scroll-note">SCROLL TO READ <span aria-hidden="true">↓</span></p></div>`:''}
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
    const memoryDialog = $('#memory-dialog');
    const memoryDialogImage = $('#memory-dialog-image');
    const memoryClose = $('#memory-close');
    memoryClose.addEventListener('click',()=>memoryDialog.close());
    memoryDialog.addEventListener('click',e=>{if(e.target===memoryDialog) memoryDialog.close()});
    document.body.addEventListener('click',e=>{
      const memory=e.target.closest('[data-memory-src]');
      if(memory){
        memoryDialogImage.src=memory.dataset.memorySrc;
        memoryDialogImage.alt=memory.dataset.memoryAlt;
        memoryDialog.showModal();
        return;
      }
      const g=e.target.closest('[data-go]');
      if(g){showScene(Number(g.dataset.go));return;}
      const b=e.target.closest('[data-back]');
      if(b)showScene(Number(b.dataset.back));
    });
    refs.atlas.addEventListener('click',e=>{if(e.target===refs.atlas)refs.atlas.close()});
  }
  async function loadStory() {
    const response = await fetch('./content/story.json', {cache:'no-store'});
    if (!response.ok) throw new Error('Story file missing.');
    story = await response.json();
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
