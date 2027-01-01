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

  // まとめてダウンロード: 全動画を 1 つの ZIP (無圧縮。 mp4 はもう圧縮済み) にする。
  // 保存先を選べるブラウザ (Chrome・Edge) は選んだファイルへ順に書き、 ほかはブラウザの中で組み立ててから保存する
  const tools = document.querySelector('.tools');
  if (tools && window.fetch && window.TextEncoder) {
    const ZIP = 'AIラボ_全動画', FILE = 'ai-lab-videos.zip', n = items().length; // 保存名は英数字 (日本語だと名前を捨てるブラウザがあるため)。 中のフォルダ名は日本語
    const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'dlAll';
    const st = document.createElement('span'); st.className = 'dlst'; st.hidden = true;
    const bar = document.createElement('progress'); bar.max = 1; bar.value = 0; bar.setAttribute('aria-label', 'ダウンロードの進み具合');
    const msg = document.createElement('span'); st.append(bar, msg);
    const idle = () => { btn.textContent = `全${n}本をまとめてダウンロード（ZIP）`; btn.classList.remove('on'); };
    idle(); tools.insertBefore(st, tools.querySelector('.hint')); tools.insertBefore(btn, st);

    const mb = x => `${(x / 1048576).toFixed(x < 10485760 ? 1 : 0)}MB`;
    const pad = i => String(i).padStart(2, '0');
    const clean = s => s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim();
    let T = null; // CRC32 の表 (押されたときに作る)
    const crc32 = (c, b) => { for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return c; };
    // 1 本を取ってきて、 CRC と大きさを数えながら Blob にする
    const get = async (it, signal, onBytes) => {
      const r = await fetch(it.url, { signal });
      if (!r.ok) throw new Error(`${it.id} (HTTP ${r.status})`);
      const chunks = []; let c = -1, size = 0;
      const eat = b => { c = crc32(c, b); size += b.length; chunks.push(b); onBytes(b.length); };
      if (r.body && r.body.getReader) { const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; eat(value); } }
      else eat(new Uint8Array(await r.arrayBuffer()));
      return { blob: new Blob(chunks), crc: (c ^ -1) >>> 0, size };
    };

    let run = null, url = null;
    const guard = e => { e.preventDefault(); e.returnValue = ''; };
    btn.addEventListener('click', async () => {
      if (run) { run.abort(); return; }
      const list = secs.flatMap((sec, si) => [...sec.querySelectorAll('li[data-v]')].map((li, i) => {
        const id = li.dataset.v, t = li.querySelector('.card strong');
        return { id, url: `./videos/${encodeURIComponent(id)}.mp4`, name: `${ZIP}/${pad(si + 1)}_${clean(sec.dataset.s || '')}/${pad(i + 1)}_${clean(t ? t.textContent : id) || id}.mp4` };
      }));
      // 保存先を先に選ぶ (ボタンを押した直後でないと開けないため)。 選べないブラウザや、 開けなかったときは組み立てて保存する
      let file = null;
      if (window.showSaveFilePicker) {
        try { file = await (await showSaveFilePicker({ suggestedName: FILE, types: [{ description: 'ZIP', accept: { 'application/zip': ['.zip'] } }] })).createWritable(); }
        catch (e) { if (e.name === 'AbortError') return; file = null; }
      }
      const ctrl = run = new AbortController(), signal = ctrl.signal;
      btn.textContent = 'ダウンロードを中止'; btn.classList.add('on'); st.hidden = false; bar.removeAttribute('value'); msg.textContent = '大きさを確かめています…';
      addEventListener('beforeunload', guard);
      let got = 0, total = 0, done = 0, drawn = false;
      const draw = () => { drawn = false; if (run !== ctrl) return; if (total) bar.value = Math.min(got / total, 1); else bar.value = done / list.length; msg.textContent = `ダウンロード中 ${done}/${list.length}本 · ${mb(got)}${total ? ` / ${mb(total)}` : ''}`; };
      const onBytes = k => { got += k; if (!drawn) { drawn = true; requestAnimationFrame(draw); } };
      try {
        const sizes = await Promise.all(list.map(it => fetch(it.url, { method: 'HEAD', signal }).then(r => +r.headers.get('content-length') || 0, () => 0)));
        if (signal.aborted) throw new DOMException('', 'AbortError');
        if (sizes.every(x => x > 0)) total = sizes.reduce((a, b) => a + b, 0);
        if (!file && !confirm(`全${list.length}本の動画${total ? `（合計 ${mb(total)}）` : ''}を、1つの ZIP ファイルにまとめてダウンロードします。\n通信量が多いので、Wi-Fi などでの利用をおすすめします。`)) throw new DOMException('', 'AbortError');
        if (!T) { T = new Int32Array(256); for (let k = 0; k < 256; k++) { let c = k; for (let j = 0; j < 8; j++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[k] = c; } }
        draw();
        const now = new Date(), tm = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1;
        const dt = (Math.max(now.getFullYear(), 1980) - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
        const enc = new TextEncoder(), parts = [], cds = [];
        const put = async ps => { if (file) await file.write(new Blob(ps)); else parts.push(...ps); };
        let off = 0;
        // 3 本ずつ先に取りに行き、 ZIP には一覧の順に入れる
        const q = []; let k = 0;
        const next = () => { if (k < list.length) { const p = get(list[k++], signal, onBytes); p.catch(() => {}); q.push(p); } };
        for (let j = 0; j < 3; j++) next();
        for (const it of list) {
          const d = await q.shift(); next();
          const nm = enc.encode(it.name);
          if (off + 30 + nm.length + d.size > 0xFFFFFFFF) throw new Error('ZIP が 4GB を超えるため、まとめられません');
          // ローカルファイルヘッダ (フラグ 0x0800 = 名前は UTF-8)
          const h = new DataView(new ArrayBuffer(30));
          h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
          h.setUint16(10, tm, true); h.setUint16(12, dt, true); h.setUint32(14, d.crc, true); h.setUint32(18, d.size, true); h.setUint32(22, d.size, true);
          h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
          await put([h, nm, d.blob]);
          // セントラルディレクトリの項目
          const c = new DataView(new ArrayBuffer(46));
          c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
          c.setUint16(12, tm, true); c.setUint16(14, dt, true); c.setUint32(16, d.crc, true); c.setUint32(20, d.size, true); c.setUint32(24, d.size, true);
          c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
          cds.push(c, nm);
          off += 30 + nm.length + d.size; done++; draw();
        }
        const cdSize = cds.reduce((a, x) => a + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
        e.setUint32(0, 0x06054b50, true); e.setUint16(8, list.length, true); e.setUint16(10, list.length, true); e.setUint32(12, cdSize, true); e.setUint32(16, off, true);
        await put([...cds, e]);
        if (file) { await file.close(); file = null; msg.textContent = `保存しました（${list.length}本 · ${mb(off + cdSize + 22)}）`; }
        else {
          if (url) URL.revokeObjectURL(url);
          const u = url = URL.createObjectURL(new Blob(parts, { type: 'application/zip' }));
          const a = document.createElement('a'); a.href = u; a.download = FILE; document.body.append(a); a.click(); a.remove();
          setTimeout(() => { URL.revokeObjectURL(u); if (url === u) url = null; }, 600000);
          msg.textContent = `ZIP ができました（${list.length}本 · ${mb(off + cdSize + 22)}）。保存先はブラウザのダウンロード一覧で確かめられます`;
        }
        bar.value = 1;
      } catch (e) {
        ctrl.abort();
        if (file) { try { await file.abort(); } catch {} }
        const stop = e && e.name === 'AbortError';
        bar.value = 0; msg.textContent = stop ? 'ダウンロードを中止しました' : `ダウンロードに失敗しました（${e && e.message || e}）。通信を確かめて、もう一度お試しください`;
      } finally {
        run = null; idle(); removeEventListener('beforeunload', guard);
      }
    });
  }
})();
