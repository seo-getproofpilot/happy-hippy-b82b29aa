// Happy Hippy Photo Bus: service and city pages. The homepage uses site.js.
(() => {
  const all = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('is-solid', scrollY > 60);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  setTimeout(() => {
    document.body.classList.add('ready');
    if (!reduce) { document.body.classList.add('flash'); setTimeout(() => document.body.classList.remove('flash'), 1000); }
  }, 120);
  const once = (el, fn, t = .2) => { const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { o.disconnect(); fn(); } }, { threshold: t }); o.observe(el); };
  all('.head, .feat3__row > li, .svsplit__copy, .card, .gal__print, .how__grid > *, .more__link').forEach(el => el.classList.add('rv'));
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { threshold: .12 });
  all('.rv').forEach(el => io.observe(el));
  all('.belt').forEach(b => {
    const i = document.createElement('i'); i.className = 'belt__bus'; i.setAttribute('aria-hidden', 'true'); b.appendChild(i);
    once(b, () => b.classList.add('is-go'), .05);
  });
  const y = document.getElementById('yr'); if (y) y.textContent = new Date().getFullYear();
})();
