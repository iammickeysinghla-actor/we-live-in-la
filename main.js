(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var reduce = document.documentElement.classList.contains('rm');
  var touch = window.matchMedia('(hover: none)').matches;   /* phones and tablets have no hover, so in-view stands in for it */

  /* ---------- lazy videos: load near view, play only when visible ---------- */
  var live = [];            /* videos near the viewport right now */
  var blocked = false;      /* the browser refused autoplay (iPhone Low Power Mode, data saver) */
  var tap = document.createElement('button');
  tap.type = 'button'; tap.className = 'tap-play'; tap.hidden = true;
  tap.textContent = '\u25B6  Tap to play footage';
  document.body.appendChild(tap);
  var setBlocked = function (b) { blocked = b; tap.hidden = !b; };

  var tryPlay = function (v) {
    /* iOS only autoplays when muted + inline are set as properties as well as attributes */
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    var p;
    try { p = v.play(); } catch (err) {}
    if (p && p.then) {
      p.then(function () { if (blocked) setBlocked(false); }, function (err) {
        if (err && err.name === 'NotAllowedError') setBlocked(true);
      });
    }
  };
  var retry = function () { if (blocked) live.forEach(tryPlay); };
  tap.addEventListener('click', retry);
  document.addEventListener('touchend', retry, { passive: true });
  document.addEventListener('click', retry);

  var vio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target, i = live.indexOf(v);
      if (e.isIntersecting) {
        if (!v.getAttribute('src')) { v.src = v.dataset.src; v.load(); }
        if (i < 0) live.push(v);
        tryPlay(v);
      } else {
        if (i > -1) live.splice(i, 1);
        if (v.getAttribute('src')) v.pause();
      }
    });
  }, { rootMargin: '300px 500px' });   /* horizontal margin so the next card in the route is ready */
  var watch = function (v) {
    v.addEventListener('canplay', function () { if (live.indexOf(v) > -1 && v.paused) tryPlay(v); });
    vio.observe(v);
  };
  $$('video[data-src]').forEach(watch);

  /* ---------- hover effects, as in-view effects on touch screens ---------- */
  var glitch = function () {
    var t = $('.title'); if (!t) return;
    t.classList.remove('hot'); void t.offsetWidth; t.classList.add('hot');
    setTimeout(function () { t.classList.remove('hot'); }, 700);
  };
  var midband = function (els) {
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('hot', e.isIntersecting); });
    }, { rootMargin: '-42% 0px -42% 0px' });
    els.forEach(function (el) { o.observe(el); });
  };
  if (touch) {
    setTimeout(glitch, 1500);
    var ttl = $('.title'); if (ttl) ttl.addEventListener('click', glitch);
    var rcp = $('.receipt'); if (rcp) rcp.addEventListener('click', function () { rcp.classList.toggle('hot'); });
    midband($$('.words span'));
  }

  /* ---------- reveal on scroll ---------- */
  var rio = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); rio.unobserve(e.target); } });
  }, { threshold: .15 });
  $$('.reveal').forEach(function (el) { rio.observe(el); });

  /* status list lights up in order */
  var sio = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); } });
  }, { rootMargin: '0px 0px -30% 0px' });
  $$('.status li').forEach(function (li) { sio.observe(li); });

  /* news sting, mid credit */
  var once = function (el, fn) {
    if (!el) return;
    var o = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { el.classList.add('in'); if (fn) fn(); o.disconnect(); }
    }, { threshold: .35 });
    o.observe(el);
  };
  once($('#news'));
  once($('#mid'));

  /* ---------- order tracker ---------- */
  var stat = $('#stat'), statBox = $('.bar-status'), fill = $('#routeFill');
  var setStat = function (s) {
    if (stat.textContent === s) return;
    stat.textContent = s;
    statBox.classList.toggle('bad', s === 'THROWN OUT');
  };
  var hands = $('#hands'), stage = $('#stage'), track = $('#track'), bag = $('#bag'), line = $('#line');
  var tagged = $$('[data-stat]');
  var handSteps = [[0, 'DELIVERED'], [.22, 'OPENED'], [.4, 'THROWN OUT'], [.56, 'FOUND'], [.74, 'TRADED'], [.92, 'EATEN']];
  var handCards = $$('.hand', track);
  var pinned = function () { return !reduce; };

  /* phones: shrink a quote line only if the font is wider than the screen */
  var tw = function (el) { var rg = document.createRange(); rg.selectNodeContents(el); return rg.getBoundingClientRect().width; };
  var fitQuote = function () {
    ['ql', 'qr'].forEach(function (id) {
      var e = document.getElementById(id); if (!e) return;
      e.style.fontSize = '';
      if (window.innerWidth > 1000) return;
      var w = tw(e), max = window.innerWidth - 32;
      if (w > max) e.style.fontSize = (parseFloat(getComputedStyle(e).fontSize) * max / w) + 'px';
    });
  };

  var layout = function () {
    fitQuote();
    if (!pinned()) { track.style.transform = ''; return; }
    var W = track.scrollWidth;
    line.style.width = W + 'px';
    line.querySelector('line').setAttribute('x2', W);
  };

  var frame = function () {
    if (window.__driftStrips) window.__driftStrips();
    var vh = window.innerHeight, y = window.scrollY;
    var hr = hands.getBoundingClientRect();
    var top = hr.top + y, total = hands.offsetHeight - vh;
    var p = clamp((y - top) / total, 0, 1);
    var inHands = hr.top < vh * .5 && hr.bottom > vh * .5;

    if (pinned()) {
      var W = track.scrollWidth, vw = window.innerWidth;
      track.style.transform = 'translate3d(' + (-p * (W - vw)) + 'px,0,0)';
      var bw = bag.offsetWidth || 120, small = vw <= 1000;
      var lm = small ? 20 : 40, rm = small ? 44 : 160;
      var bx = p * (W - bw - rm) + lm;
      bag.style.transform = 'translate3d(' + bx + 'px,' + (Math.sin(p * 40) * 6) + 'px,0) rotate(' + (Math.sin(p * 30) * 5) + 'deg)';
    }

    /* status chip */
    var s = 'PLACED';
    if (hr.top < vh * .5 && hr.bottom > vh * .5 && pinned()) {
      for (var i = 0; i < handSteps.length; i++) if (p >= handSteps[i][0]) s = handSteps[i][1];
    } else if (inHands) {
      /* stacked layout: use the card nearest the middle */
      var best = 0, bd = 1e9;
      handCards.forEach(function (c, i) {
        var r = c.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - vh / 2);
        if (d < bd) { bd = d; best = i; }
      });
      s = ['DELIVERED', 'THROWN OUT', 'FOUND', 'EATEN'][best];
    } else if (hr.top >= vh * .5) {
      s = 'PLACED';
      for (var j = 0; j < tagged.length; j++) {
        var tr = tagged[j].getBoundingClientRect();
        if (tr.top < vh * .45 && tr.bottom > vh * .45 && tagged[j].offsetTop < hands.offsetTop) s = tagged[j].dataset.stat;
      }
    } else {
      s = 'EATEN';
      for (var k = 0; k < tagged.length; k++) {
        var r2 = tagged[k].getBoundingClientRect();
        if (r2.top < vh * .45 && tagged[k].offsetTop > hands.offsetTop) s = tagged[k].dataset.stat;
      }
    }
    setStat(s);

    /* touch: the card nearest the middle of the route stands in for hover */
    if (touch && pinned()) {
      var bi = -1, bdx = 1e9;
      if (inHands) handCards.forEach(function (c, i) {
        var r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - window.innerWidth / 2);
        if (d < bdx) { bdx = d; bi = i; }
      });
      handCards.forEach(function (c, i) { c.classList.toggle('hot', i === bi); });
    }

    /* route fill: grows through the hands, then stays full */
    var f = hr.top > vh ? 0 : (hr.bottom < vh * .5 ? 1 : p);
    fill.style.width = (f * 100).toFixed(2) + '%';

    /* quote lines slide in opposite directions */
    var q = $('#quote'), qr = q.getBoundingClientRect(), ql = $('#ql'), qrt = $('#qr');
    var qp = clamp((vh - qr.top) / (vh + qr.height), 0, 1), vw2 = window.innerWidth;
    if (vw2 <= 1000) {
      /* phones: slide across only the free space, so neither line is ever cut off */
      var pad = 16;
      var f1 = Math.max(0, vw2 - tw(ql) - pad * 2), f2 = Math.max(0, vw2 - tw(qrt) - pad * 2);
      ql.style.transform = 'translate3d(' + (pad + f1 * (1 - qp)) + 'px,0,0)';
      qrt.style.transform = 'translate3d(' + (-pad - f2 * (1 - qp)) + 'px,0,0)';
    } else {
      ql.style.transform = 'translate3d(' + ((.12 - qp * .3) * vw2) + 'px,0,0)';
      qrt.style.transform = 'translate3d(' + ((-.22 + qp * .3) * vw2) + 'px,0,0)';
    }
  };

  var ticking = false;
  var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; frame(); }); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { layout(); onScroll(); });
  window.addEventListener('load', function () { layout(); frame(); });
  layout(); frame();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); frame(); });

  /* ---------- reference wall + lightbox ---------- */
  var people = ['brian-de-palma-dressed-to-kill', 'crown-royal-the-game-day-match', 'cory-finley-thoroughbreds', 'mc-self-comfort', 'david-freyne-dating-amber', 'samsonite-lost-and-found', 'shinedown-a-symptom-of-being-human', 'cali-y-el-dandee-la-estrategia', 'gbenga-komolafe-100-usda-certified-organic-homemade-tofu', 'tiziano-fioriti-people-de-los-angeles', 'adrian-garcia-bogliano-here-comes-the-devil', 'zappos-home-2'];
  var city = ['selena-gomez-sunset-blvd', 'hyundai-live-loud', 'kzm-star', 'rwe-intelligent-energy', 'gregg-araki-white-bird-in-a-blizzard', 'united-way-hidden-poverty', 'nike-tiempo-legend-6', 'mcdonald-s-you-do-know-where', 'land-rover-above-and-beyond', 'uber-heres-to-hustle', 'renault-kwid', 'mina-shum-double-happiness-1994'];
  var items = [];
  /* interleave so the wall mixes faces and streets */
  for (var i = 0; i < 12; i++) { items.push({ k: people[i], c: 'people' }); items.push({ k: city[i], c: 'city' }); }
  var deck = $('#deck'), reel = $('#reel'), tiles = [], visible = [], cards = [];
  items.forEach(function (it, n) {
    var b = document.createElement('button');
    b.className = 'card'; b.type = 'button'; b.dataset.c = it.c; b.dataset.n = n;
    b.setAttribute('aria-label', 'Open reference frame ' + (n + 1));
    b.innerHTML = '<img src="img/' + it.k + '.jpg" alt="' + (it.c === 'people' ? 'People' : 'City') + ' reference frame ' + (n + 1) + '" decoding="async">';
    b.dataset.i = (n < 9 ? '0' : '') + (n + 1) + ' / ' + items.length;
    deck.appendChild(b); cards.push(b); tiles.push(b);
  });
  visible = tiles;
  var STEP = 9; /* vh of scroll per frame */
  var sizeReel = function () { reel.style.setProperty('--n', items.length); reel.style.setProperty('--step', STEP + 'vh'); };
  sizeReel();
  /* pull the deck up under the intro so there is no dead space before the first frame */
  var fitGap = function () {
    var st = reel.firstElementChild, sh = st.offsetHeight, off = 1e9, ok = true;
    cards.slice(0, 4).forEach(function (c, i) {
      var h = c.offsetHeight, w = c.offsetWidth; if (h < 20) { ok = false; return; }
      var k = Math.min(i, 3), sc = 1 - k * .045, ty = k * 16, rot = k * 2.2 * Math.PI / 180;
      var half = (h * sc) / 2 + (w * sc * Math.sin(rot)) / 2;
      off = Math.min(off, sh * .46 + ty - half);
    });
    if (!ok) return;
    reel.style.marginTop = (-Math.max(0, off - 26)) + 'px';
  };
  cards.forEach(function (c) { c.firstChild.addEventListener('load', fitGap); });
  window.addEventListener('resize', fitGap); window.addEventListener('load', fitGap); fitGap();
  var rN = $('#reelN'), rC = $('#reelC'), rB = $('#reelBar'), lastIdx = -1;
  var dealCards = function () {
    if (reduce) return;
    var r = reel.getBoundingClientRect(), vh = window.innerHeight;
    if (r.bottom < -50 || r.top > vh + 50) return;
    var total = reel.offsetHeight - vh, f = clamp(-r.top / total, 0, 1) * (items.length - 1) + 0;
    var idx = Math.round(f);
    cards.forEach(function (c, i) {
      var d = i - f, s = clamp((f - i - .3) / .7, 0, 1), tx = 0, ty = 0, rot = 0, sc = 1, op = 1;
      if (d > 0) { var k = Math.min(d, 3); sc = 1 - k * .045; ty = k * 16; rot = (i % 2 ? 1 : -1) * k * 2.2; op = d > 3.2 ? 0 : 1; }
      else { var e = s * s * (3 - 2 * s); tx = (i % 2 ? 1 : -1) * e * 120; rot = (i % 2 ? 1 : -1) * e * 14; ty = -e * 8; op = s >= 1 ? 0 : 1; sc = 1; }
      c.style.transform = 'translate3d(calc(-50% + ' + tx + 'vw), calc(-50% + ' + ty + 'px), 0) rotate(' + rot + 'deg) scale(' + sc + ')';
      c.style.opacity = op; c.style.zIndex = 100 - i; c.style.pointerEvents = (i === idx) ? 'auto' : 'none';
    });
    if (idx !== lastIdx) { lastIdx = idx; rN.textContent = cards[idx].dataset.i; rC.textContent = cards[idx].dataset.c === 'people' ? 'PEOPLE' : 'CITY'; }
    rB.style.transform = 'scaleX(' + (f / (items.length - 1)) + ')';
  };
  window.__driftStrips = dealCards;
  dealCards();

  var lb = $('#lb'), lbImg = $('#lbImg'), lbC = $('#lbC'), cur = 0;
  var show = function (i) {
    cur = (i + visible.length) % visible.length;
    var t = visible[cur], n = +t.dataset.n, k = items[n].k;
    lbImg.src = 'img/' + k + '.jpg';
    lbImg.alt = t.firstChild.getAttribute('alt') || t.firstChild.getAttribute('aria-label') || 'Reference frame';
    lbC.textContent = t.dataset.i;
  };
  var openLb = function (i) { show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lb-x').focus(); };
  var closeLb = function () { lb.hidden = true; document.body.style.overflow = ''; };
  $('#wall').addEventListener('click', function (e) {
    var t = e.target.closest('.card'); if (!t) return;
    openLb(visible.indexOf(t));
  });
  $('.lb-x').addEventListener('click', closeLb);
  $('.lb-p').addEventListener('click', function () { show(cur - 1); });
  $('.lb-n').addEventListener('click', function () { show(cur + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });

  /* ---------- sign-up: opens the visitor's mail app ---------- */
  $('#signup').addEventListener('submit', function (e) {
    e.preventDefault();
    var em = $('#em').value.trim(); if (!em) return;
    var body = 'Please add me to the list for We Live in LA.\n\nMy email: ' + em;
    window.location.href = 'mailto:iammickeysingh.la@gmail.com?subject=' + encodeURIComponent('Stay close: We Live in LA') + '&body=' + encodeURIComponent(body);
  });
})();
