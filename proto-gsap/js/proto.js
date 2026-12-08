/* 営業用 内観イメージライブラリ（横方向パイル）。GSAP + Observer */
(() => {
  'use strict';

  const PANELS = [
    {
      id: 'fv', floor: '1f', room: 'ldk', floorLabel: '1F',
      name: 'みまもりの家',
      point: 'キッチンから、ぜんぶ見える。',
      note: 'イメージ',
      image: '../images/fv-bg-1440.jpg',
      cls: 'panel--fv',
      alt: '和室から見たLDKで、キッチンに立つ家族と、畳際のラグで遊ぶ子ども。'
    },
    {
      id: 'ldk', floor: '1f', room: 'ldk', floorLabel: '1F・LDK18帖（床暖房＋天然木）',
      name: 'LDK 18帖',
      point: '床暖房と天然木の床のLDK18帖。キッチンから、リビングも和室もウッドデッキも見渡せます。',
      note: '',
      image: '../images/interior-ldk-1200.jpg',
      cls: 'panel--ldk',
      alt: 'LDK18帖。左手前にペニンシュラキッチン、正面に庭へ続く大きな窓、右手に障子を開けた和室。'
    },
    {
      id: 'kitchen', floor: '1f', room: 'kitchen', floorLabel: '1F',
      name: 'キッチン',
      point: '調理の手を止めずに家族と目が合う回遊動線。実際の見え方は、キッチンに立ってお確かめください。',
      note: '',
      image: '../images/interior-ldk-1200.jpg',
      cls: 'panel--kitchen',
      alt: 'ペニンシュラキッチンのカウンターと、奥に続くLDK。'
    },
    {
      id: 'washitsu', floor: '1f', room: 'washitsu', floorLabel: '1F',
      name: 'リビング続きの和室',
      point: '引き戸を開ければリビングとひとつながり。遊び場にも、お昼寝にも、客間にも。',
      note: '',
      image: '../images/interior-ldk-1200.jpg',
      cls: 'panel--washitsu',
      alt: 'リビングと、障子を開けた先の和室。手前にベビーマット。'
    },
    {
      id: 'sc', floor: '1f', room: 'sc', floorLabel: '1F',
      name: 'SC（靴収納）',
      point: '玄関横のシューズクローク。靴や外遊びの道具をまとめて収納できます。',
      note: '',
      image: '../images/interior-sc-1220.jpg',
      cls: 'panel--sc',
      alt: '玄関横のシューズクローク。木の棚に靴が並び、壁に傘や帽子が掛かっている。'
    },
    {
      id: 'wash', floor: '1f', room: 'wash', floorLabel: '1F',
      name: '洗面・室内干しスペース',
      point: '雪の日も梅雨の日も頼れる室内干しスペースと、キッチンから続く回遊の家事動線。',
      note: '※イメージ',
      image: '../images/washroom-1220.jpg',
      cls: 'panel--wash',
      alt: '明るい洗面脱衣室。右手に洗面台、奥の窓の前に室内干し。'
    },
    {
      id: 'illust', floor: '1f', room: 'ldk', floorLabel: '1F',
      name: 'LDK',
      point: '「キッチンから、ぜんぶ見える家」',
      note: '※内観イラストはイメージ',
      image: '../images/info-living-1440.jpg',
      cls: 'panel--illust',
      alt: '水彩の内観イラスト。キッチンに立つ母と、ラグで遊ぶ子ども。'
    },
    {
      id: 'kids', floor: '2f', room: 'kids', floorLabel: '2F・子供部屋12帖（将来6帖×2に分割）',
      name: '子供部屋 12帖',
      point: '造作カウンターと可動間仕切りで、家族の成長に合わせて姿を変える一室。仕切りを動かす体験は、ぜひ現地で。',
      note: '',
      image: '../images/interior-2f-1220.jpg',
      cls: 'panel--kids',
      alt: '2Fの子供部屋12帖。明るい床が奥まで続き、右手にバルコニーへ出る大きな窓。'
    },
    { id: 'end', end: true }
  ];

  const ROOM_PANELS = PANELS.filter((p) => !p.end);
  const HOT_ROOMS = {
    '1f': { ldk: 'ldk', kitchen: 'kitchen', washitsu: 'washitsu', sc: 'sc', wash: 'wash' },
    '2f': { kids: 'kids' }
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stage = document.getElementById('stage');
  const indexEl = document.getElementById('index');
  const hud = document.getElementById('hud');
  const counter = document.getElementById('counter');
  const btnIndex = document.getElementById('btn-index');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnFs = document.getElementById('btn-fs');
  const indexPlan = document.getElementById('index-plan');
  const mini = document.getElementById('mini');

  let current = 0;          // panel index, including end
  let indexOpen = true;
  let animating = false;
  let planFloor = '1f';
  const panelEls = [];

  const pad = (n) => String(n).padStart(2, '0');

  function clonePlan(floor) {
    const tpl = document.getElementById(floor === '2f' ? 'tpl-2f' : 'tpl-1f');
    return tpl.content.firstElementChild.cloneNode(true);
  }

  function markHotspots(svg, floor) {
    const hot = HOT_ROOMS[floor] || {};
    svg.querySelectorAll('[data-room]').forEach((g) => {
      const id = g.dataset.room;
      if (hot[id]) {
        g.classList.add('is-hot');
        g.setAttribute('role', 'button');
        g.setAttribute('tabindex', '0');
      } else {
        g.classList.remove('is-hot');
        g.removeAttribute('tabindex');
        g.setAttribute('aria-hidden', 'true');
      }
    });
    // キッチンはペニンシュラの細い面なので、タッチ用に少し広い当たり判定を重ねる
    if (floor === '1f' && !svg.querySelector('.hot-pad')) {
      const padEl = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      padEl.setAttribute('class', 'hot-pad');
      padEl.setAttribute('data-panel', 'kitchen');
      padEl.setAttribute('x', '318');
      padEl.setAttribute('y', '222');
      padEl.setAttribute('width', '68');
      padEl.setAttribute('height', '128');
      padEl.setAttribute('rx', '6');
      svg.appendChild(padEl);
    }
  }

  function buildPanels() {
    PANELS.forEach((p, i) => {
      const el = document.createElement('section');
      el.className = 'panel ' + (p.cls || '') + (p.end ? ' panel--end' : '');
      el.dataset.index = String(i);
      el.setAttribute('aria-hidden', 'true');
      if (p.end) {
        el.innerHTML = `
          <div class="endcard">
            <img src="../images/logo-mark-green.png" width="72" height="72" alt="">
            <!-- 仮コピー -->
            <h2>ご覧いただきありがとうございました</h2>
            <button type="button" class="btn-index" data-open-index>間取りに戻る</button>
          </div>`;
      } else {
        el.innerHTML = `
          <img class="panel__photo" src="${p.image}" alt="${p.alt}">
          <div class="panel__shade" aria-hidden="true"></div>`;
      }
      el.style.zIndex = String(i + 1);
      stage.appendChild(el);
      panelEls.push(el);
      gsap.set(el, { xPercent: 100 });
    });
  }

  function panelIndexById(id) {
    return PANELS.findIndex((p) => p.id === id);
  }

  function setStack(activeIndex) {
    panelEls.forEach((el, i) => {
      gsap.set(el, { xPercent: i <= activeIndex ? 0 : 100, autoAlpha: 1 });
      el.setAttribute('aria-hidden', String(i !== activeIndex));
    });
  }

  function updateChrome() {
    const p = PANELS[current];
    const total = ROOM_PANELS.length;
    if (indexOpen) {
      counter.textContent = '';
      hud.hidden = true;
      btnIndex.setAttribute('aria-expanded', 'true');
      btnPrev.disabled = true;
      btnNext.disabled = false;
      return;
    }
    btnIndex.setAttribute('aria-expanded', 'false');
    if (p.end) {
      counter.textContent = '終了';
      hud.hidden = true;
    } else {
      counter.textContent = pad(current + 1) + ' / ' + pad(total);
      hud.hidden = false;
      document.getElementById('cap-floor').textContent = p.floorLabel;
      document.getElementById('cap-name').textContent = p.name;
      document.getElementById('cap-point').textContent = p.point;
      const note = document.getElementById('cap-note');
      if (p.note) { note.hidden = false; note.textContent = p.note; }
      else { note.hidden = true; note.textContent = ''; }
      renderMini(p);
    }
    btnPrev.disabled = false;
    btnNext.disabled = current >= PANELS.length - 1;
  }

  function renderMini(p) {
    mini.innerHTML = '';
    const svg = clonePlan(p.floor);
    svg.querySelectorAll('[data-room]').forEach((g) => {
      g.classList.toggle('is-current', g.dataset.room === p.room);
      g.removeAttribute('tabindex');
    });
    mini.appendChild(svg);
  }

  function renderIndexPlan() {
    indexPlan.innerHTML = '';
    const svg = clonePlan(planFloor);
    markHotspots(svg, planFloor);
    indexPlan.appendChild(svg);
    document.querySelectorAll('.floors button').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.floor === planFloor));
    });
  }

  function buildLists() {
    const lists = { '1f': document.getElementById('list-1f'), '2f': document.getElementById('list-2f') };
    ROOM_PANELS.forEach((p, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.panel = p.id;
      b.innerHTML = `<span>${p.name}</span><span class="num">${pad(i + 1)}</span>`;
      li.appendChild(b);
      lists[p.floor].appendChild(li);
    });
  }

  function openIndex() {
    indexOpen = true;
    indexEl.hidden = false;
    if (reduceMotion.matches) gsap.set(indexEl, { autoAlpha: 1 });
    else gsap.fromTo(indexEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: 'power1.out' });
    updateChrome();
  }

  function closeIndex() {
    indexOpen = false;
    const done = () => { indexEl.hidden = true; };
    if (reduceMotion.matches) { gsap.set(indexEl, { autoAlpha: 0 }); done(); }
    else gsap.to(indexEl, { autoAlpha: 0, duration: 0.28, ease: 'power1.out', onComplete: done });
    updateChrome();
  }

  function goTo(nextIndex, { fromIndex = false } = {}) {
    if (animating) return;
    nextIndex = Math.max(0, Math.min(PANELS.length - 1, nextIndex));
    if (!indexOpen && nextIndex === current && !fromIndex) return;

    const prevIndex = current;
    const forward = nextIndex >= prevIndex;
    current = nextIndex;

    if (indexOpen) closeIndex();
    updateChrome();

    animating = true;
    const dur = reduceMotion.matches ? 0.35 : 0.65;

    const finish = () => {
      animating = false;
      panelEls.forEach((el, i) => el.setAttribute('aria-hidden', String(i !== current)));
      updateChrome();
    };

    if (reduceMotion.matches) {
      // フェードで切り替え
      panelEls.forEach((el, i) => {
        gsap.set(el, { xPercent: 0 });
        gsap.to(el, { autoAlpha: i === current ? 1 : 0, duration: dur, ease: 'power1.out' });
      });
      gsap.delayedCall(dur, finish);
      return;
    }

    if (forward || fromIndex) {
      // 手前のパネルは下に敷いたまま、対象パネルが右から重なる
      panelEls.forEach((el, i) => {
        if (i < current) gsap.set(el, { xPercent: 0 });
        if (i > current) gsap.set(el, { xPercent: 100 });
      });
      gsap.fromTo(panelEls[current], { xPercent: 100 }, {
        xPercent: 0, duration: dur, ease: 'power2.inOut', onComplete: finish
      });
    } else {
      // 上に重なっているパネルを右へ戻して、下のパネルを見せる
      const movers = panelEls.filter((_, i) => i > current);
      gsap.to(movers, {
        xPercent: 100, duration: dur, ease: 'power2.inOut', onComplete: finish
      });
    }
  }

  function step(dir) {
    if (indexOpen) {
      if (dir > 0) goTo(0, { fromIndex: true });
      return;
    }
    if (dir < 0 && current === 0) {
      openIndex();
      return;
    }
    goTo(current + dir);
  }

  function jumpToPanelId(id) {
    const i = panelIndexById(id);
    if (i < 0) return;
    goTo(i, { fromIndex: indexOpen });
  }

  // ---- input: wheel / touch with inertia lock ----
  let consumed = false;
  let quietTimer = 0;
  const QUIET_MS = 180;

  function armQuiet() {
    clearTimeout(quietTimer);
    quietTimer = setTimeout(() => { consumed = false; }, QUIET_MS);
  }

  function requestStep(dir) {
    if (indexOpen && dir < 0) return;
    if (animating || consumed) { armQuiet(); return; }
    consumed = true;
    armQuiet();
    step(dir);
  }

  window.addEventListener('wheel', () => {
    if (consumed || animating) armQuiet();
  }, { passive: true });

  if (window.Observer) {
    gsap.registerPlugin(Observer);
    Observer.create({
      target: window,
      type: 'wheel,touch',
      preventDefault: false,
      tolerance: 24,
      onDown: () => requestStep(1),
      onUp: () => requestStep(-1),
      onLeft: () => requestStep(1),
      onRight: () => requestStep(-1)
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !indexOpen) { openIndex(); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      if (animating) return;
      step(1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      if (animating) return;
      step(-1);
    }
  });

  btnNext.addEventListener('click', () => { if (!animating) step(1); });
  btnPrev.addEventListener('click', () => { if (!animating) step(-1); });
  btnIndex.addEventListener('click', () => {
    if (animating) return;
    if (indexOpen) {
      // すでに間取りなら、直前のパネルへ戻す（まだ見ていなければ先頭）
      goTo(current, { fromIndex: true });
    } else openIndex();
  });

  document.getElementById('index').addEventListener('click', (e) => {
    const floorBtn = e.target.closest('.floors button');
    if (floorBtn) {
      planFloor = floorBtn.dataset.floor;
      renderIndexPlan();
      return;
    }
    const listBtn = e.target.closest('[data-panel]');
    if (listBtn) { jumpToPanelId(listBtn.dataset.panel); return; }
    const hot = e.target.closest('[data-room], .hot-pad');
    if (!hot) return;
    if (hot.classList.contains('hot-pad')) { jumpToPanelId(hot.dataset.panel); return; }
    const room = hot.dataset.room;
    const map = HOT_ROOMS[planFloor] || {};
    if (map[room]) jumpToPanelId(map[room]);
  });
  document.getElementById('index').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const hot = e.target.closest('[data-room]');
    if (!hot || !hot.classList.contains('is-hot')) return;
    e.preventDefault();
    const map = HOT_ROOMS[planFloor] || {};
    if (map[hot.dataset.room]) jumpToPanelId(map[hot.dataset.room]);
  });

  stage.addEventListener('click', (e) => {
    if (e.target.closest('[data-open-index]')) openIndex();
  });

  // fullscreen
  const fsEnabled = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  if (fsEnabled) {
    btnFs.hidden = false;
    const sync = () => {
      const on = !!(document.fullscreenElement || document.webkitFullscreenElement);
      btnFs.textContent = on ? '戻す' : '全画面';
    };
    btnFs.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement || document.webkitFullscreenElement) {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        } else {
          const root = document.documentElement;
          if (root.requestFullscreen) await root.requestFullscreen();
          else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
        }
      } catch (err) { /* iPhone など非対応 */ }
      sync();
    });
    document.addEventListener('fullscreenchange', sync);
  }

  buildPanels();
  buildLists();
  renderIndexPlan();
  setStack(-1); // 全パネルを右へ
  indexOpen = true;
  indexEl.hidden = false;
  updateChrome();

  // debug hook for tests
  window.__proto = {
    get current() { return current; },
    get indexOpen() { return indexOpen; },
    get animating() { return animating; },
    panels: PANELS.map((p) => p.id)
  };
})();
