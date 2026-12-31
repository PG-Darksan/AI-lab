// AIラボ: 動画の章への移動と、 見た印・並び順 (このブラウザの localStorage に保存)
(() => {
  const K = { seen: 'ailab:seen', order: 'ailab:order', hide: 'ailab:hideSeen' };
  const load = (k, d) => { try { const x = JSON.parse(localStorage.getItem(k)); return x ?? d; } catch { return d; } };
  const save = (k, x) => { try { localStorage.setItem(k, JSON.stringify(x)); } catch {} };
  const seen = new Set(load(K.seen, []).filter(x => typeof x === 'string'));
  const putSeen = () => save(K.seen, [...seen]);
  const orders = (() => { const o = load(K.order, {}); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; })();
  // 保存した並びに、 今ある動画を合わせる (消えた動画は落とし、 増えた動画は元の位置の近くに入れる)
  const merge = (saved, base) => {
    const out = (Array.isArray(saved) ? saved : []).filter((v, i, a) => base.includes(v) && a.indexOf(v) === i);
    base.forEach((v, i) => { if (!out.includes(v)) { const p = base.slice(0, i).reverse().find(x => out.includes(x)); out.splice(p ? out.indexOf(p) + 1 : 0, 0, v); } });
    return out;
  };
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

  // ---- 動画ページ ----
  const v = document.getElementById('v');
  if (v) {
    const bs = [...document.querySelectorAll('[data-t]')];
    const go = (t, play) => { v.currentTime = t; if (play) v.play().catch(() => {}); };
    bs.forEach(b => b.addEventListener('click', () => { go(+b.dataset.t, true); v.scrollIntoView({ behavior: 'smooth', block: 'center' }); }));
    const m = (location.search + location.hash).match(/[?#&]t=(\d+(?:\.\d+)?)/);
    if (m) { const t = +m[1]; if (v.readyState >= 1) go(t); else v.addEventListener('loadedmetadata', () => go(t), { once: true }); }
    v.addEventListener('timeupdate', () => { let k = -1; bs.forEach((b, i) => { if (v.currentTime >= +b.dataset.t - .05) k = i; }); bs.forEach((b, i) => b.classList.toggle('on', i === k)); });

    const id = document.body.dataset.vid, btn = document.getElementById('seen');
    const show = () => { const on = seen.has(id); btn.setAttribute('aria-pressed', on); btn.classList.toggle('on', on); btn.lastChild.textContent = on ? '見た' : '見たら印をつける'; };
    let touched = false; // この画面で手で外したら、 自動ではつけ直さない
    const mark = on => { if (on) seen.add(id); else seen.delete(id); putSeen(); show(); };
    if (btn && id) {
      show();
      btn.addEventListener('click', () => { touched = true; mark(!seen.has(id)); });
      // 終わりの広告 (5 秒) の手前まで来て、 全体の 7 割以上を再生していたら見たことにする
      const played = () => { let s = 0; for (let i = 0; i < v.played.length; i++) s += v.played.end(i) - v.played.start(i); return s; };
      const check = () => { if (touched || seen.has(id) || !v.duration) return; const end = v.duration - 6; if (v.currentTime >= end && played() >= .7 * end) mark(true); };
      v.addEventListener('timeupdate', check); v.addEventListener('ended', check);
      addEventListener('storage', e => { if (e.key === K.seen) { seen.clear(); load(K.seen, []).forEach(x => seen.add(x)); show(); } });
    }
    // 自分で並べた順があれば、 前へ・次への行き先もその順にする
    const sj = document.getElementById('sj'), sname = document.body.dataset.s;
    if (sj && sname && orders[sname]) {
      let titles = {}; try { titles = JSON.parse(sj.textContent); } catch {}
      const base = Object.keys(titles), ord = merge(orders[sname], base), k = ord.indexOf(id);
      if (k >= 0 && !same(ord, base)) {
        const nav = document.querySelector('.pager'), mk = (x, lab, cls) => {
          if (!x) return document.createElement('span');
          const a = document.createElement('a'); a.className = cls; a.href = `../${x}/`;
          const s = document.createElement('span'); s.textContent = lab; a.append(s, titles[x]); return a;
        };
        if (nav) nav.replaceChildren(mk(ord[k - 1], '← 前の動画（自分の並び）', 'prev'), mk(ord[k + 1], '次の動画（自分の並び）→', 'next'));
      }
    }
  }

  // ---- 一覧ページ ----
  const secs = [...document.querySelectorAll('section.series')];
  if (!secs.length) return;
  const total = document.querySelector('.tools .total'), hide = document.getElementById('hideSeen'), clear = document.getElementById('clearSeen');
  const items = () => [...document.querySelectorAll('li[data-v]')];
  const paint = () => {
    items().forEach(li => { const on = seen.has(li.dataset.v), b = li.querySelector('.chk'); li.classList.toggle('seen', on); b.setAttribute('aria-pressed', on); b.title = on ? '見た印を外す' : '見た印をつける'; });
    secs.forEach(s => { const ls = [...s.querySelectorAll('li[data-v]')], k = ls.filter(li => seen.has(li.dataset.v)).length; s.querySelector('.prog').textContent = k ? `見た ${k}/${ls.length}` : ''; s.classList.toggle('done', k === ls.length); });
    const all = items(), k = all.filter(li => seen.has(li.dataset.v)).length;
    total.textContent = `見た動画 ${k}/${all.length}本`; clear.hidden = !k;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('.chk'); if (!b) return;
    const id = b.closest('li').dataset.v; if (seen.has(id)) seen.delete(id); else seen.add(id); putSeen(); paint();
  });
  hide.checked = !!load(K.hide, false);
  const hideNow = () => document.body.classList.toggle('hide-seen', hide.checked);
  hide.addEventListener('change', () => { save(K.hide, hide.checked); hideNow(); });
  clear.addEventListener('click', () => { if (confirm('すべての動画の見た印を外しますか？')) { seen.clear(); putSeen(); paint(); } });
  addEventListener('storage', e => { if (e.key === K.seen) { seen.clear(); load(K.seen, []).forEach(x => seen.add(x)); paint(); } });

  // 並べ替え: ドラッグ (マウス・タッチ) か、 ◀ ▶ で動かす。 シリーズごとに保存
  secs.forEach(sec => {
    const ol = sec.querySelector('ol.cards'), name = sec.dataset.s, sort = sec.querySelector('.sort'), reset = sec.querySelector('.reset');
    const base = [...ol.children].map(li => li.dataset.v), byId = Object.fromEntries([...ol.children].map(li => [li.dataset.v, li]));
    const cur = () => [...ol.children].map(li => li.dataset.v);
    const renum = () => [...ol.children].forEach((li, i) => { li.querySelector('.no').textContent = String(i + 1).padStart(2, '0'); });
    const store = () => { const o = cur(); if (same(o, base)) delete orders[name]; else orders[name] = o; save(K.order, orders); reset.hidden = same(o, base); renum(); };
    if (orders[name]) { merge(orders[name], base).forEach(x => ol.append(byId[x])); renum(); reset.hidden = same(cur(), base); }
    const setMode = on => { sec.classList.toggle('sorting', on); sort.setAttribute('aria-pressed', on); sort.textContent = on ? '並べ替えを終える' : '並べ替え'; };
    sort.addEventListener('click', () => setMode(!sec.classList.contains('sorting')));
    reset.addEventListener('click', () => { base.forEach(x => ol.append(byId[x])); store(); });
    // 並べ替え中は、 カードを押しても動画へ移らない
    ol.addEventListener('click', e => { if (sec.classList.contains('sorting') && e.target.closest('a.card')) e.preventDefault(); });
    ol.addEventListener('dragstart', e => { if (sec.classList.contains('sorting')) e.preventDefault(); });
    ol.addEventListener('click', e => {
      const b = e.target.closest('.mv button'); if (!b) return;
      const li = b.closest('li'), d = +b.dataset.d;
      if (d < 0 && li.previousElementSibling) ol.insertBefore(li, li.previousElementSibling);
      else if (d > 0 && li.nextElementSibling) ol.insertBefore(li.nextElementSibling, li);
      else return;
      store(); b.focus();
    });
    let drag = null, lastY = 0, raf = 0;
    const scroll = () => { if (!drag) return; const m = 70, sp = lastY < m ? -(m - lastY) / 4 : lastY > innerHeight - m ? (lastY - innerHeight + m) / 4 : 0; if (sp) scrollBy(0, sp); raf = requestAnimationFrame(scroll); };
    ol.addEventListener('pointerdown', e => {
      if (!sec.classList.contains('sorting') || e.button > 0 || e.target.closest('button')) return;
      const li = e.target.closest('li[data-v]'); if (!li) return;
      if (e.pointerType !== 'mouse' && !e.target.closest('.grip')) return; // タッチはつまみから (画面のスクロールと分けるため)
      e.preventDefault(); drag = li; lastY = e.clientY; li.classList.add('dragging'); ol.setPointerCapture(e.pointerId); raf = requestAnimationFrame(scroll);
    });
    ol.addEventListener('pointermove', e => {
      if (!drag) return; lastY = e.clientY;
      const t = [...ol.children].find(li => { if (li === drag) return false; const r = li.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
      if (!t) return;
      const ls = [...ol.children]; ol.insertBefore(drag, ls.indexOf(drag) < ls.indexOf(t) ? t.nextElementSibling : t);
    });
    const end = () => { if (!drag) return; drag.classList.remove('dragging'); drag = null; cancelAnimationFrame(raf); store(); };
    ol.addEventListener('pointerup', end); ol.addEventListener('pointercancel', end);
    sec.addEventListener('keydown', e => { if (e.key === 'Escape' && sec.classList.contains('sorting')) { setMode(false); sort.focus(); } });
  });
  paint(); hideNow();
})();
