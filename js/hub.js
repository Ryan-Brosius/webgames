/* Web Games hub: renders games.json as cards and shows a small anonymous visitor count. */
(() => {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const TODAY = Kit.today();
    Kit.countdown($('countdown'));

    const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
    function playedToday(g) {
        if (!g.save) return false;
        try {
            const data = JSON.parse(localStorage.getItem(g.save.key));
            return !!(data && (get(data, g.save.history) || {})[TODAY]);
        } catch { return false; }
    }

    function card(g) {
        const a = document.createElement('a');
        a.className = 'card';
        a.href = g.url;
        a.innerHTML = '<div class="shot"><img alt="" loading="lazy"></div><h2></h2><p></p>';
        const img = a.querySelector('img');
        img.addEventListener('error', () => img.remove());
        img.src = g.preview;
        img.alt = `${g.title} preview`;
        const h = a.querySelector('h2');
        h.textContent = g.title;
        if (playedToday(g)) h.insertAdjacentHTML('beforeend', '<span class="chip done">played today ✓</span>');
        else if (g.isNew) h.insertAdjacentHTML('beforeend', '<span class="chip new">new</span>');
        a.querySelector('p').textContent = g.pitch;
        return a;
    }

    /* Totals: shelf + every game. Daily buckets are plain counters named hub-day-<day number>. */
    const dayKey = (d) => `hub-day-${d}`;
    async function visitors(games, hit) {
        if (hit) await Promise.all([Kit.counter.hit('hub-visits'), Kit.counter.hit(dayKey(TODAY))]);
        const keys = ['hub-visits', ...games.map((g) => g.counter).filter(Boolean)];
        const vals = await Kit.counter.getMany(keys);
        if (vals.every((v) => v === null)) { $('visits').textContent = 'visits: —'; return; }
        const total = vals.reduce((a, b) => a + (b || 0), 0);
        $('visits').textContent = `${total.toLocaleString()} visits so far`;
        const days = Array.from({ length: 7 }, (_, i) => TODAY - 6 + i);
        const counted = days.filter((d) => d >= 1);
        const dv = await Kit.counter.getMany(counted.map(dayKey));
        if (dv.every((v) => v === null)) return;
        const per = {};
        counted.forEach((d, i) => { per[d] = dv[i] || 0; });
        week(days, per);
    }

    /* Tiny hand-drawn bar chart: one bar per day, label + count on hover or tap */
    function week(days, per) {
        const svg = $('week-svg'), cap = $('week-cap');
        const NS = 'http://www.w3.org/2000/svg';
        const max = Math.max(1, ...Object.values(per));
        const midnight = new Date(); midnight.setHours(12, 0, 0, 0);
        const dateOf = (d) => new Date(midnight.getTime() - (TODAY - d) * 864e5);
        const fmt = (d) => dateOf(d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
        const weekTotal = Object.values(per).reduce((a, b) => a + b, 0);
        const defaultCap = `this page, last 7 days: ${weekTotal.toLocaleString()}`;
        const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
        svg.textContent = '';
        let picked = null;
        days.forEach((d, i) => {
            const x = 6 + i * 27, w = 17, base = 48;
            const has = d in per;
            const v = has ? per[d] : 0;
            const h = has ? Math.max(3, Math.round((v / max) * 40)) : 40;
            const bar = el('rect', { x, y: base - h, width: w, height: h, rx: 2, class: 'bar' + (!has ? ' none' : d === TODAY ? ' today' : '') });
            svg.appendChild(bar);
            const lbl = el('text', { x: x + w / 2, y: 61, class: 'lbl' });
            lbl.textContent = dateOf(d).toLocaleDateString(undefined, { weekday: 'narrow' });
            svg.appendChild(lbl);
            const text = has ? `${fmt(d)}: ${v.toLocaleString()} visit${v === 1 ? '' : 's'}` : `${fmt(d)}: before counting started`;
            const hitArea = el('rect', { x: x - 5, y: 0, width: w + 10, height: 64, class: 'hit' });
            const t = el('title', {}); t.textContent = text; hitArea.appendChild(t);
            const show = () => { svg.querySelectorAll('.bar.on').forEach((b) => b.classList.remove('on')); if (has) bar.classList.add('on'); cap.textContent = text; };
            hitArea.addEventListener('pointerenter', show);
            hitArea.addEventListener('click', () => { if (picked === d) { picked = null; bar.classList.remove('on'); cap.textContent = defaultCap; } else { picked = d; show(); } });
            hitArea.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && picked === null) { bar.classList.remove('on'); cap.textContent = defaultCap; } });
            svg.appendChild(hitArea);
        });
        svg.appendChild(el('path', { d: 'M2 48 L194 48', class: 'base' }));
        cap.textContent = defaultCap;
        $('week').hidden = false;
    }

    fetch('games.json', { cache: 'no-cache' })
        .then((r) => r.json())
        .then(({ games }) => {
            const box = $('cards');
            games.forEach((g) => box.appendChild(card(g)));
            /* One hub visit per browser per day (anonymous +1, nothing stored about you) */
            const k = 'kit-visit:hub';
            const fresh = localStorage.getItem(k) !== String(TODAY);
            if (fresh) localStorage.setItem(k, String(TODAY));
            visitors(games, fresh);
        })
        .catch(() => { $('cards').textContent = 'Couldn\'t load the games. Try reloading!'; });
})();
