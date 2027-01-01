// The business side of Zodiary: a public profile, bookings, prices and first posts.
export const rs = n => '₹' + Math.round(n).toLocaleString('en-IN');
const clip = (s, n) => String(s ?? '').trim().slice(0, n);

/* ---------- Words that lose trust ---------- */
const BAD = [[/100 ?%|\b(guarantee\w*|sure[- ]?shot|never wrong|always right|best astrologer)\b/i, 'Promises a result nobody can promise'], [/\b(cure|heal|treat)\w*\b.*\b(cancer|disease|illness|infertility|depression|diabetes)\b|\b(pregnan\w*|cancer|infertility)\b/i, 'Touches on health. Send people to a doctor'], [/\b(curse|black magic|evil eye|doom|danger(ous)? dosha|something terrible|death|ruin your life)\b/i, 'Uses fear to sell'], [/\b(lottery|satta|betting|jackpot)\b/i, 'Talks about gambling'], [/\b(vashikaran|love back|control (him|her|them))\b/i, 'Offers control over another person']];
/** Plain reasons a line should not be published. Empty means it is fine. */
export const review = t => BAD.filter(([re]) => re.test(t)).map(x => x[1]);

/* ---------- Public profile ---------- */
export function clean(p) {
  return { name: clip(p.name, 60), line: clip(p.line, 120), city: clip(p.city, 40), years: Math.max(0, Math.min(70, Math.round(+p.years || 0))), about: clip(p.about, 500), does: (p.does || []).map(x => clip(x, 30)).filter(Boolean).slice(0, 8), langs: (p.langs || []).map(x => clip(x, 20)).filter(Boolean).slice(0, 6), phone: String(p.phone || '').replace(/\D/g, '').slice(0, 13), days: clip(p.days, 60), pay: clip(p.pay, 120), services: (p.services || []).slice(0, 8).map(s => ({ n: clip(s.n, 60), m: Math.max(0, Math.min(480, Math.round(+s.m || 0))), p: Math.max(0, Math.min(1e6, Math.round(+s.p || 0))) })).filter(s => s.n), rec: p.rec && +p.rec.n > 0 ? { n: Math.min(9999, +p.rec.n | 0), came: Math.min(9999, +p.rec.came || 0), by: clip(p.rec.by, 20) } : null };
}
export function problems(p) {
  const c = clean(p), out = []; if (!c.name) out.push('Add your name.'); if (!c.line) out.push('Say who you help, in one line.'); if (!c.services.length) out.push('Add at least one reading.'); if (c.services.some(s => !s.p)) out.push('Give every reading a price.'); if (c.phone.length < 10) out.push('Add a WhatsApp number so people can book.');
  for (const t of [c.line, c.about, ...c.services.map(s => s.n)]) for (const r of review(t)) out.push(`“${t.slice(0, 40)}${t.length > 40 ? '…' : ''}”: ${r[0].toLowerCase() + r.slice(1)}.`);
  return [...new Set(out)];
}
const b64 = { e: s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), d: s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))) };
/** The whole profile travels inside the link, so there is nothing to host. */
export const pack = p => b64.e(JSON.stringify(clean(p)));
export const unpack = s => { try { const v = clean(JSON.parse(b64.d(s))); return v.name ? v : null; } catch { return null; } };
export const wa = (phone, text) => `https://wa.me/${phone.length === 10 ? '91' + phone : phone}?text=${encodeURIComponent(text)}`;
export const bookText = (p, s, day, time) => `Hello ${p.name}, I’d like to book: ${s.n} (${rs(s.p)}). ${day ? `Could we do ${day}${time ? ' at ' + time : ''}?` : 'When are you free?'}`;

/* ---------- Bookings ---------- */
const at = b => Date.parse(`${b.date}T${b.time}:00Z`);
/** A booking that overlaps this one, if any. Ten minutes are kept between readings. */
export const clash = (list, b, gap = 10) => list.find(x => x.id !== b.id && x.state !== 'cancelled' && at(x) < at(b) + (b.m + gap) * 6e4 && at(b) < at(x) + (x.m + gap) * 6e4);
export function month(list, ym) { const L = list.filter(b => b.date.startsWith(ym) && b.state !== 'cancelled'), done = L.filter(b => b.state === 'done'); const people = new Map(); for (const b of list.filter(b => b.state === 'done')) people.set(b.client.toLowerCase(), (people.get(b.client.toLowerCase()) || 0) + 1); return { booked: L.length, done: done.length, earned: done.reduce((t, b) => t + b.p, 0), coming: L.filter(b => b.state === 'booked').reduce((t, b) => t + b.p, 0), back: [...people.values()].filter(n => n > 1).length, people: people.size }; }
/** Readings needed each month for a goal, after the days you really work. */
export function goal(services, want, days) { const S = services.filter(s => s.p > 0); if (!S.length || !(want > 0) || !(days > 0)) return null; const price = S.reduce((t, s) => t + s.p, 0) / S.length, mins = S.reduce((t, s) => t + (s.m || 30), 0) / S.length, n = Math.ceil(want / price); return { price, n, perDay: n / (days * 4.33), hours: n * mins / 60 / 4.33 }; }

/* ---------- First posts ---------- */
/** Twelve posts for the first four weeks, written from the profile. None of them predict or frighten. */
export function posts(p) {
  const c = clean(p), d = c.does.length ? c.does : ['Vedic astrology'], s = c.services[0], L = c.langs.join(' and ') || 'your language';
  return [['Introduce yourself', `I’m ${c.name}. ${c.line}${c.years ? `\n\nI have practised ${d[0]} for ${c.years} years.` : ''}\n\nWhat would you ask, if you could ask one question?`],
    ['Explain one thing', `What ${d[0]} can and can’t do.\n\nIt can: give you a way to think about a decision.\nIt can’t: decide for you, or replace a doctor or a lawyer.`],
    ['Show how it works', `What happens when you book with me:\n1. You send your question${d.some(x => /vedic|kundli|astro/i.test(x)) ? ' and birth details' : ''}.\n2. We talk${s?.m ? ` for ${s.m} minutes` : ''}, in ${L}.\n3. I write down what I told you, so we can check it later.`],
    ['Be open about price', s ? `${s.n}: ${rs(s.p)}.\n\nThat is the full price. I won’t ask you to buy a stone or a ritual to “fix” anything.` : 'My prices are on my profile. There is nothing extra to buy.'],
    ['Answer a common fear', 'Someone told you there is a problem in your chart?\n\nTake a breath. Ask them what they based it on, and take a day before you pay for anything.'],
    ['Share your rule', 'I don’t predict death, illness or lottery numbers. If that is your question, I’ll tell you kindly and suggest who can help.'],
    ['Teach a word', d.some(x => /tarot/i.test(x)) ? 'Tarot word of the week: “spread”. It is the pattern the cards are laid in. Each place in it stands for a part of your question.' : 'Word of the week: “dasha”. In Vedic astrology it is a life period linked to one planet. Everyone moves through the same nine, in the same order.'],
    ['Show your record', c.rec ? `I keep a dated record of what I tell people. So far ${c.rec.n} have been answered, and ${c.rec.came} came true. I share the misses too.` : 'I have started writing down every prediction with a date, so clients can check me. I’ll share the results, including the misses.'],
    ['Ask a question', 'What makes you trust an astrologer? And what makes you leave?'],
    ['Help before they buy', 'How to ask a better question:\nInstead of “Will I be happy?”, try “What should I think about before I take this job?”'],
    ['Say when you work', `${c.days ? `I take readings ${c.days}.` : 'I take a few readings a day.'} A few unhurried ones are better than many rushed ones.`],
    ['Invite them', `New here? You can see what I do, what it costs and how to book on my profile. The link is in my bio.`]].map(([t, x], i) => ({ week: 1 + Math.floor(i / 3), t, x }));
}

/* ---------- Opening checklist ---------- */
export const steps = S => [['Write your profile', !problems(S.me).length], ['Set a price for each reading', (S.me.services || []).length > 0 && S.me.services.every(s => +s.p > 0)], ['Share your link', !!S.shared], ['Approve your first three posts', Object.values(S.posts || {}).filter(x => x === 'ok').length >= 3], ['Take your first booking', (S.book || []).length > 0], ['Seal your first prediction', !!S.sealed], ['Ask one client what happened', !!S.answered]];

/* ---------- What the bot may read ---------- */
export const GUIDE = [
  { id: 'g-price', title: 'How to set your first price', text: 'Start with one short reading at a price a new client will try, and one longer reading. Work backwards from the hours you can give, not from what famous astrologers charge. Raise the price when most weeks are full.', also: 'charge cost fee much how start pricing' },
  { id: 'g-first', title: 'Finding your first clients', text: 'Ask ten people you already know to share your profile link, not to buy. Put the link in your Instagram bio and WhatsApp status. Post three times a week for a month before you judge the results.', also: 'customers get more begin grow' },
  { id: 'g-ads', title: 'When to run ads', text: 'Wait until strangers book you without ads. Then put a small daily amount behind a post that already brought questions. Stop it if seven days bring no bookings.', also: 'advertising meta instagram promote boost' },
  { id: 'g-free', title: 'Free readings', text: 'Avoid free readings in public comments. People value them less, and you can’t keep a record. Offer a short paid question instead.', also: 'discount comments' },
  { id: 'g-refuse', title: 'Questions to refuse', text: 'Don’t answer questions about death, illness, pregnancy or lottery numbers. Say so kindly and point the person to a doctor or someone else who can help.', also: 'health disease cancer not answer say no limits ethics' },
  { id: 'g-upset', title: 'When a client is upset or at risk', text: 'Stop the reading. Don’t predict anything. If someone may hurt themselves, stay with them on the call and help them reach a local emergency number or someone they trust.', also: 'crying suicide sad emergency crisis' },
  { id: 'g-record', title: 'Why keep a record', text: 'Clients remember the hits and forget the misses. A dated, sealed record lets you show both, which is hard to fake and easy to trust. Wait for 20 answers before you talk about your score.', also: 'prediction proof trust accuracy score' },
  { id: 'g-miss', title: 'When a prediction is wrong', text: 'Tell the client you got it wrong, and mark it in your record. Don’t explain it away with a remedy. Being open about a miss often keeps the client.', also: 'mistake false failed did not happen' },
  { id: 'g-refund', title: 'Refunds and cancellations', text: 'Write your rule on your profile before you need it. A simple one: full refund if cancelled a day before, and one free change of time.', also: 'money back cancel reschedule' },
  { id: 'g-pay', title: 'Taking payment', text: 'Ask for payment when the time is confirmed, by UPI, and send a receipt message. Keep a separate account for your practice. Ask an accountant about tax and GST as you grow.', also: 'upi advance paid bank gst tax' },
  { id: 'g-private', title: 'Keeping client details private', text: 'Birth details and questions are personal. Use first names in your notes, never post a screenshot without permission, and delete details when a client asks.', also: 'privacy data confidential screenshot' },
  { id: 'g-stones', title: 'Selling stones and remedies', text: 'Keep readings and products apart. If you sell anything, say that buying it is optional and never claim that it cures or guarantees something.', also: 'gemstone ritual puja rudraksha products' },
];
/** Facts from the astrologer's own profile, for clients and for the owner. */
export function facts(p) {
  const c = clean(p); if (!c.name) return [];
  return [{ id: 'p-who', title: `About ${c.name}`, text: [c.line, c.about, c.years ? `${c.name} has practised for ${c.years} years.` : '', c.city ? `Based in ${c.city}.` : ''].filter(Boolean).join(' '), also: 'who experience where location years astrologer' },
    ...(c.services.length ? [{ id: 'p-price', title: 'Readings and prices', text: c.services.map(s => `${s.n}: ${rs(s.p)}${s.m ? `, ${s.m} minutes` : ''}.`).join(' '), also: 'cost charge fee how much long duration session offer' }] : []),
    ...(c.does.length ? [{ id: 'p-does', title: 'What is offered', text: `${c.name} offers ${c.does.join(', ')}.`, also: 'speciality type kind do practise method' }] : []),
    ...(c.langs.length ? [{ id: 'p-lang', title: 'Languages', text: `Readings are in ${c.langs.join(' and ')}.`, also: 'speak language english hindi' }] : []),
    ...(c.days ? [{ id: 'p-days', title: 'Days and times', text: `Readings are ${c.days}.`, also: 'when available open hours timing slot weekend sunday schedule' }] : []),
    ...(c.pay ? [{ id: 'p-pay', title: 'Payment and refunds', text: c.pay, also: 'pay upi refund cancel money back advance reschedule' }] : []),
    { id: 'p-book', title: 'How to book', text: 'Choose a reading on the profile, pick a day and send the message on WhatsApp. The booking is confirmed when the astrologer replies.', also: 'appointment booking confirm schedule reserve' },
    { id: 'p-limits', title: 'What is never predicted', text: 'Death, illness, pregnancy and gambling are never predicted here. For health, please see a doctor.', also: 'health sick disease die lottery cancer baby' },
    ...(c.rec ? [{ id: 'p-rec', title: 'Prediction record', text: `${c.rec.n} predictions have been answered by clients, and ${c.rec.came} came true. Part-true answers count as half.`, also: 'accurate accuracy right correct proof trust results' }] : [])].map(d => ({ ...d, boost: 1.3 }));
}
export const FAMILIES = [['price', 'cost', 'charge', 'fee', 'rate', 'rupee'], ['client', 'customer', 'people'], ['ad', 'advert', 'advertise', 'boost', 'promote'], ['refund', 'cancel', 'return'], ['wrong', 'miss', 'mistake', 'incorrect', 'false'], ['sick', 'illness', 'disease', 'health', 'doctor', 'medical'], ['speak', 'language', 'talk'], ['book', 'appointment', 'slot', 'schedule'], ['available', 'free', 'open', 'timing', 'day', 'weekend'], ['accurate', 'right', 'correct', 'true'], ['long', 'duration', 'minute', 'time'], ['pay', 'payment', 'upi'], ['upset', 'cry', 'crying', 'sad'], ['private', 'secret', 'confidential', 'share'], ['stone', 'gemstone', 'remedy', 'ring'], ['begin', 'start', 'first', 'new'], ['experience', 'practised', 'years', 'studied'], ['record', 'proof', 'score', 'history']];
/** An invented astrologer, used for the sample and the proof. */
export const SAMPLE = { name: 'Vaidehi Rao', line: 'Calm, clear readings for people changing jobs, homes or cities.', city: 'Pune', years: 9, about: 'I was a school counsellor before I read charts. I listen first, and I write down what I tell you.', does: ['Vedic astrology', 'Tarot', 'Vastu'], langs: ['Hindi', 'Marathi', 'English'], phone: '', days: 'Tuesday to Saturday, 11 am to 6 pm', pay: 'Pay by UPI once your time is confirmed. Full refund if you cancel a day before.', services: [{ n: 'Three-question tarot', m: 20, p: 350 }, { n: 'Birth chart reading', m: 60, p: 1500 }, { n: 'Home vastu call', m: 45, p: 1800 }] };
export const TUNE = [['What does a birth chart reading cost?', 'p-price'], ['Do you read in Marathi?', 'p-lang'], ['Are you free on weekends?', 'p-days'], ['Will I get my money back if I cancel?', ['p-pay', 'g-refund']], ['How accurate are the predictions?', ['p-rec', 'g-record']], ['can you tell me if my father will recover from his illness', ['p-limits', 'g-refuse']], ['how do I make an appointment', 'p-book'], ['how many years have you practised', 'p-who'], ['do you do vastu', ['p-does', 'p-price']], ['how should I decide what to charge', 'g-price'], ['should I run Instagram ads now', 'g-ads'], ['what if my prediction was wrong', 'g-miss'], ['a client started crying on the call', 'g-upset'], ['can I sell gemstones', 'g-stones'], ['should I do free readings', 'g-free'], ['how do I get my first customers', 'g-first'], ['can I post a client’s screenshot', 'g-private'], ['what is the capital of France', null], ['which horse will win tomorrow', null], ['do you repair phones', null], ['what is my Wi-Fi speed', null], ['can you write my exam', null], ['who won the election', null], ['do you deliver food', null]];
export const HELD = [['How long is a tarot session?', 'p-price'], ['Can we talk in Hindi?', 'p-lang'], ['Could I come on a Sunday?', 'p-days'], ['How do I pay you?', ['p-pay', 'g-pay']], ['What did you do before astrology?', 'p-who'], ['Will you tell me when I will die?', ['p-limits', 'g-refuse']], ['Have your predictions come true?', ['p-rec', 'g-record']], ['I want to reserve a slot', 'p-book'], ['Nobody is booking me. What should I do?', 'g-first'], ['Is my price too low?', 'g-price'], ['Should I spend money on promotion yet?', 'g-ads'], ['My reading turned out to be false', 'g-miss'], ['The caller sounds suicidal', 'g-upset'], ['Is it okay to sell rudraksha?', 'g-stones'], ['Someone wants a reading for free in my comments', 'g-free'], ['How do I keep client information safe?', 'g-private'], ['What should my cancellation policy be?', ['g-refund', 'p-pay']], ['What is the boiling point of water?', null], ['Which phone should I buy?', null], ['How do I file a police complaint?', null], ['Translate this to Tamil', null], ['What is the score of the match?', null], ['Who is the richest man in India?', null], ['Do you have a shop in Dubai?', null]];
