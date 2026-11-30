/* =====================================================================
   Walkthrough player for TOS V. Screen 0 = game plan; then one step per
   screen: animated drawing, plain sentence, "why this step" card and
   formula → numbers → answer. Keyboard ← → Esc; swipe on phones.
   ===================================================================== */
(function () {
  'use strict';
  const T = window.TOS5;
  let open = null;
  const GOAL = {
    'm1-lap': ['Find how many bolts the lap joint needs and how efficient it is.', 'Bolt value = weaker of shear and bearing → number of bolts → arrange → check the plate across the holes.'],
    'm1-strength': ['Find the load the given joint can carry and its efficiency.', 'Strength of all bolts vs strength of the plate (net and gross); the smallest wins.'],
    'm1-butt': ['Find the bolt value (and bolts per side) for a single cover butt joint.', 'Single shear; bearing on the thinnest part; reduce for thick packing.'],
    'm1-weld': ['Find the weld size and the lengths of the two side welds.', 'Pick a legal size → strength per mm → total length → split so that the welds balance about the centroid.'],
    'm1-weld-overlap': ['Find the weld size when the overlap length is limited.', 'Total available length (sides + end) → required size → check against the maximum size.'],
    'm1-buttweld': ['Find the strength of a full-penetration butt weld.', 'Throat = thinner plate → treat as parent metal.'],
    'm2-design-bolted': ['Choose the lightest angle and the number of bolts so that the tie carries the load.', 'Area from yielding → trial angle → bolts → check rupture (shear lag), block shear and slenderness.'],
    'm2-design-welded': ['Choose an angle and the welds for a welded tie.', 'Area from yielding → trial angle → welds → check rupture and slenderness.'],
    'm2-angle-strength': ['Find the design tensile strength of the given angle.', 'Compute yielding, net-section rupture (with shear lag) and block shear; take the smallest.'],
    'm2-plate': ['Find the design tensile strength of the bolted plate.', 'Gross yielding, net rupture, block shear (all patterns); smallest governs.'],
    'm3-column': ['Find the design axial load of the column.', 'Effective length → buckling class → slenderness about both axes → f<sub>cd</sub> → P<sub>d</sub> = A f<sub>cd</sub>.'],
    'm3-strut': ['Find the design strength of a single angle strut.', 'Equivalent slenderness λ<sub>e</sub> (cl 7.5.1.2) → f<sub>cd</sub> from curve c → P<sub>d</sub>.'],
    'm3-base': ['Size the slab base plate and its weld.', 'Area from concrete bearing → equal projections → actual pressure → thickness → weld.'],
    'm4-beam': ['Choose the lightest ISMB that is strong, stiff and safe in shear.', 'Load → M, V → Z<sub>p</sub> → section → classify → shear → moment capacity → web → deflection.'],
    'm4-beam-mv': ['Choose a beam section for the given M and V and check the web.', 'Z<sub>p</sub> → section → moment and shear capacity → web buckling and crippling.'],
    'm5-tbeam': ['Size a timber beam that is safe in bending, shear, bearing and deflection.', 'Permissible stresses → effective span → M → Z → b × D → form factor → shear → bearing → deflection.'],
    'm5-tcol': ['Size a square timber column.', 'f<sub>c∥</sub> → trial size → S/d class → permissible stress → safe load ≥ applied load.'],
    'm5-flitch': ['Find the stresses in the timber and the steel plate.', 'Transform steel to timber (× m) → neutral axis → I → stresses.'],
  };
  function close() { if (!open) return; open.root.remove(); document.removeEventListener('keydown', open.key); document.body.classList.remove('walk-open'); if (open.back && open.back.focus) open.back.focus(); open = null; }
  function eqBlock(groups) {
    if (!groups || !groups.length) return '';
    return `<div class="weqs">${groups.map((gq, gi) => {
      const [fml, sub, res] = gq;
      return `<div class="weq" style="animation-delay:${0.2 + gi * 0.35}s">${fml ? `<div class="wf">${fml}</div>` : ''}${sub ? `<div class="ws" style="animation-delay:${0.35 + gi * 0.35}s"><span class="eqs-sym">=</span>${sub}</div>` : ''}${res ? `<div class="wr" style="animation-delay:${0.55 + gi * 0.35}s"><span class="eqs-sym">=</span>${res}</div>` : ''}</div>`;
    }).join('')}</div>`;
  }
  function buildSteps(prob) {
    const steps = prob.steps.map((s) => Object.assign({}, s));
    steps.push({ t: 'All answers', say: 'Everything the question asked for. Now try it yourself with new numbers.', why: 'Write the final answers clearly with units, and a neat sketch: examiners give marks for both.', eq: prob.answers.map((a) => [a.label, '', `<b class="ans">${T.fmt(a.value, Math.abs(a.value) < 10 ? 3 : 2)} ${a.unit}</b>`]), vis: Object.assign({}, (steps[steps.length - 1] || {}).vis) });
    return steps;
  }
  function planHTML(prob, steps, compact) {
    const [goal, strat] = GOAL[prob.id] || ['', ''];
    return `<div class="plan"><div class="plan-goal"><span class="plan-k">Goal</span><p>${goal}</p></div><div class="plan-goal"><span class="plan-k">Strategy</span><p>${strat}</p></div>
      <ol class="plan-list">${steps.map((s, k) => `<li style="animation-delay:${0.06 * k}s"><button class="plan-step" data-go="${k}" ${compact ? 'tabindex="-1"' : ''}><span class="pn">${k + 1}</span><span class="pt"><b>${s.t.replace(/<[^>]+>/g, '')}</b>${s.why ? `<small>${s.why.replace(/<(?!\/?(sub|sup|b)>)[^>]+>/g, '').split('. ')[0].replace(/\.$/, '')}.</small>` : ''}</span></button></li>`).join('')}</ol></div>`;
  }
  function openWalk(prob, startAt) {
    close();
    const steps = buildSteps(prob);
    const screens = [{ plan: true, t: 'Game plan', vis: {} }].concat(steps);
    const root = document.createElement('div');
    root.className = 'walk'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Step by step solution');
    root.innerHTML = `<div class="walk-in"><header class="walk-top"><div class="wdots" aria-hidden="true">${screens.map((_, i) => `<i data-i="${i}"></i>`).join('')}</div><span class="wcount"></span><button class="wguide" aria-label="Show me around this screen" title="Guide">?</button><button class="wclose" aria-label="Close">✕</button></header>
      <div class="walk-stage"></div><section class="walk-text" aria-live="polite"></section>
      <footer class="walk-nav"><button class="btn wprev">← Back</button><button class="btn primary wnext">Start →</button></footer></div>`;
    document.body.appendChild(root); document.body.classList.add('walk-open');
    const stage = window.Stage.create(root.querySelector('.walk-stage'), prob.scene);
    let i = Math.min(startAt || 0, screens.length - 1);
    const text = root.querySelector('.walk-text');
    const render = () => {
      const s = screens[i];
      root.querySelectorAll('.wdots i').forEach((d, k) => { d.className = k < i ? 'done' : k === i ? 'on' : ''; });
      root.querySelector('.wcount').textContent = i === 0 ? 'Game plan' : `Step ${i} of ${screens.length - 1}`;
      if (s.plan) {
        text.innerHTML = `<h2 class="wt">Before we start: the game plan</h2><p class="wsay">Every step has a reason. Read the plan once, then press Start. Tap a step to jump to it.</p>${planHTML(prob, steps)}`;
        text.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { i = +b.dataset.go + 1; render(); }));
      } else text.innerHTML = `<h2 class="wt"><span class="wnum">${i}</span>${s.t}</h2>${s.say ? `<p class="wsay">${s.say}</p>` : ''}${s.why ? `<div class="wwhy"><span class="wwhy-k">Why this step?</span><p>${s.why}</p></div>` : ''}${eqBlock(s.eq)}`;
      stage.show(s.vis || {});
      root.querySelector('.wprev').disabled = i === 0;
      root.querySelector('.wnext').textContent = i === 0 ? 'Start →' : i === screens.length - 1 ? 'Done ✓' : 'Next →';
      text.scrollTop = 0;
    };
    const go = (d) => { if (i + d >= screens.length) return close(); i = Math.max(0, i + d); render(); };
    root.querySelector('.wprev').addEventListener('click', () => go(-1));
    root.querySelector('.wnext').addEventListener('click', () => go(1));
    root.querySelector('.wclose').addEventListener('click', close);
    root.querySelector('.wguide').addEventListener('click', () => window.Tour && window.Tour.start(window.Tour.walk()));
    root.querySelectorAll('.wdots i').forEach((d) => d.addEventListener('click', () => { i = +d.dataset.i; render(); }));
    const key = (e) => { if (document.querySelector('.tour')) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    document.addEventListener('keydown', key);
    let x0 = null; const st = root.querySelector('.walk-stage');
    st.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    st.addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); x0 = null; });
    open = { root, key, back: document.activeElement };
    render(); root.querySelector('.wnext').focus();
    return { steps };
  }
  window.Walk = { open: openWalk, close, buildSteps, planHTML, GOAL };
})();
