/* Ryan's Game Shelf: renders games.json, the visitor odometer and today's checklist. */
(() => {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const TODAY = Kit.today();

    // ---------- Fairy lights ----------
    (function lights() {
        const svg = $('lights');
        const NS = 'http://www.w3.org/2000/svg';
        const colors = ['#ffcf6b', '#ff8f6b', '#fff1b8', '#ffb35c', '#ffd9a0'];
        const strands = [[0, 300, 10, 46], [300, 620, 14, 52], [620, 900, 8, 44], [900, 1200, 12, 50]];
        let k = 0;
        for (const [x1, x2, y, sag] of strands) {
            const mx = (x1 + x2) / 2;
            const path = document.createElementNS(NS, 'path');
            path.setAttribute('d', `M${x1} ${y} Q${mx} ${y + sag * 2} ${x2} ${y}`);
            path.setAttribute('stroke', '#2a1a12'); path.setAttribute('stroke-width', '2'); path.setAttribute('fill', 'none');
            svg.appendChild(path);
            for (let i = 1; i < 9; i++) {
                const t = i / 9;
                const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
                const py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * y;
                const c = colors[k++ % colors.length];
                const g = document.createElementNS(NS, 'g');
                g.setAttribute('class', 'bulb');
                g.style.animationDelay = `${(k * 0.37) % 3}s`;
                g.innerHTML = `<circle cx="${px}" cy="${py + 9}" r="14" fill="${c}" opacity=".22"/><rect x="${px - 2.5}" y="${py}" width="5" height="4" fill="#2a1a12"/><ellipse cx="${px}" cy="${py + 9}" rx="4.5" ry="6" fill="${c}"/>`;
                svg.appendChild(g);
            }
        }
    })();

    // ---------- Clock ----------
    function clock() {
        const now = new Date();
        const h = (now.getHours() % 12) + now.getMinutes() / 60, m = now.getMinutes();
        const hand = (id, ang, len) => { const a = (ang - 90) * Math.PI / 180; $(id).setAttribute('d', `M20 20 L${20 + Math.cos(a) * len} ${20 + Math.sin(a) * len}`); };
        hand('clock-h', h * 30, 8); hand('clock-m', m * 6, 12);
    }
    clock(); setInterval(clock, 30000);
    Kit.countdown($('countdown'));

    // ---------- Leona ----------
    $('cat').addEventListener('click', () => Kit.toast(['Leona: prrrrr...', 'Leona is busy napping.', 'Leona: *slow blink*', 'Leona: mrrp?'][Math.floor(Math.random() * 4)]));

    // ---------- Games ----------
    const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
    function saveOf(g) {
        if (!g.save) return null;
        try {
            const data = JSON.parse(localStorage.getItem(g.save.key));
            if (!data) return { played: false, streak: 0 };
            const hist = get(data, g.save.history) || {};
            return { played: !!hist[TODAY], streak: get(data, g.save.streak) || 0 };
        } catch { return null; }
    }
    function card(g) {
        const a = document.createElement('a');
        a.className = 'card';
        a.href = g.url;
        const s = saveOf(g);
        a.innerHTML = `
            ${Math.random() < 0.5 ? '<span class="pin"></span>' : `<span class="washi" style="background-color:${g.tape}"></span>`}
            ${g.isNew ? '<span class="new">new!</span>' : ''}
            <div class="shot"><span class="fallback"></span><img alt="" loading="lazy"></div>
            <h3></h3>
            <p></p>
            <div class="tags">${g.tags.map((t) => `<span>${t}</span>`).join('')}</div>
            <div class="card-foot"><span class="play">Play →</span><span class="visits" data-key="${g.counter || ''}"></span></div>
            ${s && s.played ? '<span class="stamp">played today ✓</span>' : ''}`;
        a.querySelector('h3').textContent = g.title;
        a.querySelector('p').textContent = g.pitch;
        a.querySelector('.fallback').textContent = g.title;
        const img = a.querySelector('img');
        img.addEventListener('error', () => { img.remove(); });
        img.src = g.preview;
        img.alt = `${g.title} preview`;
        return a;
    }
    function checklist(games) {
        const ul = $('checklist');
        let n = 0, done = 0;
        games.forEach((g) => {
            const li = document.createElement('li');
            const s = saveOf(g);
            const isDone = !!(s && s.played);
            n++; if (isDone) done++;
            li.className = isDone ? 'done' : '';
            li.innerHTML = `<span class="box">${isDone ? '✓' : ''}</span><a></a>${s && s.streak > 1 ? `<span class="streak">🔥${s.streak}</span>` : ''}`;
            li.querySelector('a').textContent = g.title;
            li.querySelector('a').href = g.url;
            ul.appendChild(li);
        });
        $('check-count').textContent = `${done}/${n}`;
    }

    // ---------- Visitor odometer ----------
    function odometer(n) {
        const el = $('odometer');
        const digits = String(n).padStart(5, '0').split('');
        el.innerHTML = '';
        digits.forEach((d, i) => {
            const s = document.createElement('span');
            s.textContent = d;
            s.className = 'roll';
            s.style.animationDelay = `${i * 0.08}s`;
            el.appendChild(s);
        });
        el.setAttribute('aria-label', `${n} visitors`);
    }
    async function counts(games, hit) {
        if (hit) await Kit.counter.hit('hub-visits');
        const keys = games.map((g) => g.counter).filter(Boolean);
        const [hub, ...vals] = await Kit.counter.getMany(['hub-visits', ...keys]);
        if (hub === null && vals.every((v) => v === null)) { $('counter-sub').textContent = 'the counter is napping right now'; return; }
        const per = {};
        keys.forEach((k, i) => { per[k] = vals[i] || 0; });
        const gamesTotal = Object.values(per).reduce((a, b) => a + b, 0);
        odometer((hub || 0) + gamesTotal);
        $('counter-sub').textContent = `${(hub || 0).toLocaleString()} visit${hub === 1 ? '' : 's'} to this shelf · ${gamesTotal.toLocaleString()} to the games`;
        document.querySelectorAll('.visits[data-key]').forEach((el) => {
            const v = per[el.dataset.key];
            if (v) el.textContent = `👀 ${v.toLocaleString()} visit${v === 1 ? '' : 's'}`;
        });
    }

    fetch('games.json', { cache: 'no-cache' })
        .then((r) => r.json())
        .then(({ games }) => {
            const box = $('cards');
            games.forEach((g) => box.appendChild(card(g)));
            checklist(games);
            /* One shelf visit per browser per day, then read the totals */
            const k = 'kit-visit:hub';
            const fresh = localStorage.getItem(k) !== String(TODAY);
            if (fresh) localStorage.setItem(k, String(TODAY));
            counts(games, fresh);
        })
        .catch(() => { $('cards').textContent = 'The shelf fell over. Try reloading!'; });
})();
