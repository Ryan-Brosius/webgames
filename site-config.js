/* ==========================================================================
   ONE config file for every game on ryanbrosius.com.
   Games load it from https://ryanbrosius.com/webgames/site-config.js

   ADS: paste your AdSense publisher ID ('ca-pub-...') into adsenseClient,
        and the ad unit IDs into adSlots. Empty = no ads load anywhere.
        (Determindle never loads ads: it's a non-commercial fan game.)

   STATS: 'abacus' works today with no account (free public counter API).
          To move to your own Cloudflare Worker, deploy /backend
          (see backend/DEPLOY.md) and set:
            statsBackend: { type: 'worker', base: 'https://YOUR-WORKER.workers.dev' }
   ========================================================================== */
window.SITE_CONFIG = {
    adsenseClient: '',                 // e.g. 'ca-pub-1234567890123456'
    adSlots: {
        belowGame: '',                 // display ad unit under the game board
        endCard: ''                    // display ad unit in the results panel
    },
    statsBackend: {
        type: 'abacus',
        base: 'https://abacus.jasoncameron.dev',
        namespace: 'ryanbrosius.com'
    }
};
