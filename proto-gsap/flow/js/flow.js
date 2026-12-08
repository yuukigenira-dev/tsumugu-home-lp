(() => {
  'use strict';
  gsap.registerPlugin(ScrollTrigger);

  const wrap = document.getElementById('flow-wrap');
  const track = document.getElementById('flow-track');
  const items = [...document.querySelectorAll('.flow-item')];
  const counter = document.getElementById('counter');
  const mini = document.getElementById('mini');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function clonePlan(floor) {
    const tpl = document.getElementById(floor === '2f' ? 'tpl-2f' : 'tpl-1f');
    return tpl.content.firstElementChild.cloneNode(true);
  }

  let shownFloor = '';
  let shownRoom = '';
  function showMini(floor, room) {
    if (floor === shownFloor && room === shownRoom) return;
    shownFloor = floor; shownRoom = room;
    mini.innerHTML = '';
    if (!floor) { mini.hidden = true; return; }
    mini.hidden = false;
    const svg = clonePlan(floor);
    svg.querySelectorAll('[data-room]').forEach((g) => {
      g.classList.toggle('is-current', g.dataset.room === room);
    });
    mini.appendChild(svg);
  }

  function setActiveByViewport(horizontal) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let best = null;
    let bestDist = Infinity;
    items.forEach((item) => {
      const r = item.getBoundingClientRect();
      let active;
      if (horizontal) {
        active = r.left < vw * 0.8 && r.right > vw * 0.2;
      } else {
        active = r.top < vh * 0.8 && r.bottom > vh * 0.2;
      }
      if (reduce.matches) active = true;
      item.classList.toggle('is_active', active);

      const cx = (r.left + r.right) / 2;
      const cy = (r.top + r.bottom) / 2;
      const dist = horizontal ? Math.abs(cx - vw / 2) : Math.abs(cy - vh / 2);
      if (dist < bestDist) { bestDist = dist; best = item; }
    });
    if (!best) return;
    if (best.dataset.end) {
      counter.textContent = '終了';
      showMini('', '');
      return;
    }
    counter.textContent = best.dataset.num + ' / 08';
    showMini(best.dataset.floor, best.dataset.room);
  }

  const mm = gsap.matchMedia();

  mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
    const distance = () => Math.max(0, track.scrollWidth - wrap.clientWidth);
    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: wrap,
        start: 'top top',
        end: () => '+=' + distance(),
        scrub: true,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: () => setActiveByViewport(true)
      }
    });
    setActiveByViewport(true);
    return () => { tween.scrollTrigger && tween.scrollTrigger.kill(); tween.kill(); gsap.set(track, { clearProps: 'transform' }); };
  });

  mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
    const triggers = items.map((item) => ScrollTrigger.create({
      trigger: item,
      start: 'top 80%',
      end: 'bottom 20%',
      onToggle: () => setActiveByViewport(false),
      onUpdate: () => setActiveByViewport(false)
    }));
    const onScroll = () => setActiveByViewport(false);
    window.addEventListener('scroll', onScroll, { passive: true });
    setActiveByViewport(false);
    return () => {
      triggers.forEach((t) => t.kill());
      window.removeEventListener('scroll', onScroll);
    };
  });

  mm.add('(prefers-reduced-motion: reduce)', () => {
    items.forEach((item) => item.classList.add('is_active'));
    setActiveByViewport(window.innerWidth >= 1024);
  });
})();
