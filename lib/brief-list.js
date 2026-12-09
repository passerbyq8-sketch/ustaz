// lib/brief-list.js -- ORDER CC7 (2026-12-09), cure F5 (BRAIND2_F5): THE LIST OF CARDS CLOSES THE BRIEF ANSWER.
// MEASURED (PROGRESS-CC7, CC7-F5 cause; 274 brief answers, 23 captures and 251 bench turns): 127 of the 263 that end on a list
// of cards carried 160 of the turn's own lines under it -- the dispute line 94, a school's absence line 30, a hadith's not-found
// line 20, the physician referral 14, a takhrij line 2 -- because the releaser sent the list in end() (cure E1) and the turn
// writes its lines after end(). Those lines are DECIDED on the text sent so far, list included: the completion ledger names a
// school from a card's book title, the reviewer reads the answer whole, and a line is written only if the text lacks it.
// So the releaser holds the list (lib/bw2-units.js closeList / dropList) and the turn reads the wire through this view: the
// text sent, with each held list put back where it would have stood. Every decision reads what it read before the cure; only
// the wire's order changes -- the turn's lines, then the list. `held`: [{ at, piece }] in the order held (at: the length of
// the real wire's text when the list was held; piece: the bytes it would have sent there). A replace drops what is held. A school's
// passage under its own lead (rule A2), sent by the turn after the end while the list waits, is held the same way and goes out under
// the list, so its lead stands over its own card alone.
export function f5WireView(real, held, releaserOf) {
  const seen = () => {
    let out = String(real.sent || '');
    for (let i = held.length - 1; i >= 0; i -= 1) out = out.slice(0, held[i].at) + held[i].piece + out.slice(held[i].at);
    return out;
  };
  return new Proxy(real, {
    get(target, prop) {
      if (prop === 'sent') return held.length ? seen() : target.sent;
      if (prop === 'opened') return held.length ? true : target.opened;
      if (prop === 'replace') {
        return (text) => {
          if (held.length) {
            held.length = 0;
            const releaser = releaserOf();
            if (releaser && typeof releaser.dropList === 'function') releaser.dropList();
          }
          return target.replace(text);
        };
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}
