/* =========================================================================
   Mesin presentasi: skala panggung, navigasi + langkah, interaksi slide,
   tampilan ringkas, jendela pembicara, gim langsung.
   Tanpa pustaka luar; jalan lewat file:// maupun http://.
   ========================================================================= */
(function () {
  'use strict';

  var W = 1920, H = 1080;
  var SPEAKER = /[?&]speaker\b/.test(location.search);
  var stage = document.getElementById('stage');
  var slides = Array.prototype.slice.call(stage.querySelectorAll('.slide'));
  var state = { i: 0, step: 0 };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hooks = {};
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var CAT = window.CATATAN || {};

  function icon(id) { return '<svg class="i"><use href="#' + id + '"/></svg>'; }
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

  /* ------------------------------------------------------------ skala */
  function fit() {
    var vp = document.getElementById('viewport');
    var w = vp.clientWidth, h = vp.clientHeight;
    var s = Math.min(w / W, h / H);
    stage.style.transform = 'scale(' + s + ')';
  }
  window.addEventListener('resize', fit);

  /* ------------------------------------------------------ jumlah langkah */
  function steps(i) {
    var el = slides[i];
    var n = parseInt(el.getAttribute('data-steps') || '0', 10);
    if (hooks[el.id] && hooks[el.id].steps) n = hooks[el.id].steps();
    return n;
  }

  /* ------------------------------------------------------------- navigasi */
  function go(i, step, opts) {
    opts = opts || {};
    i = Math.max(0, Math.min(slides.length - 1, i));
    var max = steps(i);
    step = step === 'end' ? max : Math.max(0, Math.min(max, step || 0));
    var prev = state.i;
    var changed = prev !== i;
    if (changed) {
      var old = slides[prev];
      if (hooks[old.id] && hooks[old.id].leave) hooks[old.id].leave();
      slides.forEach(function (s, k) {
        s.classList.toggle('is-active', k === i);
        s.classList.toggle('is-past', k < i);
        s.setAttribute('aria-hidden', k === i ? 'false' : 'true');
        if ('inert' in s) s.inert = k !== i;
      });
      closeGloss();
      slideStart = Date.now();
      if (i > 0 && !timerStart) timerStart = Date.now();
    }
    state.i = i; state.step = step;
    applyStep(slides[i], step);
    var h = hooks[slides[i].id];
    if (changed && h && h.enter) h.enter();
    if (h && h.step) h.step(step, opts);
    updateHud();
    if (!opts.silent) send({ type: 'go', i: i, step: step });
    try { history.replaceState(null, '', '#' + i + (step ? '.' + step : '')); } catch (e) { /* file:// lama */ }
    if (SPEAKER) renderSpeaker();
  }

  function applyStep(el, step) {
    $$('[data-show]', el).forEach(function (n) { n.classList.toggle('is-on', +n.getAttribute('data-show') <= step); });
  }

  function next() {
    if (state.step < steps(state.i)) go(state.i, state.step + 1);
    else if (state.i < slides.length - 1) go(state.i + 1, 0);
  }
  function prev() {
    if (state.step > 0) go(state.i, state.step - 1);
    else if (state.i > 0) go(state.i - 1, 'end');
  }

  /* ------------------------------------------------------------- HUD */
  var dots = document.getElementById('dots');
  var seen = {};
  slides.forEach(function (s, k) {
    var b = document.createElement('button');
    var lbl = s.getAttribute('data-label') || String(k);
    b.innerHTML = lbl === 'Start' ? icon('i-book') : lbl;
    b.setAttribute('aria-label', s.getAttribute('data-title'));
    b.title = s.getAttribute('data-title');
    b.addEventListener('click', function () { go(k, 0); });
    dots.appendChild(b);
  });
  function updateHud() {
    seen[state.i] = true;
    $$('button', dots).forEach(function (b, k) { b.classList.toggle('is-on', k === state.i); b.classList.toggle('is-seen', !!seen[k]); });
    document.getElementById('count').textContent = (state.i + 1) + '/' + slides.length;
    var total = slides.length - 1;
    document.getElementById('progress').style.width = (state.i / total * 100) + '%';
  }
  var hud = document.getElementById('hud');
  var hudTimer = null;
  // bilah kontrol muncul hanya saat tetikus mendekati tepi bawah (tidak mengganggu layar bersama di Zoom)
  function pokeHud(e) {
    var dekat = !e || e.clientY > window.innerHeight - 130;
    clearTimeout(hudTimer);
    if (dekat) hud.classList.remove('is-hidden');
    hudTimer = setTimeout(function () { if (!hud.matches(':hover')) hud.classList.add('is-hidden'); }, dekat ? 2600 : 600);
  }
  document.addEventListener('mousemove', pokeHud);
  hud.addEventListener('mouseleave', function () { pokeHud(); });
  $('#btn-prev').addEventListener('click', prev);
  $('#btn-next').addEventListener('click', next);
  $('#btn-ov').addEventListener('click', toggleOverview);
  $('#btn-sp').addEventListener('click', openSpeaker);
  $('#btn-game').addEventListener('click', openGame);
  $('#btn-fs').addEventListener('click', toggleFs);
  $('#btn-help').addEventListener('click', function () { $('#help').classList.toggle('is-on'); });
  $('#help').addEventListener('click', function () { $('#help').classList.remove('is-on'); });

  /* ------------------------------------------------------- papan tombol */
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    if (lbOn()) {
      if (k === 'Escape') lbClose();
      else if (k === 'ArrowRight' || k === 'PageDown') lbShow(lbK + 1);
      else if (k === 'ArrowLeft' || k === 'PageUp') lbShow(lbK - 1);
      e.preventDefault();
      return;
    }
    if ($('#game').classList.contains('is-on')) { if (k === 'Escape') closeGame(); return; }
    if ($('#help').classList.contains('is-on')) { $('#help').classList.remove('is-on'); if (k === 'Escape' || k === '?') { e.preventDefault(); return; } }
    if (ovOn()) {
      if (k === 'Escape' || k === 'o' || k === 'O') { toggleOverview(); e.preventDefault(); }
      return;
    }
    if (black.classList.contains('is-on') && k !== 'b' && k !== 'B' && k !== '.') { black.classList.remove('is-on'); }
    switch (k) {
      case 'ArrowRight': case 'PageDown': case ' ': case 'Enter': case 'ArrowDown':
        if (k === 'Enter' && e.target && e.target.closest && e.target.closest('button, a, .dw')) return;
        if (k === ' ' && e.target && e.target.closest && e.target.closest('button')) { e.preventDefault(); }
        e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'PageUp': case 'ArrowUp': case 'Backspace':
        e.preventDefault(); prev(); break;
      case 'Home': go(0, 0); break;
      case 'End': go(slides.length - 1, 0); break;
      case 'o': case 'O': case 'Escape': toggleOverview(); break;
      case 's': case 'S': openSpeaker(); break;
      case 'f': case 'F': toggleFs(); break;
      case 'g': case 'G': openGame(); break;
      case 't': case 'T': $('#timer-pill').classList.toggle('is-on'); break;
      case 'r': case 'R': resetTimer(); break;
      case 'b': case 'B': case '.': black.classList.toggle('is-on'); break;
      case 'c': case 'C': document.body.classList.toggle('calm'); break;
      case '?': case 'h': case 'H': $('#help').classList.toggle('is-on'); break;
      case 'k': case 'K': if (hooks['s-clip'] && slides[state.i].id === 's-clip') hooks['s-clip'].toggle(); break;
      default:
        if (/^[0-9]$/.test(k)) { var n = +k; if (n < slides.length) go(n, 0); }
    }
  });

  /* geser layar sentuh */
  var touch = null;
  stage.addEventListener('touchstart', function (e) {
    touch = null;
    if (e.target.closest && e.target.closest('.car, .track, .ev-grid')) return;   // geser galeri, bukan pindah slide
    if (e.touches.length === 1) touch = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (!touch) return;
    var dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - touch.t < 700) { if (dx < 0) next(); else prev(); }
    touch = null;
  }, { passive: true });

  /* layar gelap */
  var black = document.createElement('div');
  black.id = 'black';
  black.style.cssText = 'position:fixed;inset:0;background:#000;z-index:90;display:none';
  document.body.appendChild(black);
  var blackStyle = document.createElement('style');
  blackStyle.textContent = '#black.is-on{display:block!important}';
  document.head.appendChild(blackStyle);
  black.addEventListener('click', function () { black.classList.remove('is-on'); });

  /* layar penuh */
  function toggleFs() {
    if (!document.fullscreenElement) { (document.documentElement.requestFullscreen || function () {}).call(document.documentElement); }
    else if (document.exitFullscreen) document.exitFullscreen();
  }

  /* ----------------------------------------------- kata bertitik (glosarium) */
  function closeGloss(except) { $$('.dw.is-open').forEach(function (d) { if (d !== except) d.classList.remove('is-open'); }); }
  $$('.dw').forEach(function (d) {
    var g = document.createElement('span');
    g.className = 'gloss';
    g.innerHTML = d.getAttribute('data-gloss');
    d.appendChild(g);
    d.setAttribute('tabindex', '0');
    d.setAttribute('role', 'button');
    d.addEventListener('click', function (e) { e.stopPropagation(); closeGloss(d); d.classList.toggle('is-open'); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); closeGloss(d); d.classList.toggle('is-open'); } });
  });
  document.addEventListener('click', function () { closeGloss(); });

  /* ======================================================= SAMPUL */
  function makeGrains(slide) {
    var box = $('.grains', slide);
    if (!box || box.children.length) return;
    for (var k = 0; k < 18; k++) {
      var g = document.createElement('i');
      var size = 10 + Math.random() * 10;
      g.style.left = (Math.random() * 100) + '%';
      g.style.width = size + 'px';
      g.style.height = (size * 1.6) + 'px';
      g.style.animationDuration = (14 + Math.random() * 14) + 's';
      g.style.animationDelay = (-Math.random() * 26) + 's';
      box.appendChild(g);
    }
  }
  hooks['s-cover'] = {
    enter: function () { makeGrains(slides[0]); }
  };
  (function tilt() {
    var art = $('#s-cover .tilt');
    if (!art || reduce) return;
    stage.addEventListener('pointermove', function (e) {
      if (slides[state.i].id !== 's-cover' || document.body.classList.contains('calm')) return;
      var r = stage.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      art.style.transform = 'rotateY(' + (x * 12).toFixed(2) + 'deg) rotateX(' + (-y * 9).toFixed(2) + 'deg)';
    });
  })();
  hooks['s-end'] = { enter: function () { makeGrains(document.getElementById('s-end')); } };
  $('#btn-play-game').addEventListener('click', openGame);
  $('#btn-restart').addEventListener('click', function () { go(0, 0); });

  /* ================================================== galeri foto geser */
  function stageScale() { return stage.getBoundingClientRect().width / W || 1; }
  function carHtml(photos, opts) {
    opts = opts || {};
    return '<div class="car' + (photos.length < 2 ? ' single' : '') + '" data-car data-autoplay="' + (opts.every || 4200) + '"><div class="car-track">' +
      photos.map(function (f) { return '<figure class="car-item"><img src="' + f[0] + '" alt=""><figcaption>' + f[1] + '</figcaption></figure>'; }).join('') +
      '</div><button class="car-btn car-prev" aria-label="Previous photo">' + icon('i-left') + '</button>' +
      '<button class="car-btn car-next" aria-label="Next photo">' + icon('i-right') + '</button><div class="car-dots"></div>' +
      '<span class="car-hint"><img src="assets/img/tangan_penunjuk.webp" alt="">Drag or use the arrows</span></div>';
  }
  function initCar(car) {
    if (car._init) return;
    car._init = true;
    var track = $('.car-track', car), items = $$('.car-item', track), dots = $('.car-dots', car);
    if (!items.length) return;
    dots.innerHTML = items.map(function (_, k) { return '<button aria-label="Photo ' + (k + 1) + '"></button>'; }).join('');
    var dbs = $$('button', dots);
    function pos(k) { return items[k].offsetLeft - items[0].offsetLeft; }
    function cur() {
      var x = track.scrollLeft, best = 0, bd = 1e9;
      if (x >= track.scrollWidth - track.clientWidth - 2 && x > 0) return items.length - 1;
      items.forEach(function (it, k) { var d = Math.abs(pos(k) - x); if (d < bd) { bd = d; best = k; } });
      return best;
    }
    function goTo(k, smooth) {
      k = (k + items.length) % items.length;
      track.scrollTo({ left: pos(k), behavior: smooth === false ? 'auto' : 'smooth' });
    }
    function upd() { var c = cur(); dbs.forEach(function (b, k) { b.classList.toggle('is-on', k === c); }); }
    var idleUntil = 0;
    function poke() { idleUntil = Date.now() + 9000; var h = $('.car-hint', car); if (h) h.classList.add('is-gone'); }
    track.addEventListener('scroll', function () { requestAnimationFrame(upd); }, { passive: true });
    $('.car-prev', car).addEventListener('click', function (e) { e.stopPropagation(); poke(); goTo(cur() - 1); });
    $('.car-next', car).addEventListener('click', function (e) { e.stopPropagation(); poke(); goTo(cur() + 1); });
    dbs.forEach(function (b, k) { b.addEventListener('click', function (e) { e.stopPropagation(); poke(); goTo(k); }); });
    var drag = null;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) { poke(); return; }
      drag = { x: e.clientX, s: track.scrollLeft, moved: false };
      try { track.setPointerCapture(e.pointerId); } catch (err) { /* abaikan */ }
    });
    track.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = (e.clientX - drag.x) / stageScale();
      if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; track.classList.add('is-drag'); poke(); }
      if (drag.moved) track.scrollLeft = drag.s - dx;
    });
    function lepas(e) {
      if (!drag) return;
      var moved = drag.moved, dx = e.clientX - drag.x;
      drag = null;
      track.classList.remove('is-drag');
      if (!moved) return;
      var c = cur();
      if (dx < -40 && pos(c) < track.scrollLeft - 4) c++;
      else if (dx > 40 && pos(c) > track.scrollLeft + 4) c--;
      goTo(Math.max(0, Math.min(items.length - 1, c)));
    }
    track.addEventListener('pointerup', lepas);
    track.addEventListener('pointercancel', lepas);
    track.addEventListener('click', function (e) { e.stopPropagation(); });
    car.addEventListener('pointerenter', function () { car._hover = true; });
    car.addEventListener('pointerleave', function () { car._hover = false; });
    var every = +car.getAttribute('data-autoplay') || 0;
    if (every && items.length > 1) {
      var t = setInterval(function () {
        if (!document.body.contains(car)) { clearInterval(t); return; }
        if (window.__capture || reduce || document.body.classList.contains('calm') || car._hover || drag || Date.now() < idleUntil) return;
        var sl = car.closest('.slide');
        if (!sl || !sl.classList.contains('is-active')) return;
        var pv = car.closest('.pv');
        if (pv && !pv.classList.contains('is-on')) return;
        var c = cur();
        goTo(c + 1 >= items.length ? 0 : c + 1);
      }, every);
    }
    car._go = function (k, smooth) { goTo(k, smooth); setTimeout(upd, 50); };
    upd();
  }

  /* ================================================= 2 · KEGIATAN PELAJARAN */
  var ACTS = [
    { name: 'Opening', m: 5, color: '#C98F52', ic: 'i-sun', title: 'Opening: a dry rice field',
      photos: [['assets/img/kelas-apersepsi.jpg', '<b>Opening</b>A dry rice field on the board opens the lesson']],
      text: '“What happens to farmers when there is no rain?” Students answer in English, Indonesian or Madurese; I recast the key words in English.', ev: 'Picture prompt · objective shared' },
    { name: 'Picture vocabulary', m: 5, color: '#E8A92A', ic: 'i-image', vocab: true, title: 'Picture vocabulary',
      text: 'Eight key words from the story with pictures. Students write the Madurese word on each card.', ev: 'Initial check · recommends a level' },
    { name: 'Game start', m: 5, color: '#7CC14A', ic: 'i-game', title: 'Game start',
      photos: [['assets/img/kelas-hero.jpg', '<b>Create a hero</b>Each student makes their own character'],
               ['assets/img/kelas-pilih-level.jpg', '<b>Choose a level</b>Explorer, Tracker or Guardian, chosen once']],
      text: 'A 2-minute tutorial video, then each student creates a hero, chooses a level (I recommend one) and sets support options.', ev: 'Level is chosen once' },
    { name: 'Play the game', m: 40, color: '#1F6B4A', ic: 'i-book', title: 'Play: Prologue to Epilogue',
      photos: [['assets/img/kelas-kata-bertitik.jpg', '<b>Prologue</b>Tap a dotted word to see its meaning'],
               ['assets/img/kelas-whoswho.jpg', '<b>Chapter 1 · Characters</b>Who’s Who? How does Bayu feel?'],
               ['assets/img/kelas-setting.jpg', '<b>Chapter 2 · Setting</b>Where do they meet the King Crow?'],
               ['assets/img/kelas-raja-gagak.jpg', '<b>Chapter 3 · Complication</b>The tallest tree and the King Crow'],
               ['assets/img/kelas-teacher-time.jpg', '<b>Teacher Time</b>The whole class pauses after Chapter 3'],
               ['assets/img/kelas-resolution.jpg', '<b>Chapter 4 · Resolution</b>The Story Lens names the stage'],
               ['assets/img/kelas-pc.jpg', '<b>In pairs</b>Two students share one computer']],
      text: 'Characters, setting, plot order and inference, resolution, then a retelling in the Epilogue. Teacher Time after Chapter 3 pauses the whole class.', ev: 'Game results · observation checklist' },
    { name: 'Mission Mirror', m: 5, color: '#F0C987', ic: 'i-mirror', lite: true, mirror: true, title: 'Mission Mirror',
      text: 'A private self-check on a folded card: green, yellow or red for each skill. I sort the cards to see who needs my support next.', ev: 'Self-assessment' },
    { name: 'Story Detective Worksheet', short: 'Worksheet', m: 15, color: '#22314F', ic: 'i-pencil', title: 'Story Detective Worksheet',
      photos: [['assets/img/kelas-worksheet.jpg', '<b>Individual</b>Each student writes their own answers'],
               ['assets/img/kelas-worksheet2.jpg', '<b>Same for all</b>One worksheet and one rubric for every level']],
      text: 'Characters, setting, plot and one critical-thinking question; same worksheet and 12-point rubric for all. <span class="hl">In practice, students also filled it in while playing the game.</span>', ev: 'Main evidence · 12-point rubric' },
    { name: 'Closing', m: 5, color: '#B8352A', ic: 'i-chat', title: 'Closing question',
      photos: [['assets/img/kelas-refleksi.jpg', '<b>Closing question</b>Is the King Crow really a bad character?'],
               ['assets/img/bukti-refleksi.jpg', '<b>Students answer</b>Sharing ideas with the class'],
               ['assets/img/kelas-guru-depan.jpg', '<b>Reflection</b>The teacher closes the lesson']],
      text: '“Is the King Crow really a bad character?” One or two answers with evidence, then a quick 3-2-1 reflection.', ev: 'Inference · moral value' }
  ];
  var VOCAB = [['book', 'buku'], ['wind', 'angin'], ['seed', 'benih'], ['crow', 'burung gagak'], ['hungry', 'lapar'], ['share', 'berbagi'], ['brave', 'berani'], ['harvest', 'panen']];
  var MM_ROWS = [['name the characters and describe them', 'Saya bisa menyebutkan tokoh dan sifatnya', 0],
                 ['say where and when the story happens', 'Saya bisa menyebutkan tempat dan waktu cerita', 0],
                 ['put the events in order', 'Saya bisa mengurutkan kejadian dalam cerita', 1],
                 ['find feelings that are not written directly', 'Saya bisa menemukan perasaan yang tidak ditulis langsung', 2]];
  function mediaHtml(a) {
    if (a.vocab) {
      return '<div class="vocab8">' + VOCAB.map(function (v) {
        return '<div class="vc"><img src="assets/img/kosa_' + v[0] + '.webp" alt=""><b>' + v[0] + '</b><span>' + v[1] + '</span></div>';
      }).join('') + '</div>';
    }
    if (a.mirror) {
      return '<div class="mm"><div class="mm-card"><div class="mm-h">' + icon('i-mirror') + 'Mission Mirror<span class="nm">Name: ____________</span></div>' +
        '<table class="mm-t"><thead><tr><th>I can…</th><th><span class="mm-dot g on"></span><br>alone</th><th><span class="mm-dot y on"></span><br>with help</th><th><span class="mm-dot r on"></span><br>need practice</th></tr></thead><tbody>' +
        MM_ROWS.map(function (r) {
          return '<tr><td>' + r[0] + '<small>' + r[1] + '</small></td>' + ['g', 'y', 'r'].map(function (c, k) {
            return '<td class="c"><span class="mm-dot ' + c + (k === r[2] ? ' on' : '') + '"></span></td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table><div class="mm-f">My reflection: The hardest mission for me was ______ because ______.</div></div></div>';
    }
    return carHtml(a.photos);
  }
  (function buildTimeline() {
    var bar = document.getElementById('tl-bar');
    bar.innerHTML = ACTS.map(function (a, k) {
      var lbl = a.m >= 15 ? (a.short || a.name) + ' · ' + a.m + '\'' : a.m + '\'';
      return '<button class="seg' + (a.lite ? ' lite' : '') + '" role="tab" data-k="' + k + '" style="flex:' + a.m + ' 1 0;background:' + a.color + '" title="' + a.name + ' · ' + a.m + ' min">' +
        icon(a.ic) + '<span class="sl">' + lbl + '</span></button>';
    }).join('');
    $$('.seg', bar).forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); go(slides.indexOf(document.getElementById('s-lesson')), +b.getAttribute('data-k')); });
    });
    selectAct(0);
  })();
  function selectAct(k) {
    var a = ACTS[k];
    if (!a) return;
    $$('#tl-bar .seg').forEach(function (b) { var on = +b.getAttribute('data-k') === k; b.classList.toggle('is-sel', on); b.setAttribute('aria-selected', on); });
    var media = document.getElementById('act-media');
    if (media.getAttribute('data-k') !== String(k)) {
      media.setAttribute('data-k', k);
      media.innerHTML = mediaHtml(a);
      var car = $('[data-car]', media);
      if (car) initCar(car);
    }
    document.getElementById('act-detail').innerHTML = '<div class="t"><b>' + a.title + '</b><span class="mins">' + a.m + ' min</span></div><p>' + a.text + '</p><span class="aev">' + icon('i-target') + a.ev + '</span>';
  }
  hooks['s-lesson'] = { step: function (step) { selectAct(step); } };

  /* ===================================================== 3 · KARTU BALIK */
  var manualFlip = {};
  $$('#s-ai .flip').forEach(function (f) {
    f.addEventListener('click', function (e) {
      e.stopPropagation();
      var k = f.getAttribute('data-flip');
      manualFlip[k] = !f.classList.contains('is-flipped');
      f.classList.toggle('is-flipped');
    });
  });
  hooks['s-ai'] = {
    enter: function () { manualFlip = {}; },
    step: function (step) {
      $$('#s-ai .flip').forEach(function (f) {
        var k = +f.getAttribute('data-flip');
        var on = k <= step;
        if (manualFlip[k] !== undefined && k > step) on = manualFlip[k];
        f.classList.toggle('is-flipped', on);
      });
    }
  };

  /* ===================================================== 4 · ACTION PLAN */
  var H_ = window.HASIL || {};
  var adaHasil = [H_.MB, H_.BSH, H_.SB].every(function (v) { return typeof v === 'number'; });
  var trail = document.getElementById('trail-on');
  var trailLen = 0, nodeLen = [];
  (function measureTrail() {
    try {
      trailLen = trail.getTotalLength();
      var nodes = $$('#s-plan .node').map(function (n) { return parseFloat(n.style.left); });
      nodeLen = nodes.map(function (x) {
        var best = 0, bd = 1e9;
        for (var l = 0; l <= trailLen; l += 4) { var pt = trail.getPointAtLength(l); var d = Math.abs(pt.x - x); if (d < bd) { bd = d; best = l; } }
        return best;
      });
      trail.style.strokeDasharray = trailLen;
      trail.style.strokeDashoffset = trailLen;
    } catch (e) { /* tanpa animasi jejak */ }
  })();
  if (adaHasil) {
    var tot = H_.MB + H_.BSH + H_.SB;
    document.getElementById('ev-result').textContent = 'Result: ' + (H_.BSH + H_.SB) + ' of ' + tot + ' students reached BSH or SB (SB ' + H_.SB + ' · BSH ' + H_.BSH + ' · MB ' + H_.MB + ').' + (H_.catatan ? ' ' + H_.catatan : '');
  }
  if (adaHasil) {
    var rr = document.getElementById('refl-result');
    if (rr) rr.innerHTML = icon('i-chart') + (H_.BSH + H_.SB) + ' of ' + (H_.MB + H_.BSH + H_.SB) + ' students reached BSH or SB';
  }
  $$('#s-plan .node').forEach(function (n) {
    n.addEventListener('click', function (e) { e.stopPropagation(); go(slides.indexOf(document.getElementById('s-plan')), +n.getAttribute('data-i')); });
  });
  var planCar = $('#s-plan .pv[data-i="3"] [data-car]');
  hooks['s-plan'] = {
    step: function (step) {
      var node = Math.min(step, 4);
      var sec = document.getElementById('s-plan');
      $$('.node', sec).forEach(function (n) {
        var k = +n.getAttribute('data-i');
        n.classList.toggle('is-active', k === node);
        n.classList.toggle('is-done', k < node);
      });
      $$('.pd', sec).forEach(function (pp) { pp.classList.toggle('is-on', +pp.getAttribute('data-i') === node); });
      $$('.pv', sec).forEach(function (pp) { pp.classList.toggle('is-on', +pp.getAttribute('data-i') === node); });
      $('.plan-detail', sec).classList.toggle('is-wide', node === 3);
      sec.classList.toggle('show-ev', node === 4);
      if (trailLen) trail.style.strokeDashoffset = trailLen - (nodeLen[node] || 0);
      if (node === 3 && planCar && planCar._go) planCar._go(0, false);
    }
  };

  /* lightbox foto bukti */
  var lb = document.getElementById('lightbox'), lbList = [], lbK = 0;
  function lbShow(k) {
    lbK = (k + lbList.length) % lbList.length;
    $('img', lb).src = lbList[lbK].src;
    $('.lb-cap', lb).innerHTML = lbList[lbK].cap;
    lb.classList.add('is-on');
  }
  function lbClose() { lb.classList.remove('is-on'); }
  function lbOn() { return lb.classList.contains('is-on'); }
  lbList = $$('#s-plan .ev').map(function (b) {
    return { src: $('img', b).getAttribute('src'), cap: '<b>' + $('.ev-tag', b).textContent + '</b>' + $('.ev-cap', b).innerHTML };
  });
  $$('#s-plan .ev').forEach(function (b, k) { b.addEventListener('click', function (e) { e.stopPropagation(); lbShow(k); }); });
  lb.addEventListener('click', lbClose);
  $('.lb-prev', lb).addEventListener('click', function (e) { e.stopPropagation(); lbShow(lbK - 1); });
  $('.lb-next', lb).addEventListener('click', function (e) { e.stopPropagation(); lbShow(lbK + 1); });
  $('figure', lb).addEventListener('click', function (e) { e.stopPropagation(); });
  $$('#stage [data-car]').forEach(initCar);

  /* ============================================================ 5 · KLIP */
  (function clip() {
    var v = document.getElementById('clip');
    var player = document.getElementById('player');
    var fill = $('#clip-track .fill');
    var track = document.getElementById('clip-track');
    var time = document.getElementById('clip-time');
    var tog = document.getElementById('clip-toggle');
    var mute = document.getElementById('clip-mute');
    var chipsRow = document.getElementById('clip-chips');
    var K = window.KLIP || { durasi: 60, bab: [] };
    if (SPEAKER) { v.removeAttribute('src'); v.muted = true; }
    K.bab.forEach(function (b, k) {
      var mk = document.createElement('div');
      mk.className = 'mk';
      mk.style.left = (b.t / K.durasi * 100) + '%';
      mk.innerHTML = '<i></i>';
      track.appendChild(mk);
      var c = document.createElement('button');
      c.textContent = b.label;
      c.addEventListener('click', function (e) { e.stopPropagation(); seek(b.t); play(); });
      chipsRow.appendChild(c);
    });
    function seek(t) { try { v.currentTime = t; } catch (e) { /* belum dimuat */ } }
    function play() {
      if (SPEAKER) return;
      var p = v.play();
      if (p && p.catch) p.catch(function () { /* diblokir sampai ada interaksi */ });
    }
    function pause() { v.pause(); }
    function ui() {
      var d = v.duration || K.durasi;
      fill.style.width = (v.currentTime / d * 100) + '%';
      time.textContent = fmt(v.currentTime) + ' / ' + fmt(d);
      var cur = 0;
      K.bab.forEach(function (b, k) { if (v.currentTime >= b.t - .05) cur = k; });
      $$('button', chipsRow).forEach(function (c, k) { c.classList.toggle('is-on', k === cur && (v.currentTime > 0)); });
    }
    function kabari() { if (!SPEAKER) send({ type: 'clip', t: v.currentTime, playing: !v.paused }); }
    v.addEventListener('timeupdate', function () { ui(); kabari(); });
    v.addEventListener('seeked', kabari);
    v.addEventListener('pause', kabari);
    v.addEventListener('loadedmetadata', ui);
    v.addEventListener('play', function () { player.classList.add('is-playing', 'has-played'); tog.innerHTML = icon('i-pause'); hud.classList.add('is-hidden'); });
    v.addEventListener('pause', function () { player.classList.remove('is-playing'); tog.innerHTML = icon('i-play'); });
    v.addEventListener('ended', function () { player.classList.remove('is-playing'); $('#bigplay').innerHTML = icon('i-replay'); });
    function toggle() { if (v.paused) { if (v.ended) seek(0); play(); } else pause(); }
    $('#bigplay').addEventListener('click', function (e) { e.stopPropagation(); if (v.ended) seek(0); play(); if (state.step < 1) go(state.i, 1, { fromClip: true }); });
    tog.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    v.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    mute.addEventListener('click', function (e) { e.stopPropagation(); v.muted = !v.muted; mute.innerHTML = icon(v.muted ? 'i-mute' : 'i-volume'); });
    track.addEventListener('click', function (e) {
      e.stopPropagation();
      var r = track.getBoundingClientRect();
      seek(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (v.duration || K.durasi));
    });
    hooks['s-clip'] = {
      toggle: toggle,
      step: function (step, opts) {
        if (opts && opts.fromClip) return;
        if (step >= 1) { if (v.paused) { if (v.ended) seek(0); play(); } }
        else pause();
      },
      leave: function () { pause(); }
    };
  })();

  /* ================================================== tampilan ringkas */
  var ov = document.getElementById('overview');
  function ovOn() { return ov.classList.contains('is-on'); }
  function cloneSlide(s) {
    var c = s.cloneNode(true);
    $$('[id]', c).forEach(function (n) { n.removeAttribute('id'); });
    $$('video', c).forEach(function (vv) { vv.remove(); });
    $$('.grains', c).forEach(function (g) { g.innerHTML = ''; });
    c.classList.remove('is-past');
    c.classList.add('is-active');
    c.removeAttribute('aria-hidden');
    if ('inert' in c) c.inert = true;
    return c;
  }
  function toggleOverview() {
    if (ovOn()) { ov.classList.remove('is-on'); return; }
    var grid = $('.grid', ov);
    if (!grid.children.length) {
      slides.forEach(function (s, k) {
        var b = document.createElement('button');
        b.className = 'ov';
        var lbl = s.getAttribute('data-label');
        b.innerHTML = '<div class="thumb"><div></div></div><div class="t"><span>' + (lbl === 'Start' ? '◆' : lbl) + '</span>' + s.getAttribute('data-title') + '</div>';
        $('.thumb > div', b).appendChild(cloneSlide(s));
        b.addEventListener('click', function () { ov.classList.remove('is-on'); go(k, 0); });
        grid.appendChild(b);
      });
    }
    ov.classList.add('is-on');
    $$('.ov', grid).forEach(function (b, k) {
      b.classList.toggle('is-on', k === state.i);
      var th = $('.thumb', b);
      $('.thumb > div', b).style.transform = 'scale(' + (th.clientWidth / W) + ')';
    });
  }
  var ovStyle = document.createElement('style');
  ovStyle.textContent = '#overview [data-show],#sp-next [data-show]{opacity:1;transform:none}#overview .pd[data-i="0"],#overview .pv[data-i="0"],#sp-next .pd[data-i="0"],#sp-next .pv[data-i="0"]{opacity:1}';
  document.head.appendChild(ovStyle);

  /* ===================================================== gim langsung */
  var gameBox = document.getElementById('game');
  function openGame() {
    if (hooks['s-clip']) hooks['s-clip'].leave();
    var src = document.getElementById('game-src');
    var ONLINE = 'https://storybook.klikajar.com/';
    // salinan offline hanya dipakai bila presentasi dibuka dari folder gim (file:// atau server lokal);
    // di yukmain.id "../index.html" adalah halaman lain, jadi langsung versi online
    var lokal = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
    if (!lokal) { mount(ONLINE, 'Online version'); return; }
    var test = new Image();
    test.onload = function () { mount('../index.html', 'Offline copy from this folder'); };
    test.onerror = function () { mount(ONLINE, 'Online version (needs internet)'); };
    test.src = '../assets/img/por_raja_gagak_lega.webp?' + Date.now();   // berkas khas gim ini
    function mount(url, note) {
      var old = $('iframe', gameBox);
      if (old) old.remove();
      var f = document.createElement('iframe');
      f.src = url;
      f.title = 'Lost in the Storybook World';
      f.allow = 'autoplay; fullscreen';
      gameBox.appendChild(f);
      src.textContent = note;
      gameBox.classList.add('is-on');
      setTimeout(function () { try { f.focus(); } catch (e) { /* abaikan */ } }, 300);
    }
  }
  function closeGame() {
    var f = $('iframe', gameBox);
    if (f) f.remove();
    gameBox.classList.remove('is-on');
    window.focus();
  }
  document.getElementById('game-close').addEventListener('click', closeGame);

  /* ============================================================ timer */
  var timerStart = 0, slideStart = Date.now();
  function resetTimer() { timerStart = Date.now(); slideStart = Date.now(); send({ type: 'timer', start: timerStart }); }
  setInterval(function () {
    var el = timerStart ? (Date.now() - timerStart) / 1000 : 0;
    var pill = document.getElementById('timer-pill');
    pill.innerHTML = '<span class="' + (el > 600 ? 'over' : '') + '">' + fmt(el) + '</span> / 10:00';
    if (SPEAKER) tickSpeaker();
  }, 500);

  /* ======================================================= pembicara */
  var peer = null;  // jendela lain (pembicara <-> utama)
  function send(msg) {
    msg.app = 'mitra-deck';
    try { if (peer && !peer.closed) peer.postMessage(msg, '*'); } catch (e) { /* jendela tertutup */ }
  }
  window.addEventListener('message', function (e) {
    var m = e.data;
    if (!m || m.app !== 'mitra-deck') return;
    if (!peer && e.source) peer = e.source;
    if (m.type === 'go') go(m.i, m.step, { silent: true });
    else if (m.type === 'hello') { peer = e.source; send({ type: 'go', i: state.i, step: state.step }); send({ type: 'timer', start: timerStart }); }
    else if (m.type === 'timer') { timerStart = m.start; slideStart = Date.now(); }
    else if (m.type === 'clip') { clipT = m.t; clipPlaying = m.playing; if (SPEAKER) updateTele(); }
  });
  function openSpeaker() {
    if (SPEAKER) return;
    var url = location.href.split('#')[0].split('?')[0] + '?speaker#' + state.i + (state.step ? '.' + state.step : '');
    peer = window.open(url, 'mitra-speaker', 'popup,width=1440,height=860');
  }

  function renderSpeaker() {
    var s = slides[state.i];
    var c = CAT[s.id] || {};
    var n = steps(state.i);
    document.getElementById('sp-title').innerHTML = s.getAttribute('data-title') + '<small>Slide ' + (s.getAttribute('data-label') === 'Start' ? 'Start' : s.getAttribute('data-label')) +
      (n ? ' · step ' + state.step + ' of ' + n : '') + ' · target ' + fmt(c.target || 0) + '</small>';
    document.getElementById('sp-notes').innerHTML = (c.say || []).map(function (p) {
      return '<p>' + p.replace(/^\{([^}]+)\}\s*/, '<span class="cue">$1</span>') + '</p>';
    }).join('') + (s.id === 's-clip' ? teleHtml() : '') + (c.cek ? '<div class="review">Cek sebelum tampil: ' + c.cek + '</div>' : '');
    if (s.id === 's-clip') updateTele();
    var box = document.getElementById('sp-next');
    box.innerHTML = '';
    var nxt = slides[state.i + 1];
    if (nxt) {
      var wrap = document.createElement('div');
      wrap.className = 'nx';
      wrap.appendChild(cloneSlide(nxt));
      box.appendChild(wrap);
      wrap.style.transform = 'scale(' + (box.clientWidth / W) + ')';
    } else box.innerHTML = '<div class="none">End of presentation</div>';
    if (state.step < n) box.insertAdjacentHTML('beforeend', '<span class="left">' + (n - state.step) + ' more step' + (n - state.step > 1 ? 's' : '') + ' on this slide first</span>');
    var plan = 0;
    for (var k = 0; k < state.i; k++) plan += (CAT[slides[k].id] || {}).target || 0;
    document.getElementById('sp-plan').textContent = 'Planned start ' + fmt(plan);
  }
  /* teleprompter narasi klip (mengikuti waktu klip di jendela utama) */
  var clipT = 0, clipPlaying = false;
  function teleHtml() {
    var K = window.KLIP || { segmen: [] };
    var N = window.NARASI_KLIP || [];
    return '<div class="tele-head"><span>Live narration · follow the highlight</span><span id="tele-next"></span></div><div class="tele">' +
      K.segmen.map(function (g, k) {
        var tx = N[k] || g.teks || '';
        return '<div class="tl' + (/^\(/.test(tx) ? ' jeda' : '') + '" data-k="' + k + '"><span class="tt">' + fmt(g.t) + '</span><div><div class="kk">' + g.kicker + '</div><div class="nn">' + tx + '</div></div></div>';
      }).join('') + '</div>';
  }
  function updateTele() {
    var K = window.KLIP || { segmen: [] };
    var rows = $$('#sp-notes .tl');
    if (!rows.length) return;
    var cur = 0;
    K.segmen.forEach(function (g, k) { if (clipT >= g.t - 0.15) cur = k; });
    rows.forEach(function (r, k) { r.classList.toggle('is-now', k === cur); r.classList.toggle('is-past', k < cur); });
    var nx = K.segmen[cur + 1];
    var info = document.getElementById('tele-next');
    if (info) info.textContent = clipPlaying ? (nx ? 'next line in ' + Math.max(0, Math.ceil(nx.t - clipT)) + ' s' : 'last line') : (clipT > 0 ? 'paused at ' + fmt(clipT) : 'waiting for the clip');
    var now = rows[cur];
    if (now && now.dataset.shown !== '1') {
      rows.forEach(function (r) { r.dataset.shown = ''; });
      now.dataset.shown = '1';
      now.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    }
  }
  function tickSpeaker() {
    var el = timerStart ? (Date.now() - timerStart) / 1000 : 0;
    var se = (Date.now() - slideStart) / 1000;
    var tgt = (CAT[slides[state.i].id] || {}).target || 60;
    document.getElementById('sp-total').innerHTML = '<span class="' + (el > 600 ? 'slow' : '') + '">' + fmt(el) + '</span> / 10:00';
    document.getElementById('sp-slide').innerHTML = '<span class="' + (se > tgt ? 'slow' : '') + '">' + fmt(se) + '</span> / ' + fmt(tgt);
    var d = new Date();
    document.getElementById('sp-clock').textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    var m = document.getElementById('sp-meter');
    var f = se / tgt;
    m.style.width = Math.min(100, f * 100) + '%';
    m.className = f > 1 ? 'over' : f > .8 ? 'warn' : '';
    document.getElementById('sp-target').textContent = 'Slide time';
  }
  if (SPEAKER) {
    document.body.classList.add('speaker');
    document.title = 'Speaker view · ' + document.title;
    peer = window.opener || null;
    send({ type: 'hello' });
    document.getElementById('sp-reset').addEventListener('click', resetTimer);
    document.getElementById('sp-prev').addEventListener('click', prev);
    document.getElementById('sp-next-btn').addEventListener('click', next);
    window.addEventListener('resize', renderSpeaker);
  }

  /* ============================================================ mulai */
  function fromHash() {
    var m = /^#(\d+)(?:\.(\d+))?/.exec(location.hash || '');
    return m ? { i: +m[1], step: +(m[2] || 0) } : { i: 0, step: 0 };
  }
  // pramuat gambar agar pergantian slide mulus
  var pramuat = VOCAB.map(function (v) { return 'assets/img/kosa_' + v[0] + '.webp'; });
  ACTS.forEach(function (a) { (a.photos || []).forEach(function (f) { pramuat.push(f[0]); }); });
  pramuat.forEach(function (src) { var im = new Image(); im.src = src; });

  window.addEventListener('hashchange', function () {
    var h = fromHash();
    if (h.i !== state.i || h.step !== state.step) go(h.i, h.step);
  });
  fit();
  var start = fromHash();
  slides.forEach(function (s, k) { s.setAttribute('aria-hidden', 'true'); if ('inert' in s) s.inert = true; });
  state.i = -1;
  var first = slides[Math.min(start.i, slides.length - 1)];
  state.i = slides.indexOf(first) === 0 ? 1 : 0;  // paksa "berubah" agar enter() terpanggil
  go(start.i, start.step, { silent: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  pokeHud();
  window.__deck = { go: go, next: next, prev: prev, state: state, slides: slides, steps: steps };
})();
