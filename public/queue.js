/*
 * Offline donation queue. Plain logic, no DOM, so it can be tested in Node.
 * Rules:
 *  - each representative has their own queue (a shared phone never mixes them up);
 *  - an entry is removed only after the server accepted it, or refused it for a reason
 *    that retrying cannot fix (then it moves to a "rejected" list the user can review);
 *  - no internet, expired session (401), rate limit (429), timeout (408) or server error (5xx)
 *    keep the entry queued for the next attempt.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DonationQueue = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LEGACY = 'pending-donations';   // single shared queue used before this version
  const pendKey = uid => 'pending:' + uid;
  const rejKey = uid => 'rejected:' + uid;

  function createQueue(store) {
    const read = k => { try { return JSON.parse(store.getItem(k) || '[]'); } catch (e) { return []; } };
    const write = (k, v) => { if (v.length) store.setItem(k, JSON.stringify(v)); else store.removeItem(k); };
    // Retrying cannot help for these: the server looked at the entry and said no.
    const permanent = e => e && e.status >= 400 && e.status < 500 && ![401, 408, 429].includes(e.status);

    return {
      add(uid, payload) { const q = read(pendKey(uid)); q.push(payload); write(pendKey(uid), q); },
      count(uid) { return read(pendKey(uid)).length; },
      rejected(uid) { return read(rejKey(uid)); },
      discardRejected(uid, index) { const r = read(rejKey(uid)); r.splice(index, 1); write(rejKey(uid), r); },

      // Moves entries from the old shared queue to this representative, once.
      adoptLegacy(uid) {
        if (store.getItem(LEGACY) == null) return 0;
        const items = read(LEGACY); store.removeItem(LEGACY);
        if (!items.length) return 0;
        write(pendKey(uid), read(pendKey(uid)).concat(items));
        return items.length;
      },

      // send(payload) must return a promise and reject with an error carrying .status (HTTP) or .network.
      async flush(uid, send) {
        // Only flush removes entries, and callers must not run two flushes at once.
        // add() only appends, so the head is still the entry we sent when we come back.
        const out = { uploaded: 0, rejected: [], waiting: false, error: null };
        while (read(pendKey(uid)).length) {
          const head = read(pendKey(uid))[0];
          try {
            await send(head);
            out.uploaded++;
          } catch (e) {
            if (!permanent(e)) { out.waiting = true; out.error = e.message || 'Upload failed'; break; }
            const r = read(rejKey(uid)); r.push({ payload: head, error: e.message, at: Date.now() }); write(rejKey(uid), r);
            out.rejected.push(e.message);
          }
          const cur = read(pendKey(uid)); cur.shift(); write(pendKey(uid), cur);
        }
        return out;
      }
    };
  }
  return { createQueue };
});
