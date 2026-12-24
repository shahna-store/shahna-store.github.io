(function () {
  'use strict';
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function ar(s) {
    return '\u200F' + String(s).replace(/[0-9]/g, function (d) { return AR[+d]; }).replace(/,/g, '٬').replace(/\./g, '٫');
  }
  function egp(n) { return '\u2068' + ar(Math.round(Number(n) || 0).toLocaleString('en-US')) + '\u2069' + ' ج'; }
  function num(v) { return Number(String(v || '').replace(/[٠-٩]/g, function (d) { return AR.indexOf(d); }).replace(/[^\d.]/g, '')) || 0; }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var data = {};
  try { data = JSON.parse($('#page-data').textContent || '{}'); } catch (e) {}

  /* ---------- mobile menu / search ---------- */
  var menuBtn = $('#menuBtn'), drawer = $('#drawerWrap');
  function closeDrawer() { if (!drawer) return; drawer.hidden = true; document.body.classList.remove('drawer-open'); }
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      drawer.hidden = false;
      document.body.classList.add('drawer-open');
    });
    drawer.addEventListener('click', function (e) {
      if (e.target.closest('[data-drawer-close]')) closeDrawer();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
  }
  var searchBtn = $('#searchBtn');
  if (searchBtn) searchBtn.addEventListener('click', function () {
    var f = $('#siteSearch');
    if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); }
    else location.href = '/categories';
  });

  var search = $('#siteSearch');
  if (search) {
    var idx = null;
    try {
      var pd = document.getElementById('page-data');
      if (pd) idx = (JSON.parse(pd.textContent || '{}') || {}).idx || null;
    } catch (e) { idx = null; }
    var resEl = document.getElementById('homeResults');
    search.addEventListener('input', function () {
      var q = search.value.trim().toLowerCase();
      var cards = $$('[data-search]');
      var shown = 0;
      cards.forEach(function (c) {
        var hit = !q || (c.getAttribute('data-search') || '').toLowerCase().indexOf(q) > -1;
        c.style.display = hit ? '' : 'none';
        if (hit) shown++;
      });
      var hits = 0;
      if (resEl && idx) {
        if (!q) {
          resEl.hidden = true;
          resEl.innerHTML = '';
        } else {
          var found = idx.filter(function (it) {
            return ((it.n || '') + ' ' + (it.w || '') + ' ' + (it.a || '')).toLowerCase().indexOf(q) > -1;
          }).slice(0, 12);
          hits = found.length;
          resEl.innerHTML = found.map(function (it) {
            return '<a class="sres-row" href="' + it.h + '"><b>' + it.n + '</b><small>' + (it.c || '') + '</small></a>';
          }).join('');
          resEl.hidden = hits === 0;
        }
      }
      var empty = $('#searchEmpty');
      if (empty) empty.hidden = (shown > 0 || hits > 0);
    });
  }

  /* ---------- paste button ---------- */
  var pasteBtn = $('#pasteBtn');
  if (pasteBtn) pasteBtn.addEventListener('click', function () {
    var t = $('#targetField');
    if (!t) return;
    var put = function (v) {
      if (!v) return;
      t.value = String(v).trim();
      t.dispatchEvent(new Event('input', { bubbles: true }));
      t.focus();
    };
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(put).catch(function () { t.focus(); });
    } else { t.focus(); }
  });

  /* ---------- home: one-tap re-order of the last app ---------- */
  var rh = $('#reorderHome');
  if (rh) {
    var rec = null;
    try { rec = JSON.parse(localStorage.getItem('shnha-recent') || 'null'); } catch (e) {}
    if (rec && rec.href) {
      var mk2 = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
      rh.hidden = false;
      rh.appendChild(mk2('span', 'reorder-t', 'اشحن تاني'));
      var a = mk2('a', 'reorder-app');
      a.href = rec.href;
      if (rec.logo) { var im = document.createElement('img'); im.src = rec.logo; im.alt = ''; im.loading = 'lazy'; a.appendChild(im); }
      var tx = mk2('span', 'reorder-app-t');
      tx.appendChild(mk2('b', null, rec.name || ''));
      tx.appendChild(mk2('small', null, (rec.pkgName || '') + (rec.price ? ' · ' + egp(rec.price) : '')));
      a.appendChild(tx);
      a.appendChild(mk2('span', 'reorder-go', 'اطلب تاني'));
      rh.appendChild(a);
    }
  }

  /* ---------- copy ---------- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy]');
    if (!btn) return;
    var text = btn.getAttribute('data-copy');
    var done = function () { var t = btn.innerHTML; btn.textContent = 'اتنسخ ✓'; setTimeout(function () { btn.innerHTML = t; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done);
    else done();
  });

  /* ---------- order modal (exchange) ---------- */
  var modal = $('#orderModal');
  var modalSubmit = null;
  function openModal(html, onSubmit) {
    if (!modal) return;
    $('#modalSum').innerHTML = html;
    $('#modalErr').hidden = true;
    modalSubmit = onSubmit;
    modal.hidden = false;
    setTimeout(function () { var n = $('#custName'); if (n) n.focus(); }, 60);
  }
  function closeModal() { if (modal) modal.hidden = true; }
  function postOrder(payload, onErr, onNotice) {
    fetch('/api/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.j && res.j.notice) {
          if (onNotice) { onNotice(res.j.notice); return; }
          throw new Error(res.j.notice.message || 'مش متاح.');
        }
        if (!res.ok || !res.j.ok) throw new Error((res.j && res.j.error) || 'حصلت مشكلة، جرّب تاني.');
        location.href = '/order/' + res.j.number + (res.j.token ? '?t=' + encodeURIComponent(res.j.token) : '');
      })
      .catch(function (e) { if (onErr) onErr(e.message); });
  }
  if (modal) {
    $('#cancelOrder').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    $('#confirmOrder').addEventListener('click', function () {
      var name = ($('#custName').value || '').trim();
      var phone = ($('#custPhone').value || '').trim();
      var err = $('#modalErr');
      if (name.length < 2) { err.textContent = 'اكتب اسمك الأول.'; err.hidden = false; return; }
      if (phone.replace(/\D/g, '').length < 10) { err.textContent = 'اكتب رقم موبايل صحيح.'; err.hidden = false; return; }
      err.hidden = true;
      var btn = this; btn.disabled = true; btn.textContent = 'بنعمل الطلب…';
      if (modalSubmit) modalSubmit({ name: name, phone: phone });
    });
  }

  /* ---------- product page ---------- */
  var pkgGrid = $('#pkgGrid');
  if (pkgGrid && data.product) {
    var picked = null, pay = null;
    var buyBtn = $('#buyBtn');
    var target = $('#targetField');
    var IC_OK = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4L19 7"/></svg>';
    var IC_BAD = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 8v5M12 16.5h.01"/></svg>';
    /* ---------- sticky selection bar + motion ---------- */
    var bar = $('#selBar'), barQty = $('#barQty'), barGift = $('#barGift'), barPrice = $('#barPrice'), barBuy = $('#barBuy');
    var barShown = null;
    function tweenNum(el, from, to) {
      if (!el) return;
      if (from == null || !window.requestAnimationFrame) { el.textContent = ar(to.toLocaleString('en-US')); return; }
      var t0 = performance.now(), dur = 340;
      function step(t) {
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = ar(Math.round(from + (to - from) * e).toLocaleString('en-US'));
        if (k < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    function expandBar() {
      if (!bar) return;
      bar.classList.remove('is-empty');
      var hint = document.getElementById('barHint');
      if (hint) hint.hidden = true;
      if (barQty) barQty.hidden = false;
      var pw = document.getElementById('barPriceWrap');
      if (pw) pw.hidden = false;
      var bb = document.getElementById('buyBtn');
      if (bb) bb.hidden = false;
    }
    function updateBar(b) {
      if (!bar) return;
      expandBar();
      var price = Number(b.getAttribute('data-price'));
      barQty.textContent = b.getAttribute('data-name');
      var gq = Number(b.getAttribute('data-gift') || 0);
      if (gq > 0 && data.giftsOn) { barGift.textContent = '+ ' + ar(gq) + ' ' + (b.getAttribute('data-giftunit') || '') + ' هدية'; barGift.hidden = false; }
      else { barGift.hidden = true; }
      tweenNum(barPrice, barShown, price);
      barShown = price;
      bar.classList.add('is-on');
      bar.setAttribute('aria-hidden', 'false');
      document.body.classList.add('bar-on');
    }
    if (barBuy) barBuy.addEventListener('click', function () { buyBtn.click(); });

    /* ---------- remember the buyer: last ID + last package (local only) ---------- */
    function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function mk(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function rememberPick(b) {
      var img = document.querySelector('.tu-app-img');
      lsSet('shnha-recent', {
        name: data.product.name || '', href: location.pathname, logo: img ? img.getAttribute('src') : '',
        pkgId: b.getAttribute('data-pkg'), pkgName: b.getAttribute('data-name'),
        price: Number(b.getAttribute('data-price')), target: target ? String(target.value || '').trim() : ''
      });
      lsSet('shnha-app-' + data.product.slug, {
        pkgId: b.getAttribute('data-pkg'), target: target ? String(target.value || '').trim() : ''
      });
    }
    (function restoreLast() {
      var saved = lsGet('shnha-app-' + data.product.slug);
      if (!saved || !saved.pkgId) return;
      if (saved.target && target && !target.value) {
        target.value = saved.target;
        target.dispatchEvent(new Event('input', { bubbles: true }));
      }
      var el = document.querySelector('.pkg[data-pkg="' + String(saved.pkgId).replace(/"/g, '') + '"]');
      var strip = $('#reorderStrip');
      if (!el || !strip) return;
      strip.hidden = false;
      strip.appendChild(mk('span', 'reorder-t', 'آخر باقة اخترتها هنا'));
      var btn = mk('button', 'reorder-b', el.getAttribute('data-name') + ' · ' + egp(el.getAttribute('data-price')) + ' — اختارها تاني');
      btn.type = 'button';
      btn.addEventListener('click', function () {
        el.click();
        try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
      });
      strip.appendChild(btn);
    })();

    /* ---------- live ID check: FORMAT ONLY (no account lookup exists) ---------- */
    var idCheck = $('#idCheck'), idTimer = null, idState = '';
    function setCheck(state, html) {
      idState = state;
      if (!idCheck) return;
      idCheck.setAttribute('data-state', state);
      idCheck.innerHTML = html;
    }
    function fmtCheck(v) {
      var f = data.product.field || {};
      var digits = v.replace(/[\s\-]/g, '');
      if (f.format === 'digits') {
        if (!/^\d+$/.test(digits)) return setCheck('bad', IC_BAD + 'الآي دي أرقام بس — شيل الحروف والرموز.');
        if (digits.length < (f.min || 6)) return setCheck('bad', IC_BAD + 'الرقم قصير — راجع الآي دي.');
        if (digits.length > (f.max || 14)) return setCheck('bad', IC_BAD + 'الرقم طويل — راجع الآي دي.');
        return setCheck('ok', IC_OK + 'الشكل صحيح — بنراجع الآي دي قبل الشحن.');
      }
      if (f.format === 'email') {
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return setCheck('bad', IC_BAD + 'الإيميل مش مظبوط — راجعه.');
        return setCheck('ok', IC_OK + 'الشكل صحيح — بنراجع البيانات قبل الشحن.');
      }
      return setCheck('ok', IC_OK + 'الشكل صحيح.');
    }

    /* لحظة الاختيار: الكارت بيرتفع، واللي جاي مع الشحن بيظهر جوّاه */
    function showCombo(card) {
      var text = card.getAttribute('data-combo') || '';
      var old = card.querySelector('.pkg-combo');
      if (old) old.remove();
      if (!text) return;
      var line = document.createElement('span');
      line.className = 'pkg-combo';
      line.textContent = text;
      card.appendChild(line);
      requestAnimationFrame(function () { line.classList.add('is-in'); });
    }

    pkgGrid.addEventListener('click', function (e) {
      var b = e.target.closest('.pkg'); if (!b) return;
      $$('.pkg', pkgGrid).forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      picked = { id: b.getAttribute('data-pkg'), name: b.getAttribute('data-name'), price: Number(b.getAttribute('data-price')) };
      $('#sumPkg').textContent = picked.name;
      $('#sumTotal').textContent = egp(picked.price);
      var giftRow = $('#sumGiftRow'), giftQty = data.giftsOn ? Number(b.getAttribute('data-gift') || 0) : 0;
      if (giftRow) {
        if (giftQty > 0) {
          $('#sumGift').textContent = b.getAttribute('data-giftline') || ('+ ' + ar(giftQty));
          giftRow.hidden = false;
        } else { giftRow.hidden = true; }
      }
      showCombo(b);
      buyBtn.disabled = false;
      buyBtn.textContent = (data.product.kind === 'ai' ? 'اطلب الخدمة · ' : data.product.kind === 'sub' ? 'اشترك الآن · ' : 'اشحن الآن · ') + egp(picked.price);
      updateBar(b);
      rememberPick(b);
    });
    if (target) target.addEventListener('input', function () {
      var v = target.value.trim();
      $('#sumTarget').textContent = v || '—';
      if (!idCheck) return;
      clearTimeout(idTimer);
      if (!v) { idCheck.removeAttribute('data-state'); idCheck.innerHTML = ''; idState = ''; return; }
      setCheck('checking', '<span class="spin"></span>بنتأكد من الشكل…');
      idTimer = setTimeout(function () { fmtCheck(v); }, 400);
    });
    var payRow = $('#payRow');
    if (payRow) payRow.addEventListener('click', function (e) {
      var b = e.target.closest('.pay'); if (!b || b.hasAttribute('data-display')) return;
      $$('.pay', payRow).forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      pay = b.getAttribute('data-pay');
    });
    var briefFile = $('#briefImage'), briefPick = $('#pickBrief');
    if (briefPick && briefFile) {
      briefPick.addEventListener('click', function () { briefFile.click(); });
      briefFile.addEventListener('change', function () {
        var f = briefFile.files && briefFile.files[0];
        var errBox = $('#buyErr');
        if (!f) return;
        if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) { errBox.textContent = 'الصورة لازم تكون PNG أو JPG.'; errBox.hidden = false; return; }
        if (f.size > 5 * 1024 * 1024) { errBox.textContent = 'الصورة كبيرة — أقصى حجم ٥ ميجا.'; errBox.hidden = false; return; }
        var rd = new FileReader();
        rd.onload = function () {
          try { sessionStorage.setItem('shnha-brief-' + data.product.slug, String(rd.result)); } catch (e) {}
          $('#briefPreview').innerHTML = '<img src="' + rd.result + '" alt="صورة مرجعية">';
          errBox.hidden = true;
        };
        rd.readAsDataURL(f);
      });
    }

    buyBtn.addEventListener('click', function () {
      var errBox = $('#buyErr');
      var err = null;
      var val = target ? String(target.value || '').trim() : '';
      if (!picked) err = 'اختار باقة الأول.';
      else if (idState === 'bad') err = 'راجع ' + data.product.field.label + ' — الشكل مش مظبوط.';
      else if (!val) err = 'اكتب ' + data.product.field.label + '.';
      else if (data.product.kind === 'ai' && val.length < 10) err = 'اكتب بريف الطلب بالتفصيل — ١٠ حروف على الأقل.';
      else if (data.product.kind === 'sub' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)) err = 'اكتب إيميل صحيح عشان الاشتراك يتفعّل عليه.';
      if (err) { errBox.textContent = err; errBox.hidden = false; return; }
      errBox.hidden = true;
      buyBtn.classList.add('is-loading');
      buyBtn.disabled = true;
      location.href = '/pay/' + data.product.slug + '?pkg=' + encodeURIComponent(picked.id) +
        '&target=' + encodeURIComponent(target.value.trim()) + (pay ? '&pay=' + encodeURIComponent(pay) : '');
    });
  }

  /* ---------- load more tiles ---------- */
  var loadMore = $('#loadMore');
  if (loadMore) loadMore.addEventListener('click', function () {
    var tpl = $('#moreTiles'), grid = $('#tileGrid');
    if (tpl && grid) grid.insertAdjacentHTML('beforeend', tpl.innerHTML);
    loadMore.remove();
  });

  /* ---------- payment sheet (خطوة الدفع) ---------- */
  var payBtn = $('#payBtn');
  if (payBtn && data.product && data.pkg && data.methods) {
    var chosen = (data.methods.filter(function (m) { return m.id === data.selected; })[0]) || data.methods[0];
    var receipt = null;
    var addrEl = $('#payAddress');
    var hintEl = $('#addrHint');
    var chosenEl = $('#chosenMethod');

    function paint(m) {
      chosen = m;
      if (addrEl) { addrEl.value = m.address; addrEl.setAttribute('aria-label', m.label || 'عنوان التحويل'); }
      var addrRow = $('#addrRow');
      if (addrRow) addrRow.classList.toggle('is-long', m.id === 'card');
      var cp = $('#copyAddr');
      if (cp) cp.setAttribute('data-copy', m.address);
      var holderEl = $('#payHolder'), holderRow = $('#holderRow'), holderHint = $('#holderHint'), holderHintTxt = $('#holderHintTxt');
      if (holderEl) holderEl.value = m.holder || '';
      if (holderRow) holderRow.hidden = !m.holder;
      if (holderHint) holderHint.hidden = !m.holder;
      if (holderHintTxt && m.holder) holderHintTxt.textContent = (m.holderLabel || 'اسم صاحب الكارت') + ' — راجع الاسم في تطبيق البنك قبل ما تأكد التحويل.';
      var ch = $('#copyHolder');
      if (ch) ch.setAttribute('data-copy', m.holder || '');
      if (hintEl) hintEl.innerHTML = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg> ' + m.hint;
      if (chosenEl) chosenEl.textContent = 'اختارت ' + m.name;
      var chosenSub = $('#chosenSub');
      if (chosenSub) chosenSub.textContent = 'حوّل المبلغ بالظبط على ' + (m.label || m.name);
      var nameLabel = $('.sheet-step:nth-of-type(4) .sx b');
      if (nameLabel) nameLabel.textContent = 'اسمك على ' + m.name;
    }

    var tabs = $('#payTabs');
    if (tabs) tabs.addEventListener('click', function (e) {
      var b = e.target.closest('.pay-tab');
      if (!b) return;
      var m = data.methods.filter(function (x) { return x.id === b.getAttribute('data-method'); })[0];
      if (!m) return;
      if (m.reveal && !m.address) {
        var u = new URL(location.href);
        u.searchParams.set('pay', m.id);
        location.href = u.toString();
        return;
      }
      $$('.pay-tab', tabs).forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      payBtn.disabled = false;
      paint(m);
    });

    /* ملخص العروض: بيتحدّث لما يكتب رقمه أو عيد ميلاده */
    var sumRows = $('#sumRows'), sumTotal = $('#sumTotal'), amountBig = $('#amountBig'), quoteHint = $('#quoteHint');
    var quoteTimer = null, lastQuoteKey = '';
    function escHtml(s) {
      return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    var currentFree = Boolean(data.free);
    function paintQuote(q) {
      if (!q) return;
      currentFree = Number(q.total) === 0;
      var stepsEl = $('#paySteps'), freeBannerEl = $('#freeBanner');
      if (stepsEl) stepsEl.hidden = currentFree;
      if (freeBannerEl) freeBannerEl.hidden = !currentFree;
      if (sumRows) {
        sumRows.innerHTML = (q.rows || []).map(function (r) {
          var v = r.kind === 'gift' ? '+ ' + ar(r.qty) + ' ' + (q.unit || '')
            : (r.kind === 'discount' ? '− ' + egp(r.egp) : '');
          return '<div class="sum-row ' + escHtml(r.kind) + '"><span>' + escHtml(r.label) + '</span>' + (v ? '<b>' + v + '</b>' : '') + '</div>';
        }).join('');
      }
      if (sumTotal) sumTotal.textContent = egp(q.total);
      if (amountBig) amountBig.textContent = egp(q.total);
      if (quoteHint) quoteHint.hidden = true;
    }
    function refreshQuote() {
      var phoneEl = $('#payPhone'), bdayEl = $('#payBirthday');
      var phone = phoneEl ? String(phoneEl.value || '').replace(/\D/g, '') : '';
      var bdayRaw = bdayEl ? String(bdayEl.value || '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }) : '';
      var bm = bdayRaw.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
      var birthday = bm ? (bm[3] + '-' + ('0' + bm[2]).slice(-2) + '-' + ('0' + bm[1]).slice(-2)) : '';
      if (phone.length < 10 && !birthday) return;
      var key = phone + '|' + birthday;
      if (key === lastQuoteKey) return;
      lastQuoteKey = key;
      fetch('/api/quote?productId=' + encodeURIComponent(data.product.id) +
        '&packageId=' + encodeURIComponent(data.pkg.id) +
        '&phone=' + encodeURIComponent(phone.length >= 10 ? phone : '') +
        '&birthday=' + encodeURIComponent(birthday))
        .then(function (r) { return r.json(); })
        .then(function (q) { if (q && q.ok) paintQuote(q); })
        .catch(function () { lastQuoteKey = ''; });
    }
    function queueQuote() {
      clearTimeout(quoteTimer);
      quoteTimer = setTimeout(refreshQuote, 450);
    }
    var phoneInput = $('#payPhone');
    if (phoneInput) { phoneInput.addEventListener('input', queueQuote); phoneInput.addEventListener('blur', refreshQuote); }
    var bdayInput = $('#payBirthday');
    if (bdayInput) { bdayInput.addEventListener('input', queueQuote); bdayInput.addEventListener('blur', refreshQuote); }

    var input = $('#receiptInput');
    var pick = $('#pickReceipt');
    if (pick && input) {
      pick.addEventListener('click', function () { input.click(); });
      input.addEventListener('change', function () {
        var f = input.files && input.files[0];
        var errBox = $('#payErr');
        if (!f) return;
        if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) {
          errBox.textContent = 'الملف لازم يكون صورة PNG أو JPG.'; errBox.hidden = false; return;
        }
        if (f.size > (data.maxMB || 5) * 1024 * 1024) {
          errBox.textContent = 'الصورة كبيرة — أقصى حجم ' + ar(data.maxMB || 5) + ' ميجا.'; errBox.hidden = false; return;
        }
        var rd = new FileReader();
        rd.onload = function () {
          receipt = { image: String(rd.result), filename: f.name };
          var pv = $('#receiptPreview');
          pv.innerHTML = '<img src="' + rd.result + '" alt="صورة التحويل">';
          errBox.hidden = true;
        };
        rd.readAsDataURL(f);
      });
    }

    var briefImage = null;
    try {
      var storedBrief = data.slug ? sessionStorage.getItem('shnha-brief-' + data.slug) : null;
      if (storedBrief) {
        briefImage = { image: storedBrief, filename: 'brief.png' };
        var thumb = $('#briefThumb');
        if (thumb) thumb.innerHTML = '<img src="' + storedBrief + '" alt="صورة مرجعية">';
      }
    } catch (e) {}

    payBtn.addEventListener('click', function () {
      var errBox = $('#payErr');
      var name = ($('#payName').value || '').trim();
      var phone = ($('#payPhone').value || '').trim();
      var err = null;
      if (!data.target) err = 'ارجع لصفحة الباقة واكتب ' + data.product.field.label + ' الأول.';
      else if (!currentFree && !receipt) err = 'ارفع صورة التحويل الأول.';
      else if (name.length < 2) err = 'اكتب اسمك على التحويل.';
      else if (phone.replace(/\D/g, '').length < 10) err = 'اكتب رقم موبايل صحيح.';
      if (err) { errBox.textContent = err; errBox.hidden = false; errBox.scrollIntoView({ block: 'center' }); return; }
      errBox.hidden = true;
      payBtn.disabled = true; payBtn.textContent = 'بنبعت الطلب…';
      var bdayRaw = $('#payBirthday') ? ($('#payBirthday').value || '').trim() : '';
      var bday = '';
      if (bdayRaw) {
        var dm = bdayRaw.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
        if (!dm) { err = 'اكتب عيد ميلادك بالشكل يوم/شهر/سنة.'; errBox.textContent = err; errBox.hidden = false; return; }
        bday = dm[3] + '-' + ('0' + dm[2]).slice(-2) + '-' + ('0' + dm[1]).slice(-2);
      }
      var refCode = $('#payRef') ? ($('#payRef').value || '').trim() : '';
      var payload;
      if (data.bundle) {
        payload = {
          type: 'bundle', bundleId: data.bundle.id, targets: data.bundle.targets,
          payMethod: chosen.name, senderName: name, name: name, phone: phone, receipt: receipt,
          birthday: bday || undefined, referralCode: refCode || undefined
        };
      } else {
        payload = {
          type: 'product', productId: data.product.id, packageId: data.pkg.id,
          target: data.target, payMethod: currentFree ? 'مجاني' : chosen.name, senderName: name,
          name: name, phone: phone, receipt: currentFree ? null : receipt,
          briefImage: briefImage || undefined,
          birthday: bday || undefined, referralCode: refCode || undefined
        };
      }
      postOrder(payload, function (msg) {
        errBox.textContent = msg; errBox.hidden = false;
        payBtn.disabled = false; payBtn.textContent = 'تأكيد الدفع وإرسال الطلب';
      }, function (n) {
        /* رسالة عادية للعميل، مش خطأ: الباقة دي لأول طلب بس */
        var box = $('#payNotice');
        if (!box) return;
        var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
        var link = '';
        if (n.orderUrl) {
          link = '<a class="btn btn-ghost btn-sm go" href="' + esc(n.orderUrl) + '">افتح الطلب</a>';
        } else if (n.packageId) {
          link = '<a class="btn btn-ghost btn-sm go" href="/pay/' + encodeURIComponent(data.product.slug) + '?pkg=' + encodeURIComponent(n.packageId) +
            '&target=' + encodeURIComponent(data.target || '') + '">اطلب ' + esc(n.packageName) + ' بدالها</a>';
        }
        box.innerHTML = '<b>' + esc(n.message) + '</b>' + link;
        box.hidden = false;
        errBox.hidden = true;
        payBtn.disabled = false; payBtn.textContent = 'تأكيد الدفع وإرسال الطلب';
        box.scrollIntoView({ block: 'center' });
      });
    });
  }

  /* ---------- إعلانات ممولة ---------- */
  var adPay = $('#adPay');
  if (adPay && data.mode === 'ads' && data.ads) {
    var adPlat = (data.ads.platforms || [])[0] || null;
    var adReceipt = null;
    var adGrid = $('#adPlatforms');
    if (adGrid) adGrid.addEventListener('click', function (e) {
      var b = e.target.closest('.ad-plat'); if (!b) return;
      $$('.ad-plat', adGrid).forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      adPlat = { id: b.getAttribute('data-platform'), name: b.getAttribute('data-name'), price: Number(b.getAttribute('data-price')) };
      var nm = $('#adPlatName'), pr = $('#adPrice'), tt = $('#adTotal');
      if (nm) nm.textContent = adPlat.name;
      if (pr) pr.textContent = egp(adPlat.price);
      if (tt) tt.textContent = egp(adPlat.price);
      var cm = $('#chosenMethod');
      var m = (data.methods || []).filter(function (x) { return x.id === (data.selected || (data.methods[0] || {}).id); })[0];
      if (cm && m) cm.textContent = 'حوّل على ' + m.name;
    });

    var adInput = $('#receiptInput'), adPick = $('#pickReceipt');
    if (adPick && adInput) {
      adPick.addEventListener('click', function () { adInput.click(); });
      adInput.addEventListener('change', function () {
        var f = adInput.files && adInput.files[0];
        var errBox = $('#adErr');
        if (!f) return;
        if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) {
          errBox.textContent = 'الملف لازم يكون صورة PNG أو JPG.'; errBox.hidden = false; return;
        }
        if (f.size > (data.maxMB || 5) * 1024 * 1024) {
          errBox.textContent = 'الصورة كبيرة — أقصى حجم ' + ar(data.maxMB || 5) + ' ميجا.'; errBox.hidden = false; return;
        }
        var rd = new FileReader();
        rd.onload = function () {
          adReceipt = { image: String(rd.result), filename: f.name };
          $('#receiptPreview').innerHTML = '<img src="' + rd.result + '" alt="صورة التحويل">';
          errBox.hidden = true;
        };
        rd.readAsDataURL(f);
      });
    }

    var adTabs = $('#payTabs');
    if (adTabs) adTabs.addEventListener('click', function (e) {
      var b = e.target.closest('.pay-tab'); if (!b) return;
      var m = (data.methods || []).filter(function (x) { return x.id === b.getAttribute('data-method'); })[0];
      if (!m) return;
      if (m.reveal && !m.address) {
        var u2 = new URL(location.href);
        u2.searchParams.set('pay', m.id);
        location.href = u2.toString();
        return;
      }
      $$('.pay-tab', adTabs).forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      adPay.disabled = false;
      var addr = $('#payAddress'), cp = $('#copyAddr'), hint = $('#addrHint'), paid = $('#adPaidTo'), cm = $('#chosenMethod');
      if (addr) { addr.value = m.address; addr.setAttribute('aria-label', m.label || 'عنوان التحويل'); }
      if (paid) { paid.value = m.address; paid.setAttribute('aria-label', m.label || 'الرقم المدفوع له'); }
      if (cp) cp.setAttribute('data-copy', m.address);
      if (hint) hint.textContent = m.hint;
      if (cm) cm.textContent = 'حوّل على ' + m.name;
    });

    var copyBtn = $('#copyAddr');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var v = copyBtn.getAttribute('data-copy') || '';
      if (navigator.clipboard) navigator.clipboard.writeText(v);
    });

    adPay.addEventListener('click', function () {
      var errBox = $('#adErr');
      var err = null;
      var link = ($('#adLink') && $('#adLink').value || '').trim();
      var from = ($('#adFrom') && $('#adFrom').value || '').trim();
      if (!adPlat) err = 'اختار المنصة الأول.';
      else if (!/^https?:\/\/[^\s\/]+\.[^\s]{2,}/i.test(link)) err = 'اكتب رابط إعلان صحيح يبدأ بـ https://';
      else if (!adReceipt) err = 'ارفع صورة التحويل الأول.';
      else if (from.replace(/\D/g, '').length < 10) err = 'اكتب الرقم اللي حوّلت منه.';
      if (err) { errBox.textContent = err; errBox.hidden = false; errBox.scrollIntoView({ block: 'center' }); return; }
      errBox.hidden = true;
      adPay.disabled = true; adPay.textContent = 'بنبعت الطلب…';
      postOrder({
        type: 'ads', platform: adPlat.id, adLink: link,
        payMethod: (data.methods.filter(function (m) { return m.id === data.selected; })[0] || data.methods[0] || {}).name,
        transferredFrom: from, phone: from, name: 'إعلان ممول', receipt: adReceipt
      }, function (msg) {
        errBox.textContent = msg; errBox.hidden = false;
        adPay.disabled = false; adPay.textContent = 'ادفع الآن';
      });
    });
  }

  /* ---------- تبادل الأرصدة ---------- */
  var exBtn = $('#exBtn');
  if (exBtn && data.exchange) {
    var ex = data.exchange;
    var plats = ex.platforms || [];
    var plat = plats.filter(function (p) { return p.id === data.selected; })[0] || plats[0];
    var payChips = $$('#payChips .ex-chip');
    var payMethod = (payChips.filter(function (c) { return !c.disabled; })[0] || {}).getAttribute
      ? (payChips.filter(function (c) { return !c.disabled; })[0].getAttribute('data-paym'))
      : null;
    var amountEl = $('#amount'), getEl = $('#exGet'), payEl = $('#exPay'), rateEl = $('#exRate');

    function renderFields() {
      var box = $('#platFields');
      if (!box || !plat) return;
      box.innerHTML = (plat.fields || []).map(function (f) {
        if (f.type === 'select') {
          return '<label class="sel"><small>' + f.label + '</small><select data-field="' + f.key + '">' +
            (f.options || []).map(function (o) { return '<option>' + o + '</option>'; }).join('') + '</select></label>';
        }
        return '<label class="sel"><small>' + f.label + '</small><input class="input" data-field="' + f.key + '" type="' +
          (f.type === 'email' ? 'email' : 'text') + '" placeholder="' + (f.placeholder || '') + '" autocomplete="off"></label>';
      }).join('');
    }

    function calc() {
      var amt = num(amountEl.value);
      if (plat) rateEl.textContent = ar(plat.rate.toFixed(2)) + ' ج لكل ' + plat.unit;
      if (!amt || !plat) { getEl.textContent = '—'; payEl.textContent = '—'; return; }
      payEl.textContent = egp(amt);
      getEl.textContent = ar((amt / plat.rate).toFixed(2)) + ' ' + plat.unit;
      rateEl.textContent = ar(plat.rate.toFixed(2)) + ' ج لكل ' + plat.unit;
    }

    if ($('#platChips')) $('#platChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-plat]'); if (!b) return;
      $$('#platChips .ex-chip').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      plat = plats.filter(function (p) { return p.id === b.getAttribute('data-plat'); })[0];
      renderFields(); calc();
    });

    if ($('#payChips')) $('#payChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-paym]'); if (!b || b.disabled) return;
      $$('#payChips .ex-chip').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      payMethod = b.getAttribute('data-paym');
    });

    if (amountEl) amountEl.addEventListener('input', calc);
    renderFields(); calc();

    exBtn.addEventListener('click', function () {
      var errBox = $('#exErr');
      var amt = num(amountEl.value);
      var fields = {};
      $$('#platFields [data-field]').forEach(function (el) { fields[el.getAttribute('data-field')] = (el.value || '').trim(); });
      var missing = (plat.fields || []).filter(function (f) { return !fields[f.key]; })[0];
      var err = null;
      if (!amt) err = 'اكتب المبلغ بالجنيه.';
      else if (amt < Number(ex.minEgp)) err = 'الحد الأدنى ' + egp(ex.minEgp) + '.';
      else if (amt > Number(ex.maxEgp)) err = 'الحد الأقصى ' + egp(ex.maxEgp) + '.';
      else if (missing) err = 'اكتب ' + missing.label + '.';
      else if (!payMethod) err = 'اختار طريقة الدفع.';
      if (err) { errBox.textContent = err; errBox.hidden = false; return; }
      errBox.hidden = true;
      var out = (amt / plat.rate).toFixed(2);
      var summary =
        '<div>هتدفع <b>' + egp(amt) + '</b> وتستلم <b>' + ar(out) + ' ' + plat.unit + '</b> على ' + plat.name + '</div>' +
        '<div style="margin-top:6px" class="muted small">سعر المتجر: ' + ar(plat.rate.toFixed(2)) + ' ج لكل ' + plat.unit + '</div>';
      openModal(summary, function (cust) {
        postOrder({
          type: 'exchange', platform: plat.id, fields: fields, amountEgp: amt,
          payMethod: payMethod, name: cust.name, phone: cust.phone
        }, function (msg) {
          var e2 = $('#modalErr'); if (e2) { e2.textContent = msg; e2.hidden = false; }
          var b = $('#confirmOrder'); if (b) { b.disabled = false; b.textContent = 'تأكيد الطلب'; }
        });
      });
    });
  }


  /* ---------- order page: receipt upload ---------- */
  var pick = $('#pickReceipt');
  if (pick) {
    var input = $('#receiptInput');
    pick.addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      if (file.size > 6 * 1024 * 1024) {
        var e1 = $('#uploadErr'); e1.textContent = 'الصورة كبيرة، خليها أقل من ٦ ميجا.'; e1.hidden = false; return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var prev = $('#receiptPreview');
        prev.innerHTML = '<img src="' + reader.result + '" alt="preview">';
        pick.disabled = true; pick.textContent = 'بنرفع الصورة…';
        fetch('/api/orders/' + encodeURIComponent(data.order.number) + '/receipt', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: reader.result, filename: file.name, token: (data.order && data.order.token) || '' })
        }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
          .then(function (res) {
            if (!res.ok || !res.j.ok) throw new Error((res.j && res.j.error) || 'الرفع فشل');
            pick.textContent = 'تم الرفع ✓';
            setTimeout(function () { location.reload(); }, 900);
          })
          .catch(function (err) {
            pick.disabled = false; pick.textContent = 'جرّب تاني';
            var e2 = $('#uploadErr'); e2.textContent = err.message; e2.hidden = false;
          });
      };
      reader.readAsDataURL(file);
    });
  }
  /* ---------- حسابي: دخول / حساب جديد / تغيير كلمة السر / استرجاع ---------- */
  function accPost(url, payload) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); });
  }

  var accForm = $('#accForm');
  if (accForm) {
    var accTabs = $$('.acc-tab');
    var nameWrap = $('#accNameWrap');
    var accErr = $('#accErr');
    var accSubmit = $('#accSubmit');
    var accPass = $('#accPass');
    var accLabel = accSubmit ? accSubmit.innerHTML : 'دخول';
    function accShow(msg) { if (!accErr) return; accErr.textContent = msg; accErr.hidden = false; }
    function setAccMode(mode) {
      accForm.setAttribute('data-mode', mode);
      for (var i = 0; i < accTabs.length; i++) {
        var on = accTabs[i].getAttribute('data-acc-tab') === mode;
        accTabs[i].classList.toggle('is-active', on);
        accTabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      }
      if (nameWrap) nameWrap.hidden = mode !== 'new';
      if (accPass) accPass.setAttribute('autocomplete', mode === 'new' ? 'new-password' : 'current-password');
      if (accSubmit) accSubmit.innerHTML = mode === 'new' ? 'افتح حسابي' : accLabel;
      if (accErr) accErr.hidden = true;
    }
    for (var t = 0; t < accTabs.length; t++) {
      accTabs[t].addEventListener('click', function () { setAccMode(this.getAttribute('data-acc-tab')); });
    }
    accForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var mode = accForm.getAttribute('data-mode') || 'login';
      var name = (nameWrap && !nameWrap.hidden && $('#accName')) ? ($('#accName').value || '').trim() : '';
      var phone = ($('#accPhone').value || '').trim();
      var pass = ($('#accPass').value || '');
      if (mode === 'new' && name.length < 2) { accShow('اكتب اسمك.'); return; }
      if (phone.replace(/\D/g, '').length < 10) { accShow('اكتب رقم موبايل صحيح.'); return; }
      if (pass.length < 6) { accShow('كلمة السر لازم ٦ حروف أو أرقام على الأقل.'); return; }
      accErr.hidden = true;
      accSubmit.disabled = true;
      accSubmit.textContent = mode === 'new' ? 'بنفتح الحساب…' : 'بندخل…';
      accPost(mode === 'new' ? '/api/auth/register' : '/api/auth/login', { name: name, phone: phone, password: pass })
        .then(function (res) {
          if (res.ok && res.j && res.j.ok) { location.href = '/account'; return; }
          accShow((res.j && res.j.error) || 'ما قدرناش نكمل. جرّب تاني.');
          accSubmit.disabled = false;
          accSubmit.innerHTML = mode === 'new' ? 'افتح حسابي' : accLabel;
        })
        .catch(function () {
          accShow('في مشكلة في الاتصال. جرّب تاني.');
          accSubmit.disabled = false;
          accSubmit.innerHTML = mode === 'new' ? 'افتح حسابي' : accLabel;
        });
    });
  }

  var accReset = $('#accResetForm');
  if (accReset) {
    var rMsg = $('#accResetMsg'), rErr = $('#accResetErr'), rBtn = $('#accResetBtn');
    accReset.addEventListener('submit', function (e) {
      e.preventDefault();
      var phone = ($('#accResetPhone').value || '').trim();
      if (phone.replace(/\D/g, '').length < 10) { rErr.textContent = 'اكتب رقم موبايل صحيح.'; rErr.hidden = false; return; }
      rErr.hidden = true;
      rBtn.disabled = true;
      var lab = rBtn.textContent;
      rBtn.textContent = 'بنبعت…';
      accPost('/api/auth/reset', { phone: phone })
        .then(function (res) {
          rBtn.disabled = false;
          rBtn.textContent = lab;
          if (res.ok && res.j && res.j.ok) {
            accReset.hidden = true;
            rMsg.textContent = res.j.message || 'طلبك وصلنا.';
            rMsg.hidden = false;
            return;
          }
          rErr.textContent = (res.j && res.j.error) || 'ما قدرناش نبعت الطلب. جرّب تاني.';
          rErr.hidden = false;
        })
        .catch(function () {
          rBtn.disabled = false;
          rBtn.textContent = lab;
          rErr.textContent = 'في مشكلة في الاتصال. جرّب تاني.';
          rErr.hidden = false;
        });
    });
  }

  var accChange = $('#accChangeForm');
  if (accChange) {
    var cErr = $('#accChangeErr'), cMsg = $('#accChangeMsg'), cBtn = $('#accChangeBtn');
    accChange.addEventListener('submit', function (e) {
      e.preventDefault();
      var cur = ($('#accCurPass').value || '');
      var nw = ($('#accNewPass').value || '');
      var nw2 = ($('#accNewPass2').value || '');
      if (!cur) { cErr.textContent = 'اكتب كلمة السر الحالية.'; cErr.hidden = false; return; }
      if (nw.length < 6) { cErr.textContent = 'كلمة السر الجديدة لازم ٦ حروف أو أرقام على الأقل.'; cErr.hidden = false; return; }
      if (nw !== nw2) { cErr.textContent = 'الجديدة والتأكيد مش زي بعض.'; cErr.hidden = false; return; }
      cErr.hidden = true;
      cBtn.disabled = true;
      accPost('/api/auth/password', { current: cur, next: nw })
        .then(function (res) {
          cBtn.disabled = false;
          if (res.ok && res.j && res.j.ok) {
            accChange.hidden = true;
            cMsg.textContent = 'تم تغيير كلمة السر. الدخول بقى بيها من دلوقتي.';
            cMsg.hidden = false;
            return;
          }
          cErr.textContent = (res.j && res.j.error) || 'ما اتغيّرتش. جرّب تاني.';
          cErr.hidden = false;
        })
        .catch(function () {
          cBtn.disabled = false;
          cErr.textContent = 'في مشكلة في الاتصال. جرّب تاني.';
          cErr.hidden = false;
        });
    });
  }

})();

/* ---------- بحث الأسئلة الشائعة ---------- */
(function () {
  var box = document.getElementById('faqSearch');
  var body = document.getElementById('faqBody');
  if (!box || !body) return;
  var empty = document.getElementById('faqEmpty');
  var items = [].slice.call(body.querySelectorAll('[data-faq]'));
  var secs = [].slice.call(body.querySelectorAll('[data-faq-group]'));
  function norm(t) {
    return String(t || '').toLowerCase()
      .replace(/[\u064B-\u0652\u0670]/g, '')
      .replace(/[\u0622\u0623\u0625]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\s+/g, ' ')
      .trim();
  }
  var hay = items.map(function (it) { return norm(it.textContent); });
  function run() {
    var q = norm(box.value);
    var shown = 0;
    items.forEach(function (it, i) {
      var hit = !q || hay[i].indexOf(q) > -1;
      it.hidden = !hit;
      if (hit) shown++;
      if (q && hit) it.open = true;
      if (!q) it.open = false;
    });
    secs.forEach(function (s) {
      var any = [].slice.call(s.querySelectorAll('[data-faq]')).some(function (it) { return !it.hidden; });
      s.hidden = !any;
    });
    if (empty) empty.hidden = shown > 0;
  }
  box.addEventListener('input', run);
  var hash = (location.hash || '').replace('#', '');
  if (hash && hash !== 'pay') {
    box.value = hash;
    run();
  }
})();

/* ---------- فورم التواصل ---------- */
(function () {
  var cf = document.getElementById('contactForm');
  if (!cf) return;
  var err = document.getElementById('cfErr');
  var btn = document.getElementById('cfSend');
  function show(msg) {
    if (!err) return;
    err.textContent = msg;
    err.hidden = false;
  }
  var mailReady = cf.getAttribute('data-mail-ready') !== '0';
  cf.addEventListener('submit', function (e) {
    e.preventDefault();
    if (err) err.hidden = true;
    if (!mailReady) {
      show('الإرسال من الفورم مقفول دلوقتي. ابعت على support@getshahna.com وهنرد عليك.');
      return;
    }
    var email = (document.getElementById('cfEmail').value || '').trim();
    var message = (document.getElementById('cfMsg').value || '').trim();
    var order = (document.getElementById('cfOrder').value || '').trim();
    var hp = (document.getElementById('cfHp').value || '');
    if (!email || !message) { show('اكتب بريدك ورسالتك الأول.'); return; }
    btn.disabled = true;
    btn.textContent = 'بنبعت…';
    fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, message: message, order: order, hp: hp })
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok && res.j && res.j.ok) {
          cf.innerHTML = '<div class="ok-box"><b>وصلتنا رسالتك ✅</b><p class="muted small">هنرد على ' +
            email.replace(/[<>&]/g, '') + ' من بريد خدمة العملاء على طول — الدعم شغال ٢٤ ساعة. ولو مستعجل، واتساب المتجر أسرع طريق.</p></div>';
          return;
        }
        show((res.j && res.j.error) || 'الإرسال ما نجحش. جرّب تاني.');
        btn.disabled = false;
        btn.textContent = 'ابعت الرسالة';
      })
      .catch(function () {
        show('في مشكلة في الاتصال. جرّب تاني.');
        btn.disabled = false;
        btn.textContent = 'ابعت الرسالة';
      });
  });

})();
