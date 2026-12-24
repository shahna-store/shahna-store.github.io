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
  var greeted = false;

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

  function greeting() {
    if (greeted) return;
    greeted = true;
    addMsg('bot', 'أهلاً بيك في شحنة 👋\nاكتب رسالتك هنا وفريق الدعم هيرد عليك في نفس الشات ده. لو مستعجل على سعر، جرّب تاب «المساعد الذكي».');
  }

  function setTab(next) {
    tab = next;
    Array.prototype.forEach.call(document.querySelectorAll('.chat-tab'), function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-tab') === next);
    });
    $('#chatSub').textContent = next === 'support' ? 'بنرد عليك هنا في الموقع' : 'بيرد من الكتالوج والأسئلة الشائعة';
    input.placeholder = next === 'support' ? 'اكتب رسالتك…' : 'اسأل عن سعر لعبة أو تطبيق…';
    body.innerHTML = '';
    if (next === 'support') {
      greeting();
      loadMessages(true);
      startPoll();
    } else {
      stopPoll();
      addMsg('bot', 'أنا المساعد الذكي. أقدر أقولك أسعار الألعاب والتطبيقات من الكتالوج، وسعر التحويل، وخطوات الشحن وطرق الدفع.\nمش هخمّن سعر مش موجود في الكتالوج.');
    }
    scrollDown();
  }

  function open(which) {
    panel.hidden = false;
    fab.hidden = true;
    setTab(which || 'support');
    setTimeout(function () { input.focus(); }, 80);
  }
  function close() { panel.hidden = true; fab.hidden = false; stopPoll(); }

  $('#chatFab').addEventListener('click', function () { open('support'); });
  $('#chatClose').addEventListener('click', close);
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open-chat]');
    if (!t) return;
    e.preventDefault();
    open(t.getAttribute('data-open-chat') || 'support');
  });
  Array.prototype.forEach.call(document.querySelectorAll('.chat-tab'), function (b) {
    b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); });
  });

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
    addMsg('me', text, null, '');
    fetch('/api/support/message', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: sid, text: text })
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
    input.value = '';
    if (tab === 'support') sendSupport(text); else sendAssistant(text);
  });

  /* auto-open via ?chat=support|assistant (useful for previews) */
  var qp = new URLSearchParams(location.search).get('chat');
  if (qp === 'support' || qp === 'assistant') open(qp);
  if (qp === 'assistant') {
    var pre = new URLSearchParams(location.search).get('q');
    setTimeout(function () { sendAssistant(pre || 'بكام ٦٦٠ UC في ببجي؟'); }, 250);
  }
})();
