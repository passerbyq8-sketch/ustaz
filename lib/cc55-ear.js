// CC55 U5 (addendum 6 of 2026-12-29): AN EAR FOR THE LEAD, ON THE PREVIEW ALONE. What a release held and what it did not send is seen nowhere: the log has numbers and closed words and no text, and must not have any. MEASURED (LIVE43): of six live
// questions the ruling or the exception did not reach the page on three, and which sentence fell could only be guessed. Where the switch is on, on a preview, the asker's own stream carries one event more, of the asker's own turn: each unit held (its
// words, the closed word of the reason, the ids of the rows it cites), each paragraph not sent, and the writer's whole text. The app reads no event it does not know by name (app.jsx handleEvent), so nothing of it is shown.
// IN PRODUCTION IT IS NEVER OPEN, whatever the switch says: it is open where VERCEL_ENV is the very word "preview" and nowhere else. Nothing of it goes to the log or to any store.
import { cureOn } from './cures.js';

export const EAR_EVENT = 'ezik_ear';

/** Is the ear open on this turn? An adult's written turn, on a preview, with the switch on; false in every other case. */
export function earOpen({ env = process.env, band = '', spoken = false } = {}) {
  return String((env && env.VERCEL_ENV) || '') === 'preview' && cureOn('ER', env) && band === 'adult' && spoken !== true;
}

/** The one frame, or '' where there is nothing to tell. */
export function earFrame(heard) {
  if (!heard || typeof heard !== 'object') return '';
  const units = (list) => (Array.isArray(list) ? list : []).map((one) => ({ ...(one.why ? { why: String(one.why) } : {}), text: String(one.text || ''), rows: (Array.isArray(one.rows) ? one.rows : []).map(String) }));
  return 'data: ' + JSON.stringify({ type: EAR_EVENT, held: units(heard.held), unsent: units(heard.unsent), written: String(heard.written || '') }) + '\n\n';
}
