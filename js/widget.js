(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var panel = $('#chat'), fab = $('#chatFab'), body = $('#chatBody'), form = $('#chatForm'), input = $('#chatInput');
  if (!panel || !fab) return;

  var SID_KEY = 'shnha_sid';
  var sidParam = new URLSearchParams(location.search).get('sid');
  var sid = sidParam || localStorage.getItem(SID_KEY);
  if (!sid) {
    sid = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    localStorage.setItem(SID_KEY, sid);
  } else if (sidParam) {
    localStorage.setItem(SID_KEY, sidParam);
  }

  var tab = 'support';
  var lastId = 0;
  var pollTimer = null;
  var statusTimer = null;
  var greeted = false;
  var status = null;      /* آخر حالة وصلت من السيرفر */
  var statusFailed = false;

  function el(cls, html) { var d = document.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; return d; }
  function scrollDown() { body.scrollTop = body.scrollHeight; }

  function addMsg(kind, text, links, meta) {
    var m = el('msg ' + kind, '');
    m.appendChild(document.createTextNode(text));
    if (meta) { var s = document.createElement('small'); s.textContent = meta; m.appendChild(s); }
    if (links && links.length) {
      var box = document.createElement('div'); box.className = 'msg-links';
      links.forEach(function (l) {
        var a = document.createElement('a'); a.href = l.href; a.textContent = l.label; box.appendChild(a);
      });
      m.appendChild(box);
    }
    body.appendChild(m); scrollDown();
    return m;
  }

  /* ---------- الحالة الحقيقية: النقطة والكلام بيتبعوا الرد، مش العكس ---------- */
  function dot(live) {
    var d = $('#fabDot');
    if (!d) return;
    d.classList.toggle('is-live', Boolean(live));
    d.classList.toggle('is-off', !live);
    fab.setAttribute('title', live ? 'المساعد شغال دلوقتي' : 'الشات مش متاح دلوقتي');
  }

  function setStateLine(text, warn) {
    var box = $('#chatState');
    if (!box) return;
    if (!text) { box.hidden = true; box.textContent = ''; return; }
    box.hidden = false;
    box.textContent = text;
    box.classList.toggle('is-warn', Boolean(warn));
  }

  function waHref() {
    if (!status || !status.whatsapp || !status.whatsapp.number) return '';
    var page = String(document.title || '').split('—')[0].trim();
    var text = 'السلام عليكم، محتاج مساعدة في متجر شحنة' + (page ? '\nبخصوص: ' + page : '');
    return 'https://wa.me/' + status.whatsapp.number + '?text=' + encodeURIComponent(text);
  }

  function paintWa() {
    var btn = $('#waBtn');
    if (!btn) return;
    var href = waHref();
    if (!href) { btn.hidden = true; btn.removeAttribute('href'); return; }
    btn.href = href;
    btn.hidden = false;
    btn.textContent = 'كلّمنا على واتساب';
  }

  function supportReady() {
    return Boolean(status && status.telegram && status.telegram.connected);
  }

  function paint() {
    var sub = $('#chatSub');
    var live = Boolean(status && status.ok) && !statusFailed;
    dot(live && tab === 'assistant');
    sub.classList.toggle('is-live', live && tab === 'assistant');
    sub.classList.toggle('is-off', !(live && tab === 'assistant'));

    if (statusFailed) {
      sub.textContent = 'الشات مش متاح دلوقتي';
      setStateLine('مش قادرين نوصل للشات دلوقتي. جرّب تحديث الصفحة بعد شوية.', true);
      input.disabled = true;
      input.placeholder = 'الشات مش متاح دلوقتي';
      return;
    }
    if (!status) { sub.textContent = 'بنجهّز حالة الشات…'; return; }

    paintWa();
    if (tab === 'assistant') {
      sub.textContent = status.assistant.label;
      setStateLine('', false);
      input.disabled = false;
      input.placeholder = 'اسأل عن سعر لعبة أو تطبيق…';
    } else {
      sub.textContent = status.human.label || 'خدمة شحنة';
      var wa = Boolean(status.whatsapp && status.whatsapp.number);
      if (supportReady()) {
        setStateLine(status.telegram.label, false);
        input.disabled = false;
        input.placeholder = 'اكتب رسالتك…';
      } else if (wa) {
        setStateLine('الدعم البشري على واتساب — دوس الزرار تحت وافتح محادثة على طول.', false);
        input.disabled = true;
        input.placeholder = 'الدعم البشري على واتساب';
      } else {
        setStateLine(status.telegram.label, true);
        input.disabled = true;
        input.placeholder = 'الشات البشري مش متصل دلوقتي';
      }
    }
  }

  function loadStatus() {
    return fetch('/api/chat/status', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('bad'); return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error('bad');
        status = j; statusFailed = false;
        paint();
      })
      .catch(function () {
        /* فشل الاتصال: النقطة بترجع رمادي على طول، مش بتفضل خضرا */
        status = null; statusFailed = true;
        paint();
      });
  }

  function startStatus() {
    if (statusTimer) return;
    statusTimer = setInterval(loadStatus, 60000);
  }

  function greeting() {
    if (greeted) return;
    greeted = true;
    var lines = ['أهلاً بيك في شحنة 👋'];
    if (statusFailed) {
      /* التفاصيل فوق في الشريط، مش هنكررها هنا */
    } else if (!status) {
      lines.push('بنجهّز حالة الشات…');
    } else if (supportReady()) {
      lines.push('اكتب رسالتك هنا وهتوصل لفريق المتجر في نفس الشات.');
      if (status.human.label) lines.push(status.human.label);
    } else if (status.whatsapp && status.whatsapp.number) {
      lines.push('للدعم البشري كلّمنا على واتساب من الزرار تحت.');
      if (status.human.label) lines.push(status.human.label);
    } else {
      lines.push('الشات البشري مش متصل دلوقتي — التفاصيل فوق في الشريط.');
    }
    lines.push('ولو مستعجل على سعر، تاب «المساعد الذكي» بيرد على طول.');
    addMsg('bot', lines.join('\n'));
  }

  function setTab(next) {
    tab = next;
    Array.prototype.forEach.call(document.querySelectorAll('.sup-card[data-tab]'), function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-tab') === next);
    });
    body.innerHTML = '';
    paint();
    if (next === 'support') {
      greeting();
      loadMessages(true);
      startPoll();
      if (!status && !statusFailed) loadStatus().then(greeting);
    } else {
      stopPoll();
      addMsg('bot', 'أنا المساعد الذكي. أقدر أقولك أسعار الألعاب والتطبيقات من الكتالوج، وسعر التحويل، وخطوات الشحن وطرق الدفع، وأقولك حالة طلبك لو معاك رقمه وآخر ٤ أرقام من موبايلك.\nمش هخمّن سعر أو حالة مش موجودة في المتجر.');
    }
  }

  function open(which) {
    panel.hidden = false;
    startStatus();
    loadStatus().then(function () { setTab(which || 'support'); });
  }
  function close() { panel.hidden = true; stopPoll(); }

  $('#chatFab').addEventListener('click', function () { open('support'); });

  /* الزر ما يغطيش سعر ولا زرار: بنبص على اللي تحت الزر فعلاً، لو محتوى كارت بنخفيه */
  function overlapsContent() {
    var r = fab.getBoundingClientRect();
    var pts = [
      [r.left + r.width / 2, r.top + r.height / 2],
      [r.left + 4, r.top + 4],
      [r.right - 4, r.bottom - 4],
      [r.left + r.width / 2, r.bottom - 3]
    ];
    for (var i = 0; i < pts.length; i++) {
      var el = document.elementFromPoint(pts[i][0], pts[i][1]);
      if (!el || el === fab || fab.contains(el)) continue;
      if (el.closest('a,button,img,svg,input,label,select,textarea,b,small,em,strong,span,li,p,h1,h2,h3,h4,[class*=card],[class*=tile],[class*=row],[class*=item],[class*=pkg]')) return true;
    }
    return false;
  }
  var fadeTimer = null;
  function syncFab() {
    fab.classList.toggle('is-fading', overlapsContent());
  }
  window.addEventListener('scroll', function () {
    if (fadeTimer) clearTimeout(fadeTimer);
    fadeTimer = setTimeout(syncFab, 120);
  }, { passive: true });
  window.addEventListener('resize', function () { setTimeout(syncFab, 150); }, { passive: true });
  /* الفحص بيشتغل على أول رسمة، وبعد ما الصور تحمّل، وبعد أي رندر جديد */
  syncFab();
  setTimeout(syncFab, 250);
  setTimeout(syncFab, 900);
  setTimeout(syncFab, 1800);
  if (document.readyState !== 'complete') window.addEventListener('load', syncFab);
  if (window.MutationObserver) {
    new MutationObserver(function () { setTimeout(syncFab, 60); })
      .observe(document.body, { childList: true, subtree: true });
  }
  $('#chatClose').addEventListener('click', close);
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open-chat]');
    if (!t) return;
    e.preventDefault();
    open(t.getAttribute('data-open-chat') || 'support');
  });
  Array.prototype.forEach.call(document.querySelectorAll('.sup-card[data-tab]'), function (b) {
    b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); });
  });

  /* كارت واتساب: بيفتح المحادثة لو الرقم متظبّط، ولو لأ بيقول الحقيقة */
  var waCard = document.getElementById('waCard');
  if (waCard) {
    waCard.addEventListener('click', function () {
      var href = waHref();
      if (href) { window.open(href, '_blank', 'noopener'); return; }
      setStateLine('رقم واتساب المتجر لسه مش متظبّط، فالكارت ده مقفول لحد ما يتظبّط.', true);
    });
  }

  /* ---------- support bridge ---------- */
  function renderServer(list) {
    list.forEach(function (m) {
      if (m.id <= lastId) return;
      lastId = m.id;
      addMsg(m.role === 'owner' ? 'owner' : 'me', m.text, null, m.role === 'owner' ? 'فريق الدعم' : '');
    });
  }
  function loadMessages(initial) {
    fetch('/api/support/messages?sessionId=' + encodeURIComponent(sid) + '&after=' + lastId)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.messages) return;
        if (initial && j.messages.length === 0) return;
        renderServer(j.messages);
      })
      .catch(function () {});
  }
  function startPoll() {
    stopPoll();
    pollTimer = setInterval(function () { if (!panel.hidden && tab === 'support') loadMessages(false); }, 4000);
  }
  function stopPoll() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } }

  function sendSupport(text) {
    if (!supportReady()) {
      addMsg('bot', (status && status.whatsapp && status.whatsapp.number)
        ? 'الدعم البشري على واتساب — دوس الزرار اللي فوق.'
        : ((status && status.telegram && status.telegram.label) || 'الشات البشري مش متصل دلوقتي.'));
      return;
    }
    addMsg('me', text, null, '');
    var hp = $('#chatHp');
    fetch('/api/support/message', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: sid, text: text, hp: hp ? hp.value : '' })
    }).then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.message) { lastId = Math.max(lastId, j.message.id); }
        if (j && j.error) addMsg('bot', j.error);
      })
      .catch(function () { addMsg('bot', 'الرسالة ما وصلتش، جرّب تاني.'); });
  }

  /* ---------- assistant ---------- */
  function sendAssistant(text) {
    addMsg('me', text, null, '');
    var thinking = addMsg('bot', '…');
    fetch('/api/assistant', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text })
    }).then(function (r) { return r.json(); })
      .then(function (j) {
        thinking.remove();
        addMsg('bot', j.reply || 'مش قادر أرد دلوقتي.', j.links || []);
      })
      .catch(function () { thinking.remove(); addMsg('bot', 'في مشكلة في الاتصال، جرّب تاني.'); });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = (input.value || '').trim();
    if (!text) return;
    if (tab === 'support' && !supportReady()) {
      addMsg('bot', (status && status.telegram && status.telegram.label) || 'الشات البشري مش متصل دلوقتي.');
      return;
    }
    input.value = '';
    if (tab === 'support') sendSupport(text); else sendAssistant(text);
  });

  /* الحالة بتتحدّث أول ما الصفحة تفتح، عشان النقطة تبقى حقيقية من غير ما يفتح الشات */
  loadStatus();
  startStatus();

  /* auto-open via ?chat=support|assistant (useful for previews) */
  var qp = new URLSearchParams(location.search).get('chat');
  if (qp === 'support' || qp === 'assistant') open(qp);
  if (qp === 'assistant') {
    var pre = new URLSearchParams(location.search).get('q');
    setTimeout(function () { sendAssistant(pre || 'بكام ٦٦٠ UC في ببجي؟'); }, 600);
  }
})();
