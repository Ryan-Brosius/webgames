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

    async function visitors(games, hit) {
        if (hit) await Kit.counter.hit('hub-visits');
        const keys = ['hub-visits', ...games.map((g) => g.counter).filter(Boolean)];
        const vals = await Kit.counter.getMany(keys);
        if (vals.every((v) => v === null)) { $('visits').textContent = 'thanks for stopping by!'; return; }
        const total = vals.reduce((a, b) => a + (b || 0), 0);
        $('visits').textContent = `${total.toLocaleString()} visits so far`;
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
