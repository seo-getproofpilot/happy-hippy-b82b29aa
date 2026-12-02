// Happy Hippy Photo Bus. One script, no dependencies.
// Prices, extras and booking rules live in the data block, so a change is one edit.
// Keep RULES in step with CONFIG in booking/Code.gs.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- intro: logo, then the bus drives across, then the page. Once per visit. ----------
  // ?intro replays it, ?nointro skips it (screenshots).
  (() => {
    const intro = document.getElementById('intro'); if (!intro) return;
    let seen = false; try { seen = sessionStorage.getItem('hh-intro') === '1'; } catch (e) {}
    const q = location.search;
    const ready = () => { document.body.classList.add('ready'); if (!reduce) { document.body.classList.add('flash'); setTimeout(() => document.body.classList.remove('flash'), 1000); } };
    if (reduce || q.includes('nointro') || (seen && !q.includes('intro'))) { intro.remove(); setTimeout(ready, 150); return; }
    document.body.classList.add('intro-on');
    let done = false;
    const end = () => {
      if (done) return; done = true;
      intro.classList.add('is-done'); document.body.classList.remove('intro-on'); ready();
      try { sessionStorage.setItem('hh-intro', '1'); } catch (e) {}
      setTimeout(() => intro.remove(), 700);
    };
    const t = setTimeout(end, 5100);
    intro.addEventListener('click', () => { clearTimeout(t); end(); });
  })();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- data ----------
  const PACKAGES = [
    { id: 'daydream', cls: 'day', img: 'p-picnic', alt: 'Friends celebrating at an outdoor daytime party', name: 'Desert Daydream', hours: 2, price: 795,
      tag: 'Sweet and simple. Made for birthdays, grad parties and Saturday afternoons.',
      items: ['Everything every package includes', '2 hours of unlimited sessions', 'Themed props', 'A strip designed for your party'] },
    { id: 'golden', cls: 'gold', img: 'p-vw-sunset-wedding', alt: 'A bride and groom beside a vintage VW bus at sunset', name: 'Golden Hour Hippy', hours: 3, price: 1095, flag: 'Our flagship',
      tag: 'Our favorite. Three hours and the full boho setup for weddings, quinces and Saturday nights.',
      items: ['Everything in Desert Daydream', 'A third hour', 'Boho outdoor set around the bus', 'Premium props'] },
    { id: 'moon', cls: 'moon', img: 'p-sparkler-kiss', alt: 'A couple kissing under sparklers at night', name: 'Full Moon Magic', hours: 4, price: 1495, guestbook: true,
      tag: 'The whole shebang. Four hours, a lounge and string lights for parties that go late.',
      items: ['Everything in Golden Hour Hippy', 'A fourth hour', 'Boho lounge with rugs and seating', 'Keepsake guestbook of every strip'] },
  ];
  // extra booker-only choices
  const OTHER = [
    { id: 'corporate', name: 'Corporate or brand event', hours: 3, price: null, short: 'Custom quote, from $1,500' },
    { id: 'shoot', name: 'Bus-only photo shoot', hours: 1, price: 350, short: '1 hour, no booth or prints' },
  ];
  const ALL = [...PACKAGES, ...OTHER];
  const EXTRAS = [
    { id: 'hour', name: 'Extra hour', price: 200, max: 3 },
    { id: 'guestbook', name: 'Keepsake guestbook', price: 150 },
    { id: 'decor', name: 'Custom themed décor', price: 150, from: true },
    { id: 'brand', name: 'Corporate branding on strips', price: 250, from: true },
  ];
  const ADDONS = [
    ['Extra hour', '$200'],
    ['Keepsake guestbook', '$150'],
    ['Idle time, bus parked during dinner', '$75 per hour'],
    ['Custom themed décor', 'from $150'],
    ['Corporate branding', 'from $250'],
    ['Holiday dates', '+$200'],
    ['Bus-only photo shoot, first hour', '$350'],
    ['Travel past 25 miles, round trip', '$1.50 per mile'],
  ];
  const SETS = {
    1: ['The 1978 bus, cleaned and parked just so', 'A styled prop table', 'Your custom strip design'],
    2: ['Everything in Desert Daydream', 'A boho rug in front of the bus', 'Pampas grass and a hand-painted sign', 'Premium props'],
    3: ['Everything in Golden Hour Hippy', 'A lounge with rugs, cushions and seating', 'String lights and lanterns for after dark', 'A keepsake guestbook of every strip'],
  };
  const RULES = {
    days: [5, 6, 0],          // Friday, Saturday, Sunday
    first: 10 * 60,           // earliest start 10:00 AM
    last: 20 * 60,            // latest start 8:00 PM
    step: 60,                 // start times every hour
    latestEnd: 23 * 60 + 30,  // packed up by midnight
    summerMonths: [5, 6, 7, 8], // June to September (0 = January)
    summerFirst: 16 * 60,     // evening starts only in summer
    saturdayShortEnd: 15 * 60, // 2-hour Saturday parties wrap by 3 PM
    noticeDays: 3,
    monthsAhead: 14,
    setupBefore: 90, packAfter: 60, // minutes the bus is busy around an event
  };
  const API = ($('meta[name="hh-booking-api"]') || {}).content || '';

  // ---------- nav ----------
  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('is-solid', scrollY > 60);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ---------- packages + add-ons ----------
  $('#pkRow').innerHTML = PACKAGES.map(p => `
    <article class="card card--${p.cls} trim rv">
      <div class="card__pic"><img src="assets/img/${p.img}.jpg" alt="${p.alt}" loading="lazy">${p.flag ? `<span class="card__flag">${p.flag}</span>` : ''}</div>
      <div class="card__body">
        <h3 class="card__name">${p.name}</h3>
        <p class="card__tag">${p.tag}</p>
        <p class="card__price"><b>${money(p.price)}</b><span>${p.hours} hours</span></p>
        <p class="card__ret">${money(p.price / 2)} retainer holds your date</p>
        <ul>${p.items.map(i => `<li>${i}</li>`).join('')}</ul>
        <a class="btn ${p.flag ? 'btn--bus' : 'btn--white'}" href="#book" data-pick="${p.id}">Book ${p.name}</a>
      </div>
    </article>`).join('');
  $('#addList').innerHTML = ADDONS.map(([n, v]) => `<li><span>${n}</span><i></i><b>${v}</b></li>`).join('');

  // ---------- time helpers ----------
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseIso = s => new Date(s + 'T12:00');
  const clock = m => { const h = Math.floor(m / 60) % 24, mm = m % 60; return `${(h % 12) || 12}:${pad(mm)} ${h < 12 ? 'AM' : 'PM'}`; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const firstDay = new Date(today); firstDay.setDate(today.getDate() + RULES.noticeDays);
  const lastDay = new Date(today); lastDay.setMonth(today.getMonth() + RULES.monthsAhead);
  const longDate = d => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  // ---------- booking state ----------
  const S = { pkg: 'golden', hour: 0, guestbook: false, decor: false, brand: false, date: '', start: null, step: 1 };
  const pkgOf = () => ALL.find(p => p.id === S.pkg);
  const hoursOf = () => pkgOf().hours + (S.pkg === 'shoot' ? 0 : S.hour);
  function total() {
    const p = pkgOf(); if (p.price == null) return null;
    let t = p.price + S.hour * 200;
    if (S.guestbook && !p.guestbook) t += 150;
    if (S.decor) t += 150; if (S.brand) t += 250;
    return t;
  }

  // availability: demo mode treats every allowed weekend day as open
  const avail = {};   // iso -> { open, busy: [[startMin, endMin]] }
  async function loadMonth(y, m) {
    if (!API) return;
    const from = iso(new Date(y, m, 1)), to = iso(new Date(y, m + 1, 0));
    if (avail['m' + from]) return;
    try {
      const r = await fetch(`${API}?action=availability&from=${from}&to=${to}`);
      const j = await r.json();
      if (j.ok) { Object.assign(avail, j.days); avail['m' + from] = true; }
    } catch (e) { /* stay in open mode; Danielle confirms every request anyway */ }
  }
  function dayAllowed(d) {
    if (d < firstDay || d > lastDay) return false;
    if (!RULES.days.includes(d.getDay())) return false;
    const a = avail[iso(d)];
    return !(a && a.open === false);
  }
  function startsFor(dIso) {
    const d = parseIso(dIso), hrs = hoursOf(), out = [];
    const summer = RULES.summerMonths.includes(d.getMonth());
    const busy = (avail[dIso] && avail[dIso].busy) || [];
    for (let s = summer ? RULES.summerFirst : RULES.first; s <= RULES.last; s += RULES.step) {
      const e = s + hrs * 60;
      let ok = e <= RULES.latestEnd, why = '';
      if (d.getDay() === 6 && hrs < 3 && S.pkg !== 'shoot' && e > RULES.saturdayShortEnd) { ok = false; why = 'sat'; }
      if (ok && busy.some(([b0, b1]) => s - RULES.setupBefore < b1 && e + RULES.packAfter > b0)) ok = false;
      out.push({ s, e, ok, why });
    }
    return out;
  }

  // ---------- hero starter ----------
  const hPkg = $('#hPkg'), hDate = $('#hDate'), hMsg = $('#hDateMsg');
  hPkg.innerHTML = ALL.map(p => `<option value="${p.id}">${p.name}${p.price ? `, ${p.hours} hrs, ${money(p.price)}` : ', custom quote'}</option>`).join('');
  hPkg.value = S.pkg;
  hDate.min = iso(firstDay); hDate.max = iso(lastDay);
  function heroSum() {
    const p = ALL.find(x => x.id === hPkg.value);
    $('#hTotal').textContent = p.price ? money(p.price) : 'Custom quote';
    $('#hRet').textContent = p.price ? money(p.price / 2) : '50% of quote';
  }
  function heroDate() {
    hMsg.className = 'fld__msg'; hMsg.textContent = '';
    if (!hDate.value) return true;
    const d = parseIso(hDate.value), wd = d.getDay();
    if (d < firstDay) { hMsg.textContent = `We need at least ${RULES.noticeDays} days to design your strip. Pick a later weekend.`; hMsg.classList.add('is-bad'); return false; }
    if (!RULES.days.includes(wd)) {
      const fri = new Date(d); fri.setDate(d.getDate() + ((5 - wd + 7) % 7));
      hMsg.textContent = `We only roll on weekends. The closest is Friday, ${fri.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.`;
      hMsg.classList.add('is-bad'); return false;
    }
    hMsg.textContent = wd === 6 ? 'Saturday evenings start at 3 hours. Desert Daydream fits Saturday parties that wrap by 3 PM.' : `${longDate(d)} works. Pick a start time next.`;
    return true;
  }
  hPkg.addEventListener('change', heroSum); hDate.addEventListener('change', heroDate); heroSum();
  $('#heroBook').addEventListener('submit', e => e.preventDefault());
  $('#hGo').addEventListener('click', () => {
    if (!heroDate()) { hDate.focus(); return; }
    S.pkg = hPkg.value; S.date = hDate.value && dayAllowed(parseIso(hDate.value)) ? hDate.value : ''; S.start = null;
    if (S.date) { const d = parseIso(S.date); calY = d.getFullYear(); calM = d.getMonth(); }
    renderBooker(); go(2);
    $('#book').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  // ---------- booker ----------
  const bk = $('#bk');
  function renderPkgs() {
    $('#bkPkgs').innerHTML = ALL.map(p => `
      <label class="opt${S.pkg === p.id ? ' is-on' : ''}">
        <input type="radio" name="pkg" value="${p.id}" ${S.pkg === p.id ? 'checked' : ''}>
        <b>${p.name}</b>
        <span>${p.price ? `${money(p.price)} · ${p.hours} ${p.hours > 1 ? 'hours' : 'hour'}` : p.short}</span>
      </label>`).join('');
    const p = pkgOf(), isShoot = S.pkg === 'shoot';
    $('#bkExtras').innerHTML = EXTRAS.map(x => {
      if (x.id === 'hour') return `<div class="ex ex--step${isShoot ? ' is-off' : ''}"><span>${x.name}<small>${money(x.price)} each</small></span>
        <div class="stepper"><button type="button" data-hour="-1" aria-label="One less hour">&minus;</button><b>${S.hour}</b><button type="button" data-hour="1" aria-label="One more hour">+</button></div></div>`;
      const incl = x.id === 'guestbook' && p.guestbook;
      const off = isShoot && x.id !== 'decor';
      return `<label class="ex${incl ? ' is-incl' : ''}${off ? ' is-off' : ''}"><input type="checkbox" data-ex="${x.id}" ${S[x.id] || incl ? 'checked' : ''} ${incl || off ? 'disabled' : ''}>
        <span>${x.name}<small>${incl ? 'Included' : (x.from ? 'from ' : '') + money(x.price)}</small></span></label>`;
    }).join('');
  }
  bk.addEventListener('change', e => {
    if (e.target.name === 'pkg') { S.pkg = e.target.value; if (S.pkg === 'shoot') { S.hour = 0; S.guestbook = S.brand = false; } S.start = null; renderBooker(); }
    if (e.target.dataset.ex) { S[e.target.dataset.ex] = e.target.checked; renderSummary(); }
  });
  bk.addEventListener('click', e => {
    const b = e.target.closest('[data-hour]'); if (!b) return;
    S.hour = Math.max(0, Math.min(3, S.hour + Number(b.dataset.hour))); S.start = null; renderBooker();
  });

  // calendar
  let calY = firstDay.getFullYear(), calM = firstDay.getMonth();
  async function renderCal() {
    $('#calMonth').textContent = new Date(calY, calM, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    await loadMonth(calY, calM);
    const first = new Date(calY, calM, 1), days = new Date(calY, calM + 1, 0).getDate();
    let html = '<span></span>'.repeat(first.getDay());
    for (let i = 1; i <= days; i++) {
      const d = new Date(calY, calM, i), k = iso(d), wk = RULES.days.includes(d.getDay());
      const open = dayAllowed(d) && startsFor(k).some(t => t.ok);
      html += `<button type="button" class="day${wk ? ' is-wk' : ''}${open ? ' is-open' : ''}${S.date === k ? ' is-sel' : ''}" data-day="${k}" ${open ? '' : 'disabled'} aria-label="${longDate(d)}${open ? '' : ', not available'}">${i}</button>`;
    }
    $('#calGrid').innerHTML = html;
    $('#calPrev').disabled = calY === firstDay.getFullYear() && calM === firstDay.getMonth();
    $('#calNext').disabled = new Date(calY, calM + 1, 1) > lastDay;
  }
  $('#calPrev').addEventListener('click', () => { calM--; if (calM < 0) { calM = 11; calY--; } renderCal(); });
  $('#calNext').addEventListener('click', () => { calM++; if (calM > 11) { calM = 0; calY++; } renderCal(); });
  $('#calGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-day]'); if (!b) return;
    S.date = b.dataset.day; S.start = null; renderCal(); renderTimes(); renderSummary();
  });
  function renderTimes() {
    const g = $('#timesGrid'), note = $('#timesNote');
    if (!S.date) { $('#timesLabel').textContent = 'Pick a Friday, Saturday or Sunday'; g.innerHTML = ''; note.textContent = ''; return; }
    const d = parseIso(S.date), list = startsFor(S.date), hrs = hoursOf();
    $('#timesLabel').textContent = `Start times for ${longDate(d)}`;
    g.innerHTML = list.filter(t => t.ok || t.why === 'sat').map(t =>
      `<button type="button" class="tm${S.start === t.s ? ' is-sel' : ''}" data-start="${t.s}" ${t.ok ? '' : 'disabled'}><b>${clock(t.s)}</b><span>to ${clock(t.e)}</span></button>`).join('');
    const msgs = [];
    if (RULES.summerMonths.includes(d.getMonth())) msgs.push('June to September we start at 4 PM or later to beat the heat.');
    if (d.getDay() === 6 && hrs < 3 && S.pkg !== 'shoot') msgs.push('Saturday evenings start at 3 hours. Add an hour or pick Golden Hour Hippy for a later start.');
    msgs.push(`Your ${hrs}-hour window is shown. We arrive about an hour early to set up.`);
    note.textContent = msgs.join(' ');
  }
  $('#timesGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-start]'); if (!b) return;
    S.start = Number(b.dataset.start); renderTimes(); renderSummary();
  });

  function renderSummary() {
    const p = pkgOf(), rows = [];
    rows.push([p.name, p.price ? money(p.price) : 'Quote']);
    if (S.hour && S.pkg !== 'shoot') rows.push([`Extra hour × ${S.hour}`, money(S.hour * 200)]);
    if (p.guestbook) rows.push(['Keepsake guestbook', 'Included']); else if (S.guestbook) rows.push(['Keepsake guestbook', '$150']);
    if (S.decor) rows.push(['Custom themed décor', 'from $150']);
    if (S.brand) rows.push(['Corporate branding', 'from $250']);
    if (S.date) rows.push([longDate(parseIso(S.date)), S.start != null ? `${clock(S.start)} to ${clock(S.start + hoursOf() * 60)}` : 'Pick a time']);
    $('#bkSum').innerHTML = rows.map(([a, b]) => `<li><span>${esc(a)}</span><i></i><b>${esc(b)}</b></li>`).join('');
    const t = total();
    $('#bkTotal').textContent = t == null ? 'Custom quote' : money(t);
    $('#bkRet').textContent = t == null ? '50% of quote' : money(t / 2);
  }
  function renderBooker() { renderPkgs(); renderCal(); renderTimes(); renderSummary(); }

  // steps
  const NEXT = { 1: 'Next: day and time', 2: 'Next: your event', 3: 'Next: your details', 4: 'Send my request to Danielle' };
  const err = $('#bkErr');
  function go(n) {
    S.step = n; err.textContent = '';
    $$('.bk__pane').forEach(p => p.classList.toggle('is-on', Number(p.dataset.pane) === n));
    $$('.bk__steps li').forEach(l => { const k = Number(l.dataset.step); l.classList.toggle('is-on', k === n); l.classList.toggle('is-done', k < n); });
    $('#bkBack').hidden = n === 1;
    $('#bkNext').textContent = NEXT[n];
  }
  $('.bk__steps').addEventListener('click', e => {
    const l = e.target.closest('li'); if (!l) return;
    const k = Number(l.dataset.step); if (k < S.step) go(k);
  });
  const val = id => $('#' + id).value.trim();
  function check(n) {
    if (n === 2 && (!S.date || S.start == null)) return 'Pick a day and a start time.';
    if (n === 3 && (!val('kVenue') && !val('kAddr'))) return 'Add the venue name or address so Danielle can check travel.';
    if (n === 3 && !val('kCity')) return 'Add the city.';
    if (n === 4) {
      if (!val('kName')) return 'Add your name.';
      if (val('kPhone').replace(/\D/g, '').length < 10) return 'Add a phone number Danielle can text.';
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val('kEmail'))) return 'Add an email so your agreement has somewhere to go.';
    }
    return '';
  }
  $('#bkBack').addEventListener('click', () => go(S.step - 1));
  $('#bkNext').addEventListener('click', async () => {
    const problem = check(S.step);
    if (problem) { err.textContent = problem; return; }
    if (S.step < 4) { go(S.step + 1); $('#book').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); return; }
    const p = pkgOf(), t = total();
    const payload = {
      website: val('kWebsite'),
      package: p.name, packageId: p.id, hours: hoursOf(), extraHours: S.pkg === 'shoot' ? 0 : S.hour,
      extras: [p.guestbook ? 'Keepsake guestbook (included)' : S.guestbook && 'Keepsake guestbook', S.decor && 'Custom themed décor', S.brand && 'Corporate branding'].filter(Boolean),
      total: t, retainer: t == null ? null : t / 2,
      date: S.date, start: clock(S.start), end: clock(S.start + hoursOf() * 60), startMin: S.start,
      event: val('kEvent'), guests: val('kGuests'), venue: val('kVenue'), address: val('kAddr'), city: val('kCity'),
      where: val('kWhere'), ground: val('kGround'), power: val('kPower'), notes: val('kNotes'),
      name: val('kName'), phone: val('kPhone'), email: val('kEmail'), heard: val('kHeard'),
      stripName: $('#sName').value, stripLine: $('#sLine').value, stripLook: $('#bigstrip').dataset.look,
    };
    const btn = $('#bkNext'); btn.disabled = true; btn.textContent = 'Sending…';
    try {
      if (API) {
        const r = await fetch(API, { method: 'POST', body: JSON.stringify(payload) });
        const j = await r.json();
        if (!j.ok) { err.textContent = j.error || 'Something went wrong. Please try again.'; if (j.taken) { delete avail['m' + S.date.slice(0, 8) + '01']; S.start = null; go(2); renderBooker(); } return; }
      }
      // demo mode: nothing is sent
      $('#bkDoneTxt').textContent = `${p.name} on ${longDate(parseIso(S.date))}, ${payload.start} to ${payload.end}. A copy is on its way to ${payload.email}.`;
      $('#bkDone').hidden = false;
      $$('.bk__steps li').forEach(l => l.classList.add('is-done'));
    } catch (e2) {
      err.textContent = 'We could not send that. Check your connection and try again.';
    } finally { btn.disabled = false; btn.textContent = NEXT[4]; }
  });

  // any "Book X" button picks that package in the booker
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-pick]'); if (!a) return;
    S.pkg = a.dataset.pick; S.start = null;
    if (S.pkg === 'corporate') $('#kEvent').value = 'Corporate or brand event';
    if (S.pkg === 'shoot') { $('#kEvent').value = 'Photo shoot'; S.hour = 0; }
    hPkg.value = S.pkg; heroSum(); renderBooker(); go(S.date ? 2 : 1);
  });
  renderBooker();
  const qp = new URLSearchParams(location.search).get('pkg');
  if (qp && ALL.find(p => p.id === qp)) {
    S.pkg = qp; hPkg.value = qp; heroSum();
    if (qp === 'corporate') $('#kEvent').value = 'Corporate or brand event';
    if (qp === 'shoot') $('#kEvent').value = 'Photo shoot';
    renderBooker();
  }

  // ---------- reveal on scroll ----------
  $$('.head, .incl, .studio__copy, .pk__corp, .set__copy, .addons__grid > *, .ev article, .shoot__copy, .meet__copy, .booker__head, .how__grid > *').forEach(el => el.classList.add('rv'));
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { threshold: .12 });
  $$('.rv').forEach(el => io.observe(el));
  const once = (el, fn, threshold = .35) => {
    if (!el) return;
    const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { o.disconnect(); fn(); } }, { threshold });
    o.observe(el);
  };

  // ---------- strip designer ----------
  const strip = $('#bigstrip'), looks = $$('#looks button'), sName = $('#sName'), sLine = $('#sLine');
  let touring = true;
  function setLook(look) {
    strip.dataset.look = look;
    looks.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.look === look)));
    strip.classList.add('is-swap'); setTimeout(() => strip.classList.remove('is-swap'), 300);
  }
  looks.forEach(b => b.addEventListener('click', () => { touring = false; setLook(b.dataset.look); }));
  const sync = () => { $('#pName').textContent = sName.value || 'Your names'; $('#pLine').textContent = sLine.value || 'Your date'; };
  [sName, sLine].forEach(i => i.addEventListener('input', () => { touring = false; sync(); }));
  once(strip, () => { if (!reduce) ['golden', 'moon', 'bloom', 'daydream'].forEach((l, i) => setTimeout(() => touring && setLook(l), 1400 * (i + 1))); });
  $('#sUse').addEventListener('click', () => {
    const n = $('#kNotes'); if (n && !n.value) n.value = `Strip: ${sName.value}, ${sLine.value} (${strip.dataset.look} look)`;
  });

  // ---------- the setup: real photos swap through the three packages ----------
  const stage = $('#setStage'), setTabs = $$('.set__tabs button');
  let setTour = true;
  function setLevel(n) {
    $$('#setStage img').forEach(i => i.classList.toggle('is-on', Number(i.dataset.set) === n));
    setTabs.forEach(b => b.setAttribute('aria-selected', String(Number(b.dataset.set) === n)));
    $('#setList').innerHTML = SETS[n].map(t => `<li>${t}</li>`).join('');
  }
  setTabs.forEach(b => b.addEventListener('click', () => { setTour = false; setLevel(Number(b.dataset.set)); }));
  setLevel(1);
  once(stage, () => { if (!reduce) [2, 3, 1].forEach((n, i) => setTimeout(() => setTour && setLevel(n), 2600 * (i + 1))); });

  $$('.belt').forEach(b => {
    const i = document.createElement('i'); i.className = 'belt__bus'; i.setAttribute('aria-hidden', 'true'); b.appendChild(i);
    once(b, () => b.classList.add('is-go'), .05);
  });

  // ---------- strip designer: 3, 2, 1, flash, and a fresh strip prints ----------
  const snap = $('#sSnap');
  if (snap) snap.addEventListener('click', () => {
    touring = false;
    const stageEl = $('.studio__stage');
    let c = stageEl.querySelector('.bigstrip__count');
    if (!c) { c = document.createElement('div'); c.className = 'bigstrip__count'; stageEl.appendChild(c); }
    snap.disabled = true;
    const n = reduce ? [] : ['3', '2', '1'];
    n.forEach((x, i) => setTimeout(() => { c.innerHTML = '<span>' + x + '</span>'; }, i * 800));
    setTimeout(() => {
      c.innerHTML = '';
      stageEl.classList.add('is-flash');
      strip.classList.remove('is-print'); void strip.offsetWidth; strip.classList.add('is-print');
      setTimeout(() => { stageEl.classList.remove('is-flash'); snap.disabled = false; }, 900);
    }, n.length * 800);
  });

  $('#yr').textContent = new Date().getFullYear();
})();
