/* =====================================================================
   TOS V Study Lab — application shell (KTU AET301)
   Routes: home, m1..m5 (+ -lab, -practice, -parta), pyq, exam
   ===================================================================== */
(function () {
  'use strict';
  const T = window.TOS5, C = window.CONTENT, P = window.PROBLEMS, D = window.Draw;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const f = (x, d = 2) => T.fmt(x, d);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const view = () => $('#view');
  const store = {
    get(k, d) { try { const v = localStorage.getItem('tos5-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('tos5-' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };
  const progress = store.get('progress', {});
  const mark = (gen, solved) => { const p = progress[gen] || { tried: 0, solved: 0 }; p.tried++; if (solved) p.solved++; progress[gen] = p; store.set('progress', progress); };
  const reducedMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------ routing ------------------------------ */
  const routes = { home: renderHome, pyq: renderPYQ, exam: renderExam, codes: renderCodes };
  let pending = null;
  function route() {
    const hash = (location.hash || '#home').slice(1);
    const mm = hash.match(/^m([1-5])(?:-(learn|lab|practice|parta))?$/);
    $$('.nav a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + (mm ? 'm' + mm[1] : hash)));
    window.scrollTo(0, 0);
    if (mm) return renderModule(+mm[1], mm[2] || 'learn');
    (routes[hash] || renderHome)();
  }
  window.addEventListener('hashchange', route);

  /* ------------------------------ demos ------------------------------ */
  const demoBox = () => `<div class="demo"><div class="dstage"></div><div class="dbar"><button class="dplay" aria-label="Pause">❚❚</button><p class="dcap"></p><span class="ddots"></span></div></div>`;
  function mountDemo(card, key) {
    const b = D.DEMOS[key]; if (!b) { const x = $('.demo', card); if (x) x.remove(); return { pause() {}, resume() {} }; }
    let d; try { d = b(); } catch (e) { console.error(e); $('.demo', card).remove(); return { pause() {}, resume() {} }; }
    const stage = $('.dstage', card), cap = $('.dcap', card), dots = $('.ddots', card), btn = $('.dplay', card);
    dots.innerHTML = d.frames.map((_, k) => `<i data-k="${k}"></i>`).join('');
    let i = 0, timer = null, userPaused = false;
    const show = () => { const fr = d.frames[i]; stage.innerHTML = fr.svg(); cap.innerHTML = fr.cap || ''; $$('i', dots).forEach((x, k) => x.classList.toggle('on', k === i)); };
    const tick = () => { i = (i + 1) % d.frames.length; show(); };
    const start = () => { clearInterval(timer); if (d.frames.length > 1) timer = setInterval(tick, 5200); btn.textContent = '❚❚'; btn.setAttribute('aria-label', 'Pause'); };
    const stop = () => { clearInterval(timer); timer = null; btn.textContent = '▶'; btn.setAttribute('aria-label', 'Play'); };
    btn.addEventListener('click', () => { if (timer) { userPaused = true; stop(); } else { userPaused = false; tick(); start(); } });
    $$('i', dots).forEach((x) => x.addEventListener('click', () => { i = +x.dataset.k; show(); userPaused = true; stop(); }));
    stage.addEventListener('click', () => { tick(); userPaused = true; stop(); });
    show();
    return { pause() { clearInterval(timer); }, resume() { if (!userPaused && !reducedMotion()) start(); else stop(); } };
  }
  function observeDemos(host, sel, keyOf) {
    const mount = (c) => ($('.lesson', c) ? mountLesson(c, keyOf(c)) : mountDemo(c, keyOf(c)));
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((ents) => ents.forEach((e) => { const c = e.target; if (e.isIntersecting) { if (!c._demo) c._demo = mount(c); c._demo.resume(); } else if (c._demo) c._demo.pause(); }), { threshold: 0.25 }) : null;
    $$(sel, host).forEach((c) => { if (!$('.demo', c) && !$('.lesson', c)) return; if (io) io.observe(c); else c._demo = mount(c); });
  }

  /* ------------------------------ lesson player ------------------------------
     One sentence per beat, spoken slowly word by word while the 3-D model
     moves; the matching exam-note line lights up; formulas get a plain-word card. */
  const hasLesson = (k) => !!(window.LESSONS && window.LESSONS[k]);
  const lessonBox = (notes) => `<div class="lesson"><div class="ls-stage" title="Tap for the next sentence"></div>
      <div class="ls-narr"><span class="ls-n"></span><p class="ls-say" aria-live="polite"></p></div><div class="ls-eqh"></div>
      <div class="ls-ctl"><button class="ls-prev chev" aria-label="Previous sentence">‹</button><button class="ls-play" aria-label="Pause">❚❚</button><button class="ls-next chev" aria-label="Next sentence">›</button><div class="ls-bar"><i></i></div><span class="ls-dots"></span><button class="sp" title="Speed">1×</button></div></div>
      ${notes ? '<div class="ls-notes"><p class="ls-nk">Exam notes · the highlighted line matches the sentence above</p><ol></ol></div>' : ''}`;
  const sayHTML = (s) => { let key = false; return s.split(/\s+/).filter(Boolean).map((w, i) => { let k = key; if (w.startsWith('*')) { k = true; key = true; w = w.slice(1); } const m = w.match(/^(.*?)\*([^*]*)$/); if (m) { w = m[1] + m[2]; key = false; } return `<span class="w${k ? ' k' : ''}" style="--d:${i}">${w}</span>`; }).join(' '); };
  function mountLesson(card, key) {
    let L = window.LESSONS[key]; if (typeof L === 'function') L = L();
    const box = $('.lesson', card), stage = $('.ls-stage', box), say = $('.ls-say', box), num = $('.ls-n', box), eqh = $('.ls-eqh', box), bar = $('.ls-bar i', box), dots = $('.ls-dots', box), playB = $('.ls-play', box), spB = $('.sp', box);
    const notesOl = $('.ls-notes ol', card);
    const beats = L.beats, rm = reducedMotion();
    if (notesOl) { notesOl.innerHTML = L.notes.map((n, k) => `<li data-k="${k}"><span>${n}</span></li>`).join(''); $$('li', notesOl).forEach((li) => li.addEventListener('click', () => { const b = beats.findIndex((x) => x.note === +li.dataset.k); if (b >= 0) go(b, true); })); }
    dots.innerHTML = beats.map((_, k) => `<i data-k="${k}"></i>`).join('');
    const SPEEDS = [1, 0.75, 1.25]; let sp = 0;
    let i = 0, start = 0, playing = !rm, raf = null, visible = false, lastDraw = 0, total = 6000;
    const MOVE = 2400;
    const words = (s) => s.split(/\s+/).length;
    const draw = (now) => { const b = beats[i]; const el = now - start; const t = rm ? 1 : clamp01(el / (MOVE / SPEEDS[sp])); try { stage.innerHTML = window.ISO.subfix(b.draw(window.ISO.ease(t), el / 1000)); } catch (e) { console.error(key, i, e); } };
    const clamp01 = (x) => Math.max(0, Math.min(1, x));
    function show() {
      const b = beats[i];
      num.textContent = `${i + 1} / ${beats.length}`;
      say.innerHTML = sayHTML(b.say);
      eqh.innerHTML = b.eq ? `<div class="ls-eq"><p class="eqf">${b.eq.f}</p><dl class="eqp">${(b.eq.parts || []).map(([s, m]) => `<dt>${s}</dt><dd>${m}</dd>`).join('')}</dl>${b.eq.why ? `<p class="eqw">${b.eq.why}</p>` : ''}</div>` : '';
      $$('i', dots).forEach((d, k) => { d.className = k < i ? 'done' : k === i ? 'on' : ''; });
      if (notesOl) $$('li', notesOl).forEach((li) => li.classList.toggle('on', +li.dataset.k === b.note));
      total = Math.max(MOVE + 1800, words(b.say.replace(/<[^>]+>/g, '')) * 380 + 2600 + (b.eq ? 4000 : 0)) / SPEEDS[sp];
      start = performance.now(); lastDraw = 0; draw(start);
    }
    function go(k, user) { i = (k + beats.length) % beats.length; if (user && !rm) { playing = true; playB.textContent = '❚❚'; } show(); loop(); }
    function loop() {
      cancelAnimationFrame(raf);
      if (!visible) return;
      raf = requestAnimationFrame((now) => {
        const el = now - start;
        if (!rm && el < MOVE / SPEEDS[sp] + 60 && now - lastDraw > 32) { draw(now); lastDraw = now; }
        bar.style.width = `${Math.min(100, el / total * 100)}%`;
        if (playing && el >= total) { if (i < beats.length - 1) { i++; show(); } else { playing = false; playB.textContent = '↻'; playB.setAttribute('aria-label', 'Replay'); } }
        loop();
      });
    }
    $('.ls-prev', box).addEventListener('click', () => go(i - 1, true));
    $('.ls-next', box).addEventListener('click', () => go(i + 1, true));
    stage.addEventListener('click', () => go(i + 1, true));
    playB.addEventListener('click', () => { if (playB.textContent === '↻') { go(0, true); return; } playing = !playing; playB.textContent = playing ? '❚❚' : '▶'; playB.setAttribute('aria-label', playing ? 'Pause' : 'Play'); if (playing) { start = performance.now() - 0; } });
    spB.addEventListener('click', () => { sp = (sp + 1) % SPEEDS.length; spB.textContent = SPEEDS[sp] + '×'; show(); });
    $$('i', dots).forEach((d) => d.addEventListener('click', () => go(+d.dataset.k, true)));
    if (rm) { playB.textContent = '▶'; }
    show();
    return { pause() { visible = false; cancelAnimationFrame(raf); }, resume() { visible = true; loop(); }, go };
  }

  /* ------------------------------ HOME ------------------------------ */
  const TAG = { 1: 'Bolts and welds that hold steel together', 2: 'Ties that are pulled: yield, snap or tear out', 3: 'Columns that buckle, and the plates under them', 4: 'Beams that bend: plastic moment, shear, sag', 5: 'Timber beams, columns and flitched beams' };
  function renderHome() {
    view().innerHTML = `
      <section class="home-hero">
        <div class="hh-text">
          <p class="eyebrow">AET301 · Theory of Structures V</p>
          <h1>Design steel and timber <span class="grad">the IS code way</span>.</h1>
          <p class="lede">Every module works the same simple way:</p>
          <ol class="path">
            <li><span class="pi">1</span><b>Learn</b><small>each idea, animated</small></li>
            <li><span class="pi">2</span><b>Play</b><small>in the lab</small></li>
            <li><span class="pi">3</span><b>Solve</b><small>every KTU question, step by step</small></li>
          </ol>
          <div class="cta"><a class="btn primary big" href="#m1">Start with Module 1 →</a><button class="btn ghost big" data-tour>Show me around</button></div>
          <p class="small muted codes-line">Codes used exactly as permitted in the exam hall: <a href="#codes">IS 800:2007 · SP 6(1):1964 · IS 883:1994</a></p>
        </div>
        <div class="hh-viz"><div class="hero-card">${hasLesson('boltfail') ? lessonBox(false) : demoBox()}</div></div>
      </section>
      <section>
        <h2 class="sec-h">Choose a module</h2>
        <div class="mgrid">${C.MODULES.map((m) => { const solved = m.gens.reduce((t, g) => t + ((progress[g] || {}).solved || 0), 0); return `
          <article class="mcard" style="--i:${m.n}">
            <a class="mc-top" href="#m${m.n}"><span class="mc-n">0${m.n}</span>${m.n === 1 ? '<span class="mc-badge">Start here</span>' : ''}<h3>${m.name}</h3><p>${TAG[m.n]}</p></a>
            <p class="mc-k">Questions you will solve</p>
            <div class="qchips">${m.gens.map((g) => `<a class="qchip" href="#m${m.n}-practice" data-gen="${g}">${P[g].title}</a>`).join('')}</div>
            <div class="mc-actions"><a href="#m${m.n}">Learn</a><a href="#m${m.n}-lab">Lab</a><a href="#m${m.n}-practice">Practise</a><a href="#m${m.n}-parta">Theory Qs</a>${solved ? `<span class="mc-solved">✓ ${solved}</span>` : ''}</div>
          </article>`; }).join('')}</div>
      </section>`;
    $$('a[data-gen]', view()).forEach((a) => a.addEventListener('click', () => { pending = { gen: a.dataset.gen, preset: null }; }));
    $('[data-tour]', view()).addEventListener('click', startTour);
    const hc = $('.hero-card', view()); hc._demo = $('.lesson', hc) ? mountLesson(hc, 'boltfail') : mountDemo(hc, 'boltfail'); hc._demo.resume();
  }

  /* ------------------------------ MODULE ------------------------------ */
  function renderModule(n, tab) {
    const M = C.MODULES[n - 1];
    const tabs = [['learn', 'Learn'], ['lab', 'Lab'], ['practice', 'Practise'], ['parta', 'Theory questions']];
    view().innerHTML = `<section class="mhead"><p class="eyebrow">Module ${n} · ${M.co}</p><h1>${M.name}</h1><p class="muted">${M.syllabus}</p>
        <nav class="tabs" role="tablist">${tabs.map(([k, l]) => `<a role="tab" href="#m${n}-${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}">${l}</a>`).join('')}</nav></section>
      <section id="mbody"></section>`;
    const body = $('#mbody');
    if (tab === 'learn') renderLearn(M, body);
    if (tab === 'lab') renderLab(n, body);
    if (tab === 'practice') renderPractice(M, body);
    if (tab === 'parta') renderPartA(M, body);
  }
  function renderLearn(M, body) {
    body.innerHTML = `<div class="learn">${M.theory.map((s, i) => `
      <article class="tcard" data-demo="${s.demo || ''}">
        <h2><span class="idx">${M.n}.${i + 1}</span>${s.h}</h2>
        ${s.demo ? (hasLesson(s.demo) ? lessonBox(true) : demoBox()) : ''}
        ${s.kid ? `<p class="simple">${s.kid}</p>` : ''}
        <details class="exam"><summary>Full exam notes, code clauses & tables</summary><div class="tbody">${s.body}</div></details>
      </article>`).join('')}
      <div class="next-row"><a class="btn" href="#m${M.n}-lab">Try it in the lab</a><a class="btn primary" href="#m${M.n}-practice">Practise KTU questions</a><a class="btn" href="#m${M.n}-parta">Theory questions</a></div></div>`;
    observeDemos(body, '.tcard', (c) => c.dataset.demo);
  }

  /* ------------------------------ PART A ------------------------------ */
  function renderPartA(M, body) {
    body.innerHTML = `<div class="learn"><p class="muted">Every 4-mark question asked in the last six papers for this module. Watch the picture first: it is the sketch the examiner wants to see.</p>${M.partA.map((q, i) => `
      <article class="tcard pa" data-i="${i}" data-demo="${q.viz}">
        <p class="eyebrow">${q.src} · 4 marks</p>
        <h3>${q.q}</h3>
        ${hasLesson(q.viz) ? lessonBox(true) : demoBox()}
        <label class="sr" for="pa${M.n}-${i}">Your answer</label>
        <textarea id="pa${M.n}-${i}" rows="4" placeholder="Write your answer as you would in the exam (with a sketch on paper). Then reveal the model answer."></textarea>
        <div class="row wrap"><button class="btn" data-act="reveal">Reveal model answer</button><span class="kw muted small"></span></div>
        <div class="model" hidden>${q.a}</div>
      </article>`).join('')}</div>`;
    observeDemos(body, '.pa', (c) => c.dataset.demo);
    $$('.pa', body).forEach((card) => {
      const q = M.partA[+card.dataset.i];
      $('[data-act=reveal]', card).addEventListener('click', () => {
        $('.model', card).hidden = false;
        const t = $('textarea', card).value.toLowerCase();
        const hits = q.keys.filter((k) => t.includes(k.toLowerCase()));
        $('.kw', card).innerHTML = t.trim() ? `Key ideas you mentioned: <b>${hits.length}/${q.keys.length}</b>${hits.length < q.keys.length ? ` · missing: ${q.keys.filter((k) => !hits.includes(k)).join(', ')}` : ' · well covered'}` : 'Key ideas examiners look for: ' + q.keys.join(', ');
      });
    });
  }

  /* ------------------------------ PRACTICE ------------------------------ */
  function renderPractice(M, body) {
    const first = pending && M.gens.includes(pending.gen) ? pending : { gen: M.gens[0], preset: 0 };
    pending = null;
    body.innerHTML = `<div class="prac"><nav class="chips" aria-label="Question types">${M.gens.map((g) => { const pr = progress[g] || {}; return `<button class="chip${g === first.gen ? ' on' : ''}" data-gen="${g}">${P[g].title}${pr.solved ? ` <span class="tick">✓${pr.solved}</span>` : ''}</button>`; }).join('')}</nav><div id="pmain" class="pmain"></div></div>`;
    $$('.chip', body).forEach((b) => b.addEventListener('click', () => { $$('.chip', body).forEach((x) => x.classList.toggle('on', x === b)); mountProblem($('#pmain'), b.dataset.gen, 0); }));
    mountProblem($('#pmain'), first.gen, first.preset === null ? 0 : first.preset);
  }
  function mountProblem(host, gen, presetIdx, opts) {
    opts = opts || {};
    const def = P[gen];
    const preset = presetIdx !== null && presetIdx !== undefined && def.presets[presetIdx] ? def.presets[presetIdx] : null;
    let prob;
    try { prob = window.makeProblem(gen, preset ? preset.params : null); } catch (e) { console.error(e); prob = window.makeProblem(gen, def.presets[0].params); }
    window.__lastProb = prob;
    host.innerHTML = `<div class="qcard">
        <div class="qhead"><span class="qmeta">${def.method} · 8 marks${preset ? ' · <b>' + preset.label + '</b>' : ''}</span>
          ${opts.exam ? '' : `<span class="qtools">${def.presets.length ? `<label class="sr" for="pre-${gen}">Past paper numbers</label><select id="pre-${gen}" class="sm ghost"><option value="">Past papers</option>${def.presets.map((p, i) => `<option value="${i}" ${preset === p ? 'selected' : ''}>${p.label}</option>`).join('')}</select>` : ''}<button class="btn sm ghost" data-act="new" title="Same question, new numbers">↻ New numbers</button></span>`}</div>
        <p class="qtext">${prob.statement}</p>
        ${prob.data && prob.data.length ? `<div class="databox"><span class="db-k">Data used (from the permitted codes)</span>${prob.data.map(([k, v]) => `<span class="db-r">${k ? `<b>${k}</b> ` : ''}${v}</span>`).join('')}</div>` : ''}
        ${opts.exam ? '' : `<details class="approach"><summary><span class="ap-t">How to approach this question</span><span class="ap-s">Goal, strategy and why each step is needed</span></summary><div class="ap-body"></div></details>`}
        <div class="vizbox"><div class="vstage"></div></div>
        ${opts.exam ? '' : `<button class="btn primary big howbtn" type="button" data-act="solve">▶ Show me how, step by step</button>`}
        <form class="answers" novalidate><p class="atitle">Your answers</p>
          ${prob.answers.map((a, i) => `<div class="arow" data-i="${i}"><label for="${gen}-a${i}">${a.label}</label><div class="ain"><input id="${gen}-a${i}" class="num" type="text" inputmode="decimal" autocomplete="off" placeholder="?"><span class="unit">${a.unit}</span><span class="mark" aria-live="polite"></span></div></div>`).join('')}
          <button class="btn primary" type="submit">Check</button></form>
        <div class="feedback" aria-live="polite"></div></div>`;
    const card = $('.qcard', host);
    const firstVis = Object.assign({}, prob.steps[prob.steps.length - 1].vis);
    window.Stage.create($('.vstage', card), prob.scene).show(firstVis);
    if (!opts.exam) {
      $('[data-act=new]', card).addEventListener('click', () => mountProblem(host, gen, null));
      const sel = $('select', card); if (sel) sel.addEventListener('change', () => mountProblem(host, gen, sel.value === '' ? null : +sel.value));
      $('[data-act=solve]', card).addEventListener('click', () => window.Walk.open(prob));
      const ap = $('.approach', card);
      ap.addEventListener('toggle', () => { if (!ap.open || ap._done) return; ap._done = true; const steps = window.Walk.buildSteps(prob); $('.ap-body', ap).innerHTML = window.Walk.planHTML(prob, steps) + '<p class="small muted">Tap a step to watch it explained.</p>'; $$('[data-go]', ap).forEach((b) => b.addEventListener('click', () => window.Walk.open(prob, +b.dataset.go + 1))); });
    }
    $('form', card).addEventListener('submit', (e) => { e.preventDefault(); const res = checkAnswers(card, prob, opts.exam); if (opts.onCheck) opts.onCheck(res); });
    return prob;
  }

  /* ---------------- answer checking ---------------- */
  const parseNum = (s) => { const v = parseFloat(String(s).replace(/[,\s]/g, '').replace(/[−–]/g, '-')); return isFinite(v) ? v : null; };
  function judge(a, user) {
    if (user === null) return { status: 'empty' };
    const targets = [a.value].concat(a.alt || []);
    const ok = (u, t) => Math.abs(u - t) <= Math.max(a.tolAbs, a.tolRel * Math.abs(t));
    if (targets.some((t) => ok(user, t))) return { status: 'ok' };
    return { status: 'wrong', ratio: Math.abs(a.value) > 1e-9 ? user / a.value : null };
  }
  function diagnose(r) {
    if (r === null || !isFinite(r)) return '';
    const near = (x) => Math.abs(r - x) < 0.02 * x;
    if (near(1.5) || near(1 / 1.5)) return 'Off by <b>1.5</b>: did you forget (or apply twice) the load factor γ<sub>f</sub> = 1.5 between working and factored load?';
    if (near(1.1) || near(1 / 1.1)) return 'Off by <b>1.1</b>: check γ<sub>m0</sub> = 1.10 (yielding, buckling).';
    if (near(1.25) || near(0.8)) return 'Off by <b>1.25</b>: check γ<sub>m1</sub>/γ<sub>mb</sub>/γ<sub>mw</sub> = 1.25.';
    if (near(Math.sqrt(3)) || near(1 / Math.sqrt(3))) return 'Off by <b>√3</b>: shear strength is f/√3 (bolts, welds, block shear shear-planes, web shear).';
    if (near(0.7) || near(1 / 0.7)) return 'Off by <b>0.7</b>: the fillet weld throat is 0.7 × size.';
    if (near(0.9) || near(1 / 0.9)) return 'Off by <b>0.9</b>: net rupture uses 0.9 A<sub>n</sub> f<sub>u</sub>/γ<sub>m1</sub>.';
    if (near(2) || near(0.5)) return 'Off by <b>2</b>: single vs double shear, or one weld instead of two?';
    if (near(0.78) || near(1 / 0.78)) return 'Off by <b>0.78</b>: bolt shear uses the net tensile area A<sub>nb</sub> = 0.78 πd²/4 when threads are in the shear plane.';
    if (near(1.2) || near(1 / 1.2)) return 'Off by <b>1.2</b>: 1.2 Z<sub>e</sub>f<sub>y</sub>/γ<sub>m0</sub> limit, or 5/6 for the outside location?';
    if (near(1000) || near(0.001) || near(10) || near(0.1)) return 'Off by a power of 10: check units (N vs kN, mm vs m, mm³ vs ×10³ mm³).';
    return '';
  }
  function checkAnswers(card, prob, exam) {
    const fb = $('.feedback', card); fb.innerHTML = '';
    let ok = 0, firstWrong = null;
    prob.answers.forEach((a, i) => {
      const row = $(`.arow[data-i="${i}"]`, card), inp = $('input', row), mk = $('.mark', row);
      const r = judge(a, parseNum(inp.value));
      row.classList.remove('ok', 'bad');
      if (r.status === 'ok') { ok++; row.classList.add('ok'); mk.textContent = '✔'; }
      else if (r.status === 'empty') mk.textContent = '';
      else { row.classList.add('bad'); mk.textContent = '✘'; if (!firstWrong) firstWrong = { a, r }; }
    });
    const total = prob.answers.length;
    mark(prob.id, ok === total);
    fb.appendChild(h(`<div class="score ${ok === total ? 'good' : 'bad'}"><b>${ok}/${total}</b> correct${ok === total ? '. This is exactly what the examiner expects.' : '. Fix the red ones, or watch the solution.'}</div>`));
    if (firstWrong) {
      const { a, r } = firstWrong; const diag = diagnose(r.ratio);
      const under = r.ratio !== null && r.ratio < 1;
      const isCap = /strength|value|capacity|T<sub>d|P<sub>d|M<sub>d|V<sub>d|F<sub>|safe load|Strength|efficien/i.test(a.label);
      const isDemand = /required|needed|M<sub>u|V<sub>u|moment|area|Number|Bolts|length|size|Z/i.test(a.label);
      let title = 'Check this value', text = `Your value is ${Math.round((r.ratio || 0) * 100)}% of the correct one.`;
      if (isCap) { title = under ? 'Safe but wasteful' : 'Unsafe: you over-estimated the strength'; text = under ? 'You under-estimated the capacity: the member or joint would be bigger and costlier than needed.' : `You claim ${Math.round(r.ratio * 100)}% of the real capacity. A design based on it would be loaded beyond what it can really carry.`; }
      else if (isDemand) { title = under ? 'Unsafe: too little provided' : 'Safe but uneconomical'; text = under ? `Only ${Math.round(r.ratio * 100)}% of what is required. Built like this, the bolts, welds or section would be overstressed.` : 'More than required: safe, but it wastes steel or timber.'; }
      const box = h(`<div class="cons"><h4>${title}</h4><p>${a.label}: ${text}</p>${diag ? `<p class="diag">${diag}</p>` : ''}${exam ? '' : '<button class="btn sm" data-act="how2">▶ Show me how</button>'}</div>`);
      fb.appendChild(box);
      const b2 = $('[data-act=how2]', box); if (b2) b2.addEventListener('click', () => window.Walk.open(prob));
    } else if (ok === total) fb.appendChild(h('<div class="cons good"><h4>Safe and economical</h4><p>Every check passes with the numbers the code expects.</p></div>'));
    return { ok, total };
  }

  /* ------------------------------ LABS ------------------------------ */
  const slider = (id, label, min, max, step, val, unit) => `<div class="sl"><label for="${id}">${label} <output id="${id}-o">${val}</output> ${unit}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
  const valOf = (body, id) => +$('#' + id, body).value;
  function bindSliders(body, ids, fn) { ids.forEach((id) => { const i = $('#' + id, body); i.addEventListener('input', () => { $('#' + id + '-o', body).textContent = i.value; fn(); }); }); fn(); }
  function seg(name, opts, on) { return `<div class="seg" role="radiogroup" aria-label="${name}">${opts.map(([k, l]) => `<button data-${name}="${k}" class="${k === on ? 'on' : ''}">${l}</button>`).join('')}</div>`; }
  function bindSeg(body, name, fn) { $$(`[data-${name}]`, body).forEach((b) => b.addEventListener('click', () => { $$(`[data-${name}]`, body).forEach((x) => x.classList.toggle('on', x === b)); fn(b.getAttribute('data-' + name)); })); }
  function missions(body, list) {
    const ctl = $('.lab-ctl', body); const box = h('<div class="mission" aria-live="polite"></div>'); ctl.prepend(box);
    let i = 0, done = false;
    const dots = () => `<span class="m-dots">${list.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"></i>`).join('')}</span>`;
    const target = (m) => { $$('.pulse-target', body).forEach((x) => x.classList.remove('pulse-target')); const t = m && m.el && $(m.el, body); if (t) (t.closest('.sl') || t).classList.add('pulse-target'); };
    const render = () => {
      done = false;
      if (i >= list.length) { target(null); box.className = 'mission all'; box.innerHTML = `<div class="m-head"><span class="m-k">All missions complete</span>${dots()}</div><p class="m-do">Now play freely: every number and picture updates live.</p><button class="btn sm ghost" data-m="again">Do them again</button>`; $('[data-m=again]', box).addEventListener('click', () => { i = 0; render(); }); return; }
      const m = list[i]; box.className = 'mission';
      box.innerHTML = `<div class="m-head"><span class="m-k">Mission ${i + 1} of ${list.length}</span>${dots()}</div><p class="m-do">${m.do}</p>${m.look ? `<p class="m-look">Watch: ${m.look}</p>` : ''}${m.manual ? '<button class="btn sm primary" data-m="ok">I have looked</button>' : ''}`;
      target(m); if (m.manual) $('[data-m=ok]', box).addEventListener('click', win); setTimeout(check, 30);
    };
    function win() { if (done) return; done = true; const m = list[i]; target(null); box.className = 'mission won'; box.innerHTML = `<div class="m-head"><span class="m-k">✓ Mission ${i + 1} done</span>${dots()}</div><p class="m-why"><b>What happened, and why:</b> ${m.why}</p><button class="btn sm primary" data-m="next">${i === list.length - 1 ? 'Finish' : 'Next mission →'}</button>`; $('[data-m=next]', box).addEventListener('click', () => { i++; render(); }); }
    function check() { if (done || i >= list.length) return; const m = list[i]; if (!m.manual && m.check()) win(); }
    body.addEventListener('input', () => setTimeout(check, 60));
    body.addEventListener('click', (e) => { if (!box.contains(e.target)) setTimeout(check, 120); });
    render();
  }
  const ro = (label, val, sub, cls) => `<div class="ro ${cls || ''}"><span>${label}</span><b>${val}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const meter = (label, frac, msg, good) => `<div class="ro meter ${good ? 'good' : 'bad'}"><span>${label}</span><div class="bar"><i style="width:${Math.max(2, Math.min(100, frac * 100))}%"></i></div><small>${msg}</small></div>`;
  const bars = (items) => { const mx = Math.max(...items.map((x) => x[1])); const mn = Math.min(...items.map((x) => x[1])); return `<div class="card mbars">${items.map(([l, v]) => `<div class="mb ${v === mn ? 'gov' : ''}"><span>${l}</span><div class="barw"><i style="width:${v / mx * 100}%"></i></div><b>${f(v, 1)} kN</b></div>`).join('')}<p class="small muted">The shortest bar governs (highlighted).</p></div>`; };

  function renderLab(n, body) { [lab1, lab2, lab3, lab4, lab5][n - 1](body); }
  function lab1(body) {
    body.innerHTML = `<div class="lab"><div class="lab-ctl card"><h3>Bolt value playground</h3>
      ${slider('b1d', 'Bolt diameter d', 12, 24, 2, 20, 'mm')}${slider('b1t', 'Thinner plate t', 6, 20, 1, 8, 'mm')}${slider('b1e', 'End distance e', 20, 70, 1, 35, 'mm')}${slider('b1p', 'Pitch p', 30, 120, 5, 50, 'mm')}
      ${seg('gr', [['4.6', 'Grade 4.6'], ['5.6', '5.6'], ['8.8', '8.8']], '4.6')}${seg('sh', [['1', 'Single shear (lap)'], ['2', 'Double shear (double cover)']], '1')}</div>
      <div class="lab-out"><div id="b1v" class="vizbox"></div><div id="b1r" class="readouts"></div></div></div>
      <p class="small muted">IS 800:2007 cl 10.3.3 and 10.3.4; threads assumed in every shear plane; f<sub>u</sub> of plate 410 N/mm².</p>`;
    let gr = '4.6', sh = 1;
    const run = () => {
      const d = valOf(body, 'b1d'), t = valOf(body, 'b1t'), e = valOf(body, 'b1e'), p = valOf(body, 'b1p');
      const b = T.boltStrength({ d, grade: gr, t, e, p, nn: sh });
      const d0 = b.d0, eMin = 1.5 * d0, pMin = 2.5 * d;
      $('#b1v', body).innerHTML = window.Stage.draw({ kind: 'lap', b: 2 * e + 60, t1: t, t2: t + 2, d, m: 2, rows: 2, e, p, P: 2 * 2 * b.value }, { hl: b.Vdpb < b.Vdsb ? 'bearing' : 'shear', dims: true });
      $('#b1r', body).innerHTML = ro('Shear V<sub>dsb</sub>', f(b.Vdsb) + ' kN', `${sh === 2 ? 'double' : 'single'} shear, f<sub>ub</sub> = ${b.fub}`) + ro('k<sub>b</sub>', f(b.kb, 3), `e/3d₀ ${f(b.kbParts.e, 2)} · p/3d₀−¼ ${f(b.kbParts.p, 2)} · f<sub>ub</sub>/f<sub>u</sub> ${f(b.kbParts.f, 2)}`) + ro('Bearing V<sub>dpb</sub>', f(b.Vdpb) + ' kN') + ro('Bolt value', f(b.value) + ' kN', b.Vdpb < b.Vdsb ? 'bearing governs' : 'shear governs', 'hl')
        + meter(`Spacing check: e ≥ 1.5d₀ = ${f(eMin, 1)}, p ≥ 2.5d = ${f(pMin, 1)}`, Math.min(e / eMin, p / pMin) / 1.6, e < eMin || p < pMin ? 'Too close: IS 800 cl 10.2 not satisfied.' : 'OK', e >= eMin && p >= pMin);
    };
    bindSeg(body, 'gr', (v) => { gr = v; run(); }); bindSeg(body, 'sh', (v) => { sh = +v; run(); });
    bindSliders(body, ['b1d', 'b1t', 'b1e', 'b1p'], run);
    missions(body, [
      { do: 'Drag the plate thickness <b>t</b> down to 6 mm.', el: '#b1t', look: 'which strength governs.', check: () => valOf(body, 'b1t') <= 6, why: 'Bearing is proportional to t, so a thin plate makes bearing govern: the bolt would crush the plate before it shears.' },
      { do: 'Switch to <b>Double shear</b>.', el: '[data-sh="2"]', check: () => sh === 2, why: 'Two shear planes double V<sub>dsb</sub>. That is why double cover butt joints need about half the bolts of a lap joint.' },
      { do: 'Pull the <b>end distance e</b> below 1.5d₀.', el: '#b1e', check: () => valOf(body, 'b1e') < 1.5 * T.holeDia(valOf(body, 'b1d')), why: 'k<sub>b</sub> = e/3d₀ drops, so the bearing strength falls, and the code limit is broken: the plate end could split out.' },
    ]);
  }
  function lab2(body) {
    const opts = ['ISA 75×50×6', 'ISA 75×75×6', 'ISA 90×60×6', 'ISA 90×60×8', 'ISA 100×65×8', 'ISA 100×75×8', 'ISA 100×100×8'];
    body.innerHTML = `<div class="lab"><div class="lab-ctl card"><h3>Angle tie: three ways to fail</h3>
      <label for="l2a">Angle (long leg connected)</label><select id="l2a">${opts.map((o) => `<option ${o === 'ISA 90×60×6' ? 'selected' : ''}>${o}</option>`).join('')}</select>
      ${slider('l2n', 'Number of bolts n', 2, 8, 1, 3, '')}${slider('l2p', 'Pitch p', 40, 80, 5, 50, 'mm')}${slider('l2d', 'Bolt d', 16, 20, 4, 16, 'mm')}</div>
      <div class="lab-out"><div id="l2v" class="vizbox"></div><div id="l2b"></div><div id="l2r" class="readouts"></div></div></div>`;
    const run = () => {
      const ang = T.findAngle($('#l2a', body).value), n = valOf(body, 'l2n'), p = valOf(body, 'l2p'), d = valOf(body, 'l2d');
      const e = T.detailing(d).e;
      const k = T.angleBolted({ angle: ang, d, n, e, p });
      $('#l2v', body).innerHTML = window.Stage.draw({ kind: 'angleT', a: ang.a, b: ang.b, t: ang.t, n, e, p, g: k.g, d, name: ang.name, T: k.Td }, { lag: true, block: k.Td === k.Tdb });
      $('#l2b', body).innerHTML = bars([['Yielding T<sub>dg</sub>', k.tdg], ['Rupture T<sub>dn</sub>', k.tdn], ['Block shear T<sub>db</sub>', k.Tdb]]);
      $('#l2r', body).innerHTML = ro('Shear lag factor β', f(k.beta, 3), `L<sub>c</sub> = ${f(k.Lc, 0)} mm`) + ro('Design strength', f(k.Td) + ' kN', k.gov, 'hl');
    };
    $('#l2a', body).addEventListener('change', run);
    bindSliders(body, ['l2n', 'l2p', 'l2d'], run);
    missions(body, [
      { do: 'Increase the <b>number of bolts</b> to 6 or more.', el: '#l2n', look: 'β and the rupture bar.', check: () => valOf(body, 'l2n') >= 6, why: 'A longer connection (bigger L<sub>c</sub>) lets the load spread into the outstanding leg: β grows and shear lag reduces, so T<sub>dn</sub> rises.' },
      { do: 'Choose <b>ISA 100×100×8</b>.', el: '#l2a', check: () => $('#l2a', body).value === 'ISA 100×100×8', why: 'More area raises every bar. In design you choose the lightest angle whose smallest bar is still above the load.' },
      { do: 'Drop the bolts to <b>2</b>.', el: '#l2n', check: () => valOf(body, 'l2n') === 2, why: 'With only 2 bolts the connection is short: block shear and shear lag hit hardest. IS 800 wants at least 2 bolts.' },
    ]);
  }
  function lab3(body) {
    const secs = T.SECTIONS.ISHB.concat(T.SECTIONS.ISMB.slice(4, 10));
    body.innerHTML = `<div class="lab"><div class="lab-ctl card"><h3>Column buckling lab</h3>
      <label for="l3s">Section</label><select id="l3s">${secs.map((s, i) => `<option value="${i}" ${s.name === 'ISHB 300' && s.w === 58.8 ? 'selected' : ''}>${s.name} @ ${s.w} kg/m</option>`).join('')}</select>
      ${slider('l3L', 'Length L', 2, 10, 0.5, 4, 'm')}${seg('en', [['fixed-fixed', 'Fixed–fixed'], ['fixed-pinned', 'Fixed–hinged'], ['pinned-pinned', 'Hinged–hinged']], 'pinned-pinned')}</div>
      <div class="lab-out"><div id="l3v" class="vizbox"></div><div id="l3c" class="vizbox"></div><div id="l3r" class="readouts"></div></div></div>`;
    let en = 'pinned-pinned';
    const run = () => {
      const s = secs[+$('#l3s', body).value], L = valOf(body, 'l3L');
      const r = T.columnCapacity({ sec: s, L, ends: en });
      $('#l3v', body).innerHTML = window.Stage.draw({ kind: 'column', L, ends: en, K: r.K, sec: s }, { buckle: true });
      const gv = r.gov === 'y' ? r.yy : r.zz, cls = r.gov === 'y' ? r.cls.y : r.cls.z;
      const X = (l) => 60 + l * 3.6, Y = (q) => 270 - q * 1.05;
      let d = ''; for (let l = 1; l <= 200; l += 2) d += (l === 1 ? 'M' : ' L') + X(l).toFixed(1) + ' ' + Y(T.fcd(l, cls).fcd).toFixed(1);
      $('#l3c', body).innerHTML = D.svg(`<line x1="60" y1="270" x2="800" y2="270" class="axisl"/><line x1="60" y1="270" x2="60" y2="20" class="axisl"/><path d="${d}" class="defl"/><circle cx="${X(Math.min(200, gv.KLr))}" cy="${Y(r.fcd)}" r="8" class="dotpt a-pulse"/>${D.tx(X(Math.min(200, gv.KLr)) + 14, Y(r.fcd) - 10, `KL/r = ${f(gv.KLr, 1)}, f<tspan baseline-shift="sub" font-size="9">cd</tspan> = ${f(r.fcd, 1)}`, 'lbl acc-t', 'start')}${D.tx(800, 290, 'KL/r', 'dimt', 'end')}${D.tx(54, 28, 'f<tspan baseline-shift="sub" font-size="9">cd</tspan>', 'dimt', 'end')}${D.tx(780, 40, 'buckling curve ' + cls, 'dimt', 'end')}`);
      $('#l3r', body).innerHTML = ro('KL', f(r.KL, 0) + ' mm', `K = ${r.K}`) + ro('KL/r<sub>y</sub>', f(r.yy.KLr, 1), `curve ${r.cls.y}`) + ro('f<sub>cd</sub>', f(r.fcd, 1) + ' N/mm²') + ro('P<sub>d</sub>', f(r.Pd, 0) + ' kN', '', 'hl') + meter('KL/r ≤ 180 (Table 3)', gv.KLr / 180, gv.KLr > 180 ? 'Too slender for a column carrying gravity loads.' : 'OK', gv.KLr <= 180);
    };
    $('#l3s', body).addEventListener('change', run); bindSeg(body, 'en', (v) => { en = v; run(); });
    bindSliders(body, ['l3L'], run);
    missions(body, [
      { do: 'Switch the ends to <b>Fixed–fixed</b>.', el: '[data-en="fixed-fixed"]', look: 'P<sub>d</sub>.', check: () => en === 'fixed-fixed', why: 'Fixing the ends shortens the buckling length to 0.65L, so KL/r falls and f<sub>cd</sub> rises.' },
      { do: 'Make the column <b>10 m</b> long.', el: '#l3L', check: () => valOf(body, 'l3L') >= 10, why: 'Capacity falls quickly with length: buckling stress drops roughly with (KL/r)². Long columns need built-up sections with bigger r.' },
      { do: 'Pick an <b>ISMB</b> section of similar weight.', el: '#l3s', check: () => secs[+$('#l3s', body).value].name.startsWith('ISMB'), why: 'An ISMB has narrow flanges, so r<sub>y</sub> is small (about 28 mm vs 52 mm for ISHB). Beams make poor columns: use ISHB for columns.' },
    ]);
  }
  function lab4(body) {
    body.innerHTML = `<div class="lab"><div class="lab-ctl card"><h3>Beam design lab</h3>
      ${slider('l4L', 'Span L', 3, 8, 0.5, 5, 'm')}${slider('l4w', 'Service UDL w', 5, 60, 1, 40, 'kN/m')}
      <label for="l4s">Section</label><select id="l4s">${T.SECTIONS.ISMB.map((s, i) => `<option value="${i}" ${s.name === 'ISMB 350' ? 'selected' : ''}>${s.name} (${s.w} kg/m)</option>`).join('')}</select>
      <button class="btn" id="l4auto">Pick the lightest that works</button></div>
      <div class="lab-out"><div id="l4v" class="vizbox"></div><div id="l4r" class="readouts"></div></div></div>`;
    const run = () => {
      const L = valOf(body, 'l4L'), w = valOf(body, 'l4w'), s = T.SECTIONS.ISMB[+$('#l4s', body).value];
      const wu = 1.5 * w, Mu = wu * L * L / 8, Vu = wu * L / 2;
      const k = T.beamCheck(s, { V: Vu, wServ: w, L });
      $('#l4v', body).innerHTML = window.Stage.draw({ kind: 'beam', L, wu, sec: s }, { load: true, defl: true, stress: true });
      $('#l4r', body).innerHTML = meter(`Moment: M<sub>u</sub> = ${f(Mu, 1)} vs M<sub>d</sub> = ${f(k.Md, 1)} kN·m`, Mu / k.Md, Mu > k.Md ? 'Section too weak in bending.' : `uses ${Math.round(Mu / k.Md * 100)}%`, Mu <= k.Md)
        + meter(`Shear: V<sub>u</sub> = ${f(Vu, 1)} vs 0.6V<sub>d</sub> = ${f(0.6 * k.Vd, 1)} kN`, Vu / (0.6 * k.Vd), Vu > 0.6 * k.Vd ? 'High shear: moment capacity reduces.' : 'Low shear', Vu <= 0.6 * k.Vd)
        + meter(`Deflection: ${f(k.defl, 1)} vs L/300 = ${f(k.dlim, 1)} mm`, k.defl / k.dlim, k.defl > k.dlim ? 'Too flexible: choose a deeper section.' : 'OK', k.defl <= k.dlim);
    };
    $('#l4s', body).addEventListener('change', run);
    $('#l4auto', body).addEventListener('click', () => { body._auto = true; const L = valOf(body, 'l4L'), w = valOf(body, 'l4w'); const r = T.designBeam({ L, wu: 1.5 * w, wServ: w }); if (r.chosen) { $('#l4s', body).value = T.SECTIONS.ISMB.indexOf(r.chosen.s); run(); } });
    bindSliders(body, ['l4L', 'l4w'], run);
    missions(body, [
      { do: 'Press <b>Pick the lightest that works</b>.', el: '#l4auto', check: () => body._auto && $$('#l4r .meter.bad', body).length === 0, why: 'All three bars are green with the lightest ISMB: strength (M), shear (V) and stiffness (δ) are all satisfied. That is the design.' },
      { do: 'Increase the <b>span</b> to 8 m.', el: '#l4L', check: () => valOf(body, 'l4L') >= 8, why: 'Moment grows with L² but deflection with L⁴: long beams are usually governed by deflection, not strength.' },
    ]);
  }
  function lab5(body) {
    body.innerHTML = `<div class="lab"><div class="lab-ctl card"><h3>Timber column lab (IS 883)</h3>
      <label for="l5s">Species</label><select id="l5s"><option value="deodar">Deodar</option><option value="teak">Teak</option><option value="sal">Sal</option><option value="B">Group B</option><option value="C">Group C</option></select>
      ${slider('l5L', 'Effective length S', 1, 8, 0.25, 3, 'm')}${slider('l5d', 'Side d (square)', 100, 400, 10, 200, 'mm')}${seg('loc', [['inside', 'Inside'], ['outside', 'Outside (× 5/6)'], ['wet', 'Wet (× 2/3)']], 'inside')}</div>
      <div class="lab-out"><div id="l5v" class="vizbox"></div><div id="l5r" class="readouts"></div></div></div>`;
    let loc = 'inside';
    const run = () => {
      const sp = $('#l5s', body).value, tb = T.TIMBER[sp], S = valOf(body, 'l5L'), d = valOf(body, 'l5d');
      const fcp = tb.fcp[T.LOC[loc]], K8 = 0.584 * Math.sqrt(tb.E / fcp), sd = S * 1000 / d;
      const fc = sd <= 11 ? fcp : sd <= K8 ? fcp * (1 - (1 / 3) * (sd / K8) ** 4) : 0.329 * tb.E / (sd * sd);
      $('#l5v', body).innerHTML = window.Stage.draw({ kind: 'tcol', Le: S, d, sd, K8, fcp, E: tb.E }, { chart: true });
      $('#l5r', body).innerHTML = ro('f<sub>c∥</sub>', f(fcp, 2) + ' N/mm²', tb.src) + ro('K₈', f(K8, 2)) + ro('S/d', f(sd, 1), sd <= 11 ? 'short' : sd <= K8 ? 'intermediate' : 'long') + ro('Safe load', f(fc * d * d / 1000, 0) + ' kN', `f<sub>c</sub> = ${f(fc, 2)} N/mm²`, 'hl') + meter('S/d ≤ 50', sd / 50, sd > 50 ? 'Not allowed (cl 7.6.1.4).' : 'OK', sd <= 50);
    };
    $('#l5s', body).addEventListener('change', run); bindSeg(body, 'loc', (v) => { loc = v; run(); });
    bindSliders(body, ['l5L', 'l5d'], run);
    missions(body, [
      { do: 'Make the column <b>long</b>: drag S up until S/d passes K₈.', el: '#l5L', check: () => { const t = $('#l5r', body).textContent; return /long/.test(t); }, why: 'Beyond K₈ the column buckles elastically: f<sub>c</sub> = 0.329E/(S/d)², so stiffness E, not strength, controls.' },
      { do: 'Switch to <b>Outside</b> location.', el: '[data-loc="outside"]', check: () => loc === 'outside', why: 'Exposed timber is weaker: permissible stresses are multiplied by 5/6 (2/3 when wet).' },
    ]);
  }

  /* ------------------------------ PYQ ------------------------------ */
  function renderPYQ() {
    const papers = C.PAPERS;
    const rows = C.FAMILIES.map((fa) => {
      const cells = papers.map((p) => fa[p.id] ? `<td class="hit">${fa[p.id]}</td>` : '<td class="miss">—</td>').join('');
      const n = papers.filter((p) => fa[p.id]).length;
      const go = fa.gen ? `<a class="mini" href="#m${fa.m}-practice" data-gen="${fa.gen}" data-preset="0">Practise</a>` : `<a class="mini" href="#m${fa.m}-parta">Revise</a>`;
      return `<tr><td><span class="pill p${fa.part}">${fa.part}</span></td><td>M${fa.m}</td><td class="fam">${fa.name}</td>${cells}<td><span class="freq ${n >= 5 ? 'f3' : n >= 3 ? 'f2' : ''}">${n}/6</span></td><td>${go}</td></tr>`;
    }).join('');
    view().innerHTML = `<section class="mhead"><p class="eyebrow">Previous year questions</p><h1>Past papers</h1><p class="muted">All six AET301 papers so far: Dec 2023 to May 2026. The same question families repeat; only the numbers change. Open any numerical with its exact exam numbers.</p></section>
      <section><h2 class="sec-h">What repeats</h2>
        <div class="tbl"><table class="heat"><thead><tr><th>Part</th><th>Mod</th><th>Question family</th>${papers.map((p) => `<th>${p.name}</th>`).join('')}<th>Freq.</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
        <div class="grid2">
          <div class="card note-card"><h3>Exam pattern</h3><p>60 marks, 3 hours. Part A: 5 theory questions × 4 marks, one per module, answer all. Part B: 2 questions per module, answer one, 8 marks each.</p></div>
          <div class="card note-card"><h3>Codes permitted</h3><p>IS 800:2007, SP 6(1):1964 (steel tables), IS 883:1994. <a href="#codes">See every value this app uses →</a></p></div>
        </div></section>
      <section class="papers">${papers.map((p) => `<article class="paper card"><h2>${p.name}</h2><p class="small muted">${p.sub}</p>${C.PYQ.filter((q) => q.p === p.id).map((q) => `<div class="pq"><span class="qno">Q${q.q}</span><span class="pill">M${q.m}</span><div><p>${q.t}</p>${q.note ? `<p class="small note">${q.note}</p>` : ''}</div>${q.gen ? `<a class="mini" href="#m${q.m}-practice" data-gen="${q.gen}" data-preset="${q.preset}">Solve</a>` : q.pa ? `<a class="mini" href="#m${q.m}-parta">Answer</a>` : '<span class="mini off">note</span>'}</div>`).join('')}</article>`).join('')}</section>`;
    $$('a[data-gen]', view()).forEach((a) => a.addEventListener('click', () => { pending = { gen: a.dataset.gen, preset: a.dataset.preset === '' ? null : +a.dataset.preset }; }));
  }

  /* ------------------------------ CODES ------------------------------ */
  function renderCodes() {
    const ishb = T.SECTIONS.ISHB.map((s) => `<tr><td>${s.name} @ ${s.w}</td><td>${f(s.w * 9.81, 1)}</td><td>${s.A}</td><td>${s.D}</td><td>${s.B}</td><td>${s.tf}</td><td>${s.tw}</td><td>${s.R1}</td><td>${f(s.rz, 1)}</td><td>${f(s.ry, 1)}</td></tr>`).join('');
    const ismb = T.SECTIONS.ISMB.map((s) => `<tr><td>${s.name}</td><td>${s.w}</td><td>${s.A}</td><td>${s.D}</td><td>${s.B}</td><td>${s.tf}</td><td>${s.tw}</td><td>${s.R1}</td><td>${f(s.Ix / 1e4, 1)}</td><td>${f(s.Ze / 1e3, 1)}</td><td>${f(s.Zp / 1e3, 2)}</td><td>${f(s.ry, 1)}</td></tr>`).join('');
    const isa = T.SECTIONS.ISA.map((a) => `<tr><td>${a.name}</td><td>${a.w}</td><td>${a.A}</td><td>${a.Cx}</td><td>${a.rvv}</td><td>${T.GAUGE[a.a] || '—'}</td></tr>`).join('');
    const tim = ['sal', 'teak', 'deodar', 'A', 'B', 'C'].map((k) => { const t = T.TIMBER[k]; return `<tr><td>${t.name}</td><td>${t.src}</td><td>${t.E}</td><td>${t.fb.map((x) => f(x, 2)).join(' / ')}</td><td>${t.H}</td><td>${t.fcp.map((x) => f(x, 2)).join(' / ')}</td><td>${t.fcn.map((x) => f(x, 2)).join(' / ')}</td></tr>`; }).join('');
    view().innerHTML = `<section class="mhead"><p class="eyebrow">Reference</p><h1>Codes & tables used</h1><p class="muted">Every constant in this app, with its source. These are the books allowed in the AET301 exam hall. If your steel table shows a slightly different value (different printing), use yours: answers are accepted within 2%.</p></section>
      <section class="learn">
        <article class="tcard"><h2>IS 800:2007 — partial safety factors & material</h2><table class="std"><tr><th>Item</th><th>Value</th><th>Clause</th></tr>
          <tr><td>γ<sub>f</sub> (DL + LL)</td><td>1.5</td><td>Table 4</td></tr><tr><td>γ<sub>m0</sub> (yielding, buckling)</td><td>1.10</td><td>Table 5</td></tr><tr><td>γ<sub>m1</sub> (ultimate stress)</td><td>1.25</td><td>Table 5</td></tr><tr><td>γ<sub>mb</sub> (bolts), γ<sub>mw</sub> (welds shop / site)</td><td>1.25 · 1.25 / 1.50</td><td>Table 5</td></tr>
          <tr><td>Fe 410 (E 250): f<sub>y</sub>, f<sub>u</sub>, E</td><td>250, 410 N/mm², 2×10⁵ N/mm²</td><td>IS 2062, cl 2.2.4</td></tr><tr><td>Bolt grades f<sub>ub</sub></td><td>4.6: 400 · 5.6: 500 · 8.8: 800 N/mm²</td><td>IS 1367</td></tr>
          <tr><td>Hole d₀</td><td>d + 1 (≤ 14), d + 2 (16–24), d + 3 (≥ 27)</td><td>Table 19</td></tr><tr><td>Min pitch, edge</td><td>2.5d; 1.5d₀ (machine cut) / 1.7d₀ (sheared)</td><td>10.2</td></tr>
          <tr><td>Bearing strength of concrete</td><td>0.6 f<sub>ck</sub></td><td>7.4.1</td></tr><tr><td>α (buckling curves a, b, c, d)</td><td>0.21, 0.34, 0.49, 0.76</td><td>Table 7</td></tr><tr><td>K for columns</td><td>0.65 / 0.8 / 1.0 / 2.0</td><td>Table 11</td></tr><tr><td>Deflection (floor, gravity)</td><td>span/300 (span/360 brittle)</td><td>Table 6</td></tr></table>
          <p class="small muted">Design choices in this app: e = 1.5d₀ and p = 2.5d rounded up to 5 mm; weld size = largest whole-mm size allowed (not less than Table 21); slab base equal projections, rounded up to 10 mm; lightest ISMB / angle that passes all checks.</p></article>
        <article class="tcard"><h2>SP 6(1):1964 — ISHB (columns)</h2><div class="tbl"><table class="std"><tr><th>Section @ kg/m</th><th>N/m</th><th>A mm²</th><th>h</th><th>b<sub>f</sub></th><th>t<sub>f</sub></th><th>t<sub>w</sub></th><th>R₁</th><th>r<sub>z</sub></th><th>r<sub>y</sub></th></tr>${ishb}</table></div><p class="small muted">KTU writes some sections in N/m: ISHB 300 @ 576 N/m = 58.8 kg/m, ISHB 350 @ 661 N/m = 67.4 kg/m, ISHB 200 @ 365.9 N/m = 37.3 kg/m (× 9.81).</p></article>
        <article class="tcard"><h2>SP 6(1):1964 — ISMB (beams)</h2><div class="tbl"><table class="std"><tr><th>Section</th><th>kg/m</th><th>A</th><th>h</th><th>b<sub>f</sub></th><th>t<sub>f</sub></th><th>t<sub>w</sub></th><th>R₁</th><th>I<sub>z</sub> ×10⁴</th><th>Z<sub>e</sub> ×10³</th><th>Z<sub>p</sub> ×10³</th><th>r<sub>y</sub></th></tr>${ismb}</table></div></article>
        <article class="tcard"><h2>SP 6(1):1964 — ISA (angles)</h2><div class="tbl"><table class="std"><tr><th>Angle</th><th>kg/m</th><th>A mm²</th><th>C (from heel across long leg)</th><th>r<sub>vv</sub></th><th>gauge (long leg)</th></tr>${isa}</table></div></article>
        <article class="tcard"><h2>IS 883:1994 — timber (Grade I, inside / outside / wet)</h2><div class="tbl"><table class="std"><tr><th>Timber</th><th>Source</th><th>E N/mm²</th><th>f<sub>b</sub></th><th>H (horizontal shear)</th><th>f<sub>c∥</sub></th><th>f<sub>c⊥</sub></th></tr>${tim}</table></div><p class="small muted">Sal in Table 1 (M.P. sample, E = 12 670) — Sal from West Bengal, Bihar, U.P. and Assam may be classed Group A (Table 1 note). K₈ = 0.584√(E/f<sub>c∥</sub>) as printed in IS 883:1994 cl 3; IS 883:1970 used 0.702 — both accepted.</p></article>
      </section>`;
  }

  /* ------------------------------ MOCK EXAM ------------------------------ */
  let examTimer = null;
  function renderExam() {
    clearInterval(examTimer);
    view().innerHTML = `<section class="mhead"><p class="eyebrow">KTU pattern · 60 marks · 3 hours</p><h1>Mock exam</h1><p class="muted">Part A: five 4-mark theory questions (answer all, then mark yourself against the model answer). Part B: in every module choose one of the two questions; numerical answers are marked automatically. Fresh numbers every attempt.</p>
      <div class="row wrap"><button class="btn primary" id="exStart">Start a new paper</button>${store.get('lastExam') ? `<span class="small muted">Last score: <b>${store.get('lastExam').score}/60</b> on ${store.get('lastExam').date}</span>` : ''}</div></section><section id="exBody"></section>`;
    $('#exStart').addEventListener('click', startExam);
  }
  function startExam() {
    const end = Date.now() + 3 * 3600 * 1000;
    const pa = C.MODULES.map((m) => m.partA[Math.floor(Math.random() * m.partA.length)]);
    const pb = C.MODULES.map((m) => { const g = m.gens.slice().sort(() => Math.random() - 0.5); return [g[0], g[1] || g[0]]; });
    const scores = { A: [0, 0, 0, 0, 0], B: [0, 0, 0, 0, 0] };
    const body = $('#exBody');
    body.innerHTML = `<div class="exbar"><span id="exClock">3:00:00</span><span id="exScore">0 / 60</span><button class="btn sm" id="exEnd">Submit paper</button></div>
      <h2>Part A <small class="muted">answer all · 4 marks each</small></h2>
      ${pa.map((q, i) => `<article class="tcard pa"><p class="eyebrow">Q${i + 1} · Module ${i + 1} · 4 marks</p><h3>${q.q}</h3><label class="sr" for="exA${i}">Answer</label><textarea id="exA${i}" rows="4"></textarea><div class="row wrap"><button class="btn sm" data-rev="${i}">Show model answer & mark</button><label class="small" for="exAm${i}">Your marks</label><select id="exAm${i}" data-am="${i}" disabled>${[0, 1, 2, 3, 4].map((v) => `<option>${v}</option>`).join('')}</select><span class="small muted" id="exAk${i}"></span></div><div class="model" hidden>${q.a}</div></article>`).join('')}
      <h2>Part B <small class="muted">answer any one per module · 8 marks each</small></h2>
      ${pb.map((pair, i) => `<article class="tcard"><p class="eyebrow">Module ${i + 1}</p><div class="seg" role="radiogroup" aria-label="Choose question">${pair.map((g, k) => `<button data-m="${i}" data-g="${g}" class="${k ? '' : 'on'}">Q${6 + i * 2 + k}: ${P[g].title}</button>`).join('')}</div><div id="exB${i}"></div></article>`).join('')}`;
    const total = () => { const s = scores.A.reduce((a, b) => a + b, 0) + scores.B.reduce((a, b) => a + b, 0); $('#exScore').textContent = `${s} / 60`; return s; };
    $$('[data-rev]', body).forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.rev; const card = b.closest('.pa'); $('.model', card).hidden = false; const sel = $(`#exAm${i}`); sel.disabled = false; const t = $(`#exA${i}`).value.toLowerCase(); const hits = pa[i].keys.filter((k) => t.includes(k.toLowerCase())).length; const sug = Math.min(4, Math.round(hits / pa[i].keys.length * 4)); sel.value = sug; scores.A[i] = sug; $(`#exAk${i}`).textContent = `suggested from key ideas: ${sug}/4`; total(); }));
    $$('[data-am]', body).forEach((s) => s.addEventListener('change', () => { scores.A[+s.dataset.am] = +s.value; total(); }));
    const mountB = (i, g) => { scores.B[i] = 0; total(); mountProblem($(`#exB${i}`), g, null, { exam: true, onCheck: (r) => { scores.B[i] = Math.round(8 * r.ok / r.total * 2) / 2; total(); } }); };
    $$('.seg button[data-m]', body).forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.m; $$(`.seg button[data-m="${i}"]`, body).forEach((x) => x.classList.toggle('on', x === b)); mountB(i, b.dataset.g); }));
    pb.forEach((pair, i) => mountB(i, pair[0]));
    const tick = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); const el = $('#exClock'); if (!el) return clearInterval(examTimer); el.textContent = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; if (!s) finish(); };
    const finish = () => { clearInterval(examTimer); const s = total(); store.set('lastExam', { score: s, date: new Date().toLocaleDateString() }); const res = h(`<div class="cons ${s >= 24 ? 'good' : ''}"><h4>Paper submitted: ${s} / 60</h4><p>Part A ${scores.A.reduce((a, b) => a + b, 0)}/20 · Part B ${scores.B.reduce((a, b) => a + b, 0)}/40. Weakest module: <b>M${scores.B.indexOf(Math.min(...scores.B)) + 1}</b>. Open its Practise tab and watch two solutions step by step before trying again.</p></div>`); body.prepend(res); res.scrollIntoView({ behavior: 'smooth' }); };
    $('#exEnd').addEventListener('click', finish);
    examTimer = setInterval(tick, 1000);
  }

  /* ------------------------------ tours ------------------------------ */
  function startTour() {
    if (document.querySelector('.walk')) return window.Tour.start(window.Tour.walk());
    const hash = (location.hash || '#home').slice(1); const mm = hash.match(/^m([1-5])(?:-(\w+))?$/); const tab = mm ? (mm[2] || 'learn') : hash;
    const T0 = {
      home: [
        { sel: '.switch', title: 'TOS 03 ⇄ TOS 05', text: 'Switch between your two study labs here. Each remembers your progress separately.' },
        { sel: '.home-hero h1', title: 'Hi! I am your guide', text: 'This lab teaches <b>Theory of Structures V</b>: steel design to IS 800 and timber design to IS 883, with every idea animated.' },
        { sel: '.path', title: 'The 3-step path', text: '<b>Learn</b> the idea, <b>Play</b> in the lab, then <b>Solve</b> real KTU questions step by step.' },
        { sel: '.mcard', title: 'Start here', text: 'Modules follow the syllabus order. Begin with Module 1.' },
        { sel: '.mcard .qchips', title: 'Jump to a question', text: 'Each chip is a question type that keeps repeating in KTU papers.' },
        { sel: '.codes-line', title: 'The code values', text: 'Every value from IS 800, SP 6 and IS 883 the app uses is listed with its source.' },
        { sel: '.guide-fab', title: 'Need me again?', text: 'Tap this on any page and I will show you around it.' },
      ],
      learn: [
        { sel: '.tabs', title: 'Four tabs per module', text: '<b>Learn</b>, <b>Lab</b>, <b>Practise</b> (numericals) and <b>Theory questions</b> (Part A).' },
        { sel: '.demo', title: 'Watch the idea move', text: 'Each card plays a short animation. Tap the picture for the next frame.' },
        { sel: '.simple', title: 'In plain words', text: 'The same idea in one simple paragraph.' },
        { sel: 'details.exam', title: 'Exam notes', text: 'Code clauses, formulas and tables to write in the exam.' },
      ],
      lab: [{ sel: '.mission', title: 'Follow the missions', text: 'Each mission asks you to try one thing, then explains what happened and why.' }, { sel: '.lab-out', title: 'Watch here', text: 'Pictures and numbers react instantly.' }],
      practice: [
        { sel: '.chips', title: 'Question types', text: 'All the numerical families that repeat in this module.' },
        { sel: '.qtools select', title: 'Real exam numbers', text: 'Load the exact numbers from any past paper.' },
        { sel: '.databox', title: 'Code data', text: 'The steel table / timber values used, so you can check them in your own book.' },
        { sel: 'details.approach', title: 'Plan first', text: 'Goal, strategy and why each step is needed.' },
        { sel: '.howbtn', title: 'Watch it solved', text: 'An animated solution, one step at a time, with the reason for every step.' },
        { sel: '.answers', title: 'Try it yourself', text: 'Type your answers and press Check. Wrong answers get a diagnosis (missing 1.5, √3, 0.7 …).' },
      ],
      parta: [{ sel: '.pa .demo', title: 'The sketch', text: 'This animation is the sketch the examiner wants. Draw it in your answer.' }, { sel: '.pa textarea', title: 'Write first', text: 'Then compare with the model answer.' }],
      pyq: [{ sel: '.heat', title: 'What repeats', text: 'Each row is a question family, each column a paper.' }, { sel: '.pq .mini', title: 'Solve it here', text: 'Opens the question with its exact exam numbers.' }],
      exam: [{ sel: '#exStart', title: 'A full paper', text: 'Five theory questions plus one problem per module with a 3-hour timer.' }],
      codes: [{ sel: '.tcard', title: 'Every value', text: 'All constants and table values, with clause numbers.' }],
    };
    window.Tour.start(T0[tab] || T0.home);
  }
  const fab = $('#guideFab');
  if (fab) { fab.addEventListener('click', startTour); if (!store.get('toured', false)) { fab.classList.add('hello'); fab.addEventListener('click', () => { store.set('toured', true); fab.classList.remove('hello'); }, { once: true }); } }

  /* ------------------------------ theme ------------------------------ */
  const tbtn = $('#themeBtn');
  if (tbtn) {
    let saved = store.get('theme', null); try { saved = saved || JSON.parse(localStorage.getItem('tos3-theme')); } catch (e) { /* ignore */ }
    if (saved) document.documentElement.setAttribute('data-theme', saved);
    tbtn.addEventListener('click', () => { const cur = document.documentElement.getAttribute('data-theme') || 'dark'; const nx = cur === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', nx); store.set('theme', nx); try { localStorage.setItem('tos3-theme', JSON.stringify(nx)); } catch (e) { /* ignore */ } });
  }
  // used by tools/tos5_verify.py: every past-paper preset with the app's answers
  window.__exportAnswers = () => { const res = []; Object.entries(P).forEach(([g, def]) => def.presets.forEach((p, i) => { const pr = window.makeProblem(g, p.params); res.push({ g, i, label: p.label, ans: Object.fromEntries(pr.answers.map((a) => [a.id, +a.value.toFixed(5)])), chosen: ((pr.data[0] || [''])[0] || '').replace(/<[^>]+>/g, '') }); })); return res; };
  route();
})();
