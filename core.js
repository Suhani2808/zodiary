// Foretold engine: a prediction record that cannot be quietly edited, and a fair scorecard.

export const AREAS = ['Career', 'Relationships', 'Money', 'Study', 'Home', 'Travel', 'Other'];
const DAY = 864e5, d = s => Date.parse(s + 'T00:00:00Z');
export const days = (a, b) => Math.round((d(b) - d(a)) / DAY);

const BLOCK = [[/\b(die|death|dying|lifespan|suicide)\b/i, 'Foretold does not record predictions about death.'],
  [/\b(pregnan\w*|miscarriage|cancer|tumou?r|disease|surgery|illness|diagnos\w*|cure[ds]?)\b/i, 'Foretold does not record health predictions. Please suggest a doctor.'],
  [/\b(lottery|satta|betting|jackpot)\b/i, 'Foretold does not record gambling predictions.']];
const VAGUE = /\b(good|bad|better|positive|negative|changes?|opportunit\w+|challenges?|blessings?|energy|improve\w*|growth|success\w*|soon|something|some)\b/i;
const EVENT = /\b(offer|join\w*|sign\w*|marr\w+|engage\w*|move[sd]?|moving|buy\w*|sell\w*|sold|pass\w*|admission|admit\w*|promot\w*|transfer\w*|resign\w*|receive\w*|start\w*|launch\w*|visa|open\w*|complete\w*|get[s]? (a|an|the|into)|₹|rs\.?|\d)/i;

/** Can this be judged later? A prediction nobody can check is worth nothing to the client. */
export function review(p) {
  const stop = BLOCK.find(([re]) => re.test(p.text));
  if (stop) return { ok: false, blocked: true, notes: [stop[1]] };
  const n = [];
  if (p.text.trim().length < 12) n.push('Write the full prediction in one sentence.');
  else if (!EVENT.test(p.text) || (VAGUE.test(p.text) && !EVENT.test(p.text.replace(VAGUE, '')))) n.push('Name an event a client can point to, such as “gets a written job offer”.');
  if (!p.proof || p.proof.trim().length < 5) n.push('Say how the client will know it happened.');
  if (!p.from || !p.to || days(p.from, p.to) < 0) n.push('Choose a start and end date.');
  else if (days(p.from, p.to) > 366) n.push('Keep the window to a year or less.');
  if (!(p.sure >= 50 && p.sure <= 95)) n.push('Choose how sure you are, from 50 to 95.');
  if (!(p.chance >= 1 && p.chance <= 95)) n.push('Estimate how often this happens to people like this client anyway.');
  return { ok: !n.length, blocked: false, notes: n };
}

const sort = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]]));
export async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
/** Each entry is sealed with the one before it, like links in a chain. */
export async function add(log, entry) { const prev = log.at(-1)?.seal ?? 'start', body = { ...entry, prev }; return [...log, { ...body, seal: await sha(sort(body)) }]; }
/** Returns -1 if the record is intact, or the position of the first entry that was changed. */
export async function broken(log) {
  let prev = 'start';
  for (let i = 0; i < log.length; i++) { const { seal, ...body } = log[i]; if (body.prev !== prev || seal !== await sha(sort(body))) return i; prev = seal; }
  return -1;
}

/** Join predictions with their latest outcome. Corrections are added, never overwritten. */
export function list(log, today) {
  const res = new Map(log.filter(e => e.type === 'outcome').map(e => [e.of, e]));
  return log.filter(e => e.type === 'prediction').map(p => { const r = res.get(p.id); return { ...p, result: r?.result ?? null, state: r ? 'judged' : days(p.to, today) > 0 ? 'due' : days(today, p.from) > 0 ? 'ahead' : 'open' }; });
}
const VALUE = { yes: 1, partly: 0.5, no: 0 };
/** Brier score against chance: above 0 means the astrologer beat the ordinary odds. */
export function score(items) {
  const j = items.filter(p => p.result in VALUE), n = j.length;
  if (!n) return { n: 0 };
  const sum = f => j.reduce((t, p) => t + f(p), 0), o = p => VALUE[p.result];
  const brier = sum(p => (p.sure / 100 - o(p)) ** 2) / n, luck = sum(p => (p.chance / 100 - o(p)) ** 2) / n;
  const groups = [[50, 64], [65, 79], [80, 95]].map(([a, b]) => { const g = j.filter(p => p.sure >= a && p.sure <= b); return { a, b, n: g.length, said: g.length ? g.reduce((t, p) => t + p.sure, 0) / g.length : 0, came: g.length ? g.reduce((t, p) => t + o(p), 0) / g.length * 100 : 0 }; });
  const areas = AREAS.map(a => { const g = j.filter(p => p.area === a); return { a, n: g.length, came: g.reduce((t, p) => t + o(p), 0) }; }).filter(x => x.n);
  return { n, came: sum(o), rate: sum(o) / n, expected: sum(p => p.chance / 100), brier, luck, skill: luck ? 1 - brier / luck : 0, groups, areas, enough: n >= 20 };
}
export const followUp = (p, by) => `Hello ${p.client}, this is ${by || 'your astrologer'}. On ${p.made} I told you: “${p.text}” (by ${p.to}). Did it happen? You can reply Yes, Partly or No. An honest answer helps me serve you better.`;

/* ---- Birth chart basics. Short series from Jean Meeus, Astronomical Algorithms, ch. 47. ---- */
export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export const STARS = 'Ashwini,Bharani,Krittika,Rohini,Mrigashira,Ardra,Punarvasu,Pushya,Ashlesha,Magha,Purva Phalguni,Uttara Phalguni,Hasta,Chitra,Swati,Vishakha,Anuradha,Jyeshtha,Mula,Purva Ashadha,Uttara Ashadha,Shravana,Dhanishta,Shatabhisha,Purva Bhadrapada,Uttara Bhadrapada,Revati'.split(',');
const LORDS = [['Ketu', 7], ['Venus', 20], ['Sun', 6], ['Moon', 10], ['Mars', 7], ['Rahu', 18], ['Jupiter', 16], ['Saturn', 19], ['Mercury', 17]];
const M = [[0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],[0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],[2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],[0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],[4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],[2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],[2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665]];
const sin = x => Math.sin(x * Math.PI / 180), mod = x => ((x % 360) + 360) % 360;
export function moon(jd) {
  const T = (jd - 2451545) / 36525, L = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T, D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T, S = 357.5291092 + 35999.0502909 * T, A = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T, F = 93.272095 + 483202.0175233 * T - 0.0036539 * T * T, E = 1 - 0.002516 * T;
  let s = 3958 * sin(119.75 + 131.849 * T) + 1962 * sin(L - F);
  for (const [a, b, c, e, k] of M) s += k * E ** Math.abs(b) * sin(a * D + b * S + c * A + e * F);
  return mod(L + s / 1e6);
}
/** Birth date and time in Indian Standard Time. */
export function birth(date, time, today) {
  const ms = Date.parse(`${date}T${time}:00+05:30`); if (Number.isNaN(ms)) return null;
  const jd = ms / DAY + 2440587.5 + 69 / 86400, x = mod(moon(jd) - (23.853 + 1.39697 * (jd - 2451545) / 36525)), w = 360 / 27, i = Math.floor(x / w), used = x / w - i;
  let t = ms - LORDS[i % 9][1] * 365.25 * DAY * used, k = i, now = null;
  for (let n = 0; n < 9; n++, k++) { const [lord, y] = LORDS[k % 9], end = t + y * 365.25 * DAY; if (d(today) >= t && d(today) < end) now = { lord, until: new Date(end).toISOString().slice(0, 10) }; t = end; }
  return { sign: SIGNS[Math.floor(x / 30)], star: STARS[i], now, close: Math.min(used, 1 - used) * w < 0.1 };
}
