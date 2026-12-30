// 動画の章へ移動する。 ?t=秒 または #t=秒 で、 その時刻から再生する
(() => {
  const v = document.getElementById('v'); if (!v) return;
  const bs = [...document.querySelectorAll('[data-t]')];
  const go = (t, play) => { v.currentTime = t; if (play) v.play().catch(() => {}); };
  bs.forEach(b => b.addEventListener('click', () => { go(+b.dataset.t, true); v.scrollIntoView({ behavior: 'smooth', block: 'center' }); }));
  const m = (location.search + location.hash).match(/[?#&]t=(\d+(?:\.\d+)?)/);
  if (m) { const t = +m[1]; if (v.readyState >= 1) go(t); else v.addEventListener('loadedmetadata', () => go(t), { once: true }); }
  v.addEventListener('timeupdate', () => { let k = -1; bs.forEach((b, i) => { if (v.currentTime >= +b.dataset.t - .05) k = i; }); bs.forEach((b, i) => b.classList.toggle('on', i === k)); });
})();
