/* ==========================================================================
   page-beme.js — جدول بیمه و شهریه
   ========================================================================== */
(function (w) {
  'use strict';

  var C = w.GymCore, S = w.GymStore;

  var $ = function (s) { return document.querySelector(s); };
  var tbody = $('#tbody');
  var emptyBox = $('#emptyBox');
  var search = $('#search');
  var fIns = $('#filterIns');
  var fFee = $('#filterFee');

  var sortKey = 'name';
  var sortDir = 1;

  var BADGE = { ok: 'badge--ok', soon: 'badge--warn', expired: 'badge--bad', none: 'badge--mute' };

  function insSortVal(s) {
    var d = C.daysUntil(s.insurance);
    return d === null ? 999999 : d;
  }

  function rows() {
    var q = (search.value || '').trim();
    var list = S.all();

    if (q) {
      var nq = C.toLatinDigits(q).replace(/ي/g, 'ی').replace(/ك/g, 'ک');
      list = list.filter(function (s) {
        var full = (s.first + ' ' + s.last + ' ' + s.note)
          .replace(/ي/g, 'ی').replace(/ك/g, 'ک');
        return full.indexOf(nq) > -1;
      });
    }
    if (fIns.value) {
      list = list.filter(function (s) { return C.insuranceStatus(s.insurance).key === fIns.value; });
    }
    if (fFee.value) {
      var want = fFee.value === 'paid';
      list = list.filter(function (s) { return s.tuition === want; });
    }

    list.sort(function (a, b) {
      var r;
      if (sortKey === 'ins') {
        r = insSortVal(a) - insSortVal(b);
      } else {
        var x = S.fullName(a), y = S.fullName(b);
        try { r = x.localeCompare(y, 'fa'); } catch (e) { r = x < y ? -1 : 1; }
      }
      return r * sortDir;
    });
    return list;
  }

  function renderStats() {
    var st = S.stats();
    var cells = [
      { n: st.total,   l: 'کل هنرجویان',   c: '' },
      { n: st.ok,      l: 'بیمه معتبر',     c: 'stat--ok' },
      { n: st.soon,    l: 'نزدیک اتمام',    c: 'stat--warn' },
      { n: st.expired, l: 'بیمه منقضی',     c: 'stat--bad' },
      { n: st.paid,    l: 'شهریه پرداخت‌شده', c: 'stat--ok' },
      { n: st.unpaid,  l: 'شهریه بدهکار',   c: 'stat--bad' }
    ];
    $('#stats').innerHTML = cells.map(function (x) {
      return '<div class="stat ' + x.c + '"><div class="stat__n num">' +
             C.toFaDigits(x.n) + '</div><div class="stat__l">' + x.l + '</div></div>';
    }).join('');
  }

  function render() {
    var list = rows();
    if (!list.length) {
      tbody.innerHTML = '';
      emptyBox.classList.remove('hidden');
      return;
    }
    emptyBox.classList.add('hidden');

    tbody.innerHTML = list.map(function (s, i) {
      var st = C.insuranceStatus(s.insurance);
      var insClass = st.key === 'expired' ? 'exp-bad' : (st.key === 'soon' ? 'exp-soon' : '');
      var dateTxt = st.key === 'none' ? '—' : C.toFaDigits(s.insurance);
      var daysTxt = '';
      if (st.key === 'expired') daysTxt = C.toFaDigits(Math.abs(st.days)) + ' روز گذشته';
      else if (st.key === 'soon') daysTxt = C.toFaDigits(st.days) + ' روز مانده';
      else if (st.key === 'ok') daysTxt = C.toFaDigits(st.days) + ' روز مانده';

      var insCell = '<td class="' + insClass + '" data-label="اعتبار بیمه">';

      return '<tr>' +
        '<td class="idx num">' + C.toFaDigits(i + 1) + '</td>' +
        '<td class="name">' + C.esc(S.fullName(s)) +
          (s.note ? '<br><span style="font-size:.72rem;font-weight:400;color:var(--text-mute)">' +
                    C.esc(s.note) + '</span>' : '') +
        '</td>' +
        insCell + '<span class="num">' + dateTxt + '</span>' +
          (daysTxt ? '<span class="cell-sub">' + daysTxt + '</span>' : '') +
        '</td>' +
        '<td data-label="وضعیت بیمه"><span class="badge ' + BADGE[st.key] + '">' +
          st.label + '</span></td>' +
        '<td data-label="شهریه"><span class="badge ' +
          (s.tuition ? 'badge--ok">✓ پرداخت شده' : 'badge--bad">✕ پرداخت نشده') +
          '</span></td>' +
      '</tr>';
    }).join('');
  }

  function reportText() {
    var list = rows();
    var out = 'بسم الله الرحمن الرحیم\n\n';
    out += 'باشگاه کیوکوشین شهید هریری\n';
    out += 'وضعیت بیمه و شهریه — ' + C.prettyToday() + '\n';
    out += '────────────────────\n';
    list.forEach(function (s, i) {
      var st = C.insuranceStatus(s.insurance);
      out += (i + 1) + '. ' + S.fullName(s) + '\n';
      out += '   بیمه: ' + (st.key === 'none' ? 'ثبت نشده' : s.insurance + ' (' + st.label + ')') + '\n';
      out += '   شهریه: ' + (s.tuition ? 'پرداخت شده ✓' : 'پرداخت نشده ✕') + '\n';
    });
    var st2 = S.stats();
    out += '────────────────────\n';
    out += 'جمع: ' + st2.total + ' هنرجو | بیمه منقضی: ' + st2.expired +
           ' | شهریه بدهکار: ' + st2.unpaid + '\n';
    return out;
  }

  /* ---------------------------------------------------------------- رویدادها */
  var t;
  search.addEventListener('input', function () {
    clearTimeout(t);
    t = setTimeout(render, 160);
  });
  fIns.addEventListener('change', render);
  fFee.addEventListener('change', render);

  $('#sortSel').addEventListener('change', function (e) {
    sortKey = e.target.value;
    sortDir = 1;
    render();
  });

  $('#clearBtn').addEventListener('click', function () {
    search.value = '';
    fIns.value = '';
    fFee.value = '';
    $('#sortSel').value = 'name';
    sortKey = 'name';
    sortDir = 1;
    render();
  });

  Array.prototype.forEach.call(document.querySelectorAll('.sort-h'), function (b) {
    b.style.cssText = 'background:none;border:0;color:inherit;font:inherit;cursor:pointer;padding:0';
    b.addEventListener('click', function () {
      var k = b.dataset.sort;
      sortDir = (sortKey === k) ? -sortDir : 1;
      sortKey = k;
      $('#sortSel').value = k;
      Array.prototype.forEach.call(document.querySelectorAll('.sort-h'), function (x) {
        x.textContent = x.textContent.replace(/ [▲▼]$/, '');
      });
      b.textContent = b.textContent + (sortDir === 1 ? ' ▲' : ' ▼');
      render();
    });
  });

  $('#printBtn').addEventListener('click', function () { w.print(); });

  $('#copyBtn').addEventListener('click', function () {
    C.copyText(reportText()).then(
      function () { C.toast('گزارش کپی شد.', 'ok'); },
      function () { C.toast('کپی نشد؛ دستی انتخاب کنید.', 'err'); }
    );
  });

  var line = S.updatedAt()
    ? 'آخرین به‌روزرسانی: ' + C.toFaDigits(S.updatedAt()) + (S.isLocal() ? ' (ذخیره محلی)' : '')
    : 'امروز: ' + C.prettyToday();
  document.getElementById('updatedLine').textContent = line;

  renderStats();
  render();
})(window);
