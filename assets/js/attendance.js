/* ==========================================================================
   attendance.js — حضور و غیاب
   ========================================================================== */
(function (w) {
  'use strict';

  var C = w.GymCore, S = w.GymStore, A = w.GymAuth;
  var $ = function (s) { return document.querySelector(s); };

  var LABELS = { present: 'حاضر', excused: 'غیبت موجه', absent: 'غیبت غیرموجه' };
  var picks = {};          // id -> status
  var list = [];

  A.guard({
    title: 'ورود استاد',
    onPass: init
  });

  function init() {
    $('#todayLine').textContent = C.prettyToday();
    list = S.sorted();
    renderList();
    renderStats();
    wire();

    var dateInput = $('#sessionDate');
    dateInput.value = C.todayString();

    // اگر برای امروز چیزی ذخیره شده بود، خبر بده
    var saved = S.getAttendance(dateInput.value);
    $('#savedInfo').textContent = saved
      ? 'برای این تاریخ یک نسخه ذخیره‌شده وجود دارد — با دکمه «بازخوانی ذخیره‌شده» بیاوریدش.'
      : '';
  }

  function renderList() {
    var host = $('#studentsList');
    if (!list.length) {
      host.innerHTML = '<div class="empty"><span class="ico">👥</span>' +
        'هنوز هنرجویی ثبت نشده. از پنل مدیر هنرجو اضافه کنید.</div>';
      return;
    }
    host.innerHTML = list.map(function (s, i) {
      return '<div class="att-card" data-id="' + C.esc(s.id) + '">' +
        '<span class="att-card__num num">' + C.toFaDigits(i + 1) + '</span>' +
        '<span class="att-card__name">' + C.esc(S.fullName(s)) + '</span>' +
        '<span class="seg" role="group" aria-label="وضعیت ' + C.esc(S.fullName(s)) + '">' +
          '<button type="button" data-status="present" aria-pressed="false">حاضر</button>' +
          '<button type="button" data-status="excused" aria-pressed="false">موجه</button>' +
          '<button type="button" data-status="absent" aria-pressed="false">غیبت</button>' +
        '</span>' +
      '</div>';
    }).join('');
  }

  function setPick(id, status) {
    var card = $('.att-card[data-id="' + id + '"]');
    if (!card) return;
    if (picks[id] === status) {           // کلیک دوباره = لغو انتخاب
      delete picks[id];
      status = null;
    } else {
      picks[id] = status;
    }
    Array.prototype.forEach.call(card.querySelectorAll('.seg button'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.status === status));
    });
    if (status) card.setAttribute('data-chosen', status);
    else card.removeAttribute('data-chosen');
    renderStats();
  }

  function renderStats() {
    var n = { present: 0, excused: 0, absent: 0 };
    Object.keys(picks).forEach(function (k) { if (n[picks[k]] !== undefined) n[picks[k]]++; });
    var done = Object.keys(picks).length;
    $('#attStats').innerHTML = [
      { n: n.present, l: 'حاضر', c: 'stat--ok' },
      { n: n.excused, l: 'موجه', c: 'stat--warn' },
      { n: n.absent, l: 'غیبت', c: 'stat--bad' },
      { n: list.length - done, l: 'ثبت نشده', c: '' }
    ].map(function (x) {
      return '<div class="stat ' + x.c + '"><div class="stat__n num">' +
             C.toFaDigits(x.n) + '</div><div class="stat__l">' + x.l + '</div></div>';
    }).join('');
  }

  function dateOrToday() {
    var v = ($('#sessionDate').value || '').trim();
    var p = C.parseJalali(v);
    return p ? C.formatJalali(p) : null;
  }

  function reportText() {
    var d = dateOrToday();
    var out = 'بسم الله الرحمن الرحیم\n\n';
    out += 'باشگاه کیوکوشین شهید هریری\n';
    out += 'گزارش حضور و غیاب\n';
    out += 'تاریخ جلسه: ' + (d || '—') + '\n';
    out += '────────────────────\n';
    list.forEach(function (s, i) {
      var st = picks[s.id];
      out += (i + 1) + '. ' + S.fullName(s) + ' : ' + (st ? LABELS[st] : 'ثبت نشده') + '\n';
    });
    var n = { present: 0, excused: 0, absent: 0 };
    Object.keys(picks).forEach(function (k) { if (n[picks[k]] !== undefined) n[picks[k]]++; });
    out += '────────────────────\n';
    out += 'حاضر: ' + n.present + ' | موجه: ' + n.excused + ' | غیبت: ' + n.absent +
           ' | کل: ' + list.length + '\n';
    var note = ($('#sessionNote').value || '').trim();
    if (note) out += '\nیادداشت جلسه:\n' + note + '\n';
    out += '\nاوس 🥋';
    return out;
  }

  function wire() {
    $('#studentsList').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.seg button') : null;
      if (!b) return;
      var card = b.closest('.att-card');
      setPick(card.dataset.id, b.dataset.status);
    });

    $('#todayBtn').addEventListener('click', function () {
      $('#sessionDate').value = C.todayString();
      C.toast('تاریخ امروز ثبت شد.', 'ok');
    });

    $('#allPresent').addEventListener('click', function () {
      list.forEach(function (s) {
        picks[s.id] = 'present';
        var card = $('.att-card[data-id="' + s.id + '"]');
        if (!card) return;
        card.setAttribute('data-chosen', 'present');
        Array.prototype.forEach.call(card.querySelectorAll('.seg button'), function (b) {
          b.setAttribute('aria-pressed', String(b.dataset.status === 'present'));
        });
      });
      renderStats();
      C.toast('همه حاضر علامت زدند.', 'ok');
    });

    $('#clearAll').addEventListener('click', function () {
      picks = {};
      Array.prototype.forEach.call(document.querySelectorAll('.att-card'), function (card) {
        card.removeAttribute('data-chosen');
        Array.prototype.forEach.call(card.querySelectorAll('.seg button'), function (b) {
          b.setAttribute('aria-pressed', 'false');
        });
      });
      renderStats();
    });

    $('#sessionDate').addEventListener('input', function (e) {
      var v = C.toLatinDigits(e.target.value).replace(/[^0-9/]/g, '');
      // درج خودکار اسلش
      if (/^\d{5}$/.test(v)) v = v.slice(0, 4) + '/' + v.slice(4);
      else if (/^\d{4}\/\d{3}$/.test(v)) v = v.slice(0, 7) + '/' + v.slice(7);
      e.target.value = v;
    });

    $('#copyAttendance').addEventListener('click', function () {
      if (!dateOrToday()) {
        C.toast('تاریخ جلسه معتبر نیست. نمونه: 1405/09/07', 'err');
        $('#sessionDate').focus();
        return;
      }
      if (!Object.keys(picks).length) {
        C.toast('هنوز وضعیت هیچ هنرجویی ثبت نشده.', 'err');
        return;
      }
      C.copyText(reportText()).then(
        function () { C.toast('گزارش در کلیپ‌بورد کپی شد.', 'ok'); },
        function () { C.toast('کپی نشد. از دکمه دانلود استفاده کنید.', 'err'); }
      );
    });

    $('#saveBtn').addEventListener('click', function () {
      var d = dateOrToday();
      if (!d) { C.toast('اول تاریخ جلسه را درست وارد کنید.', 'err'); return; }
      var ok = S.saveAttendance(d, { picks: picks, note: ($('#sessionNote').value || '') });
      C.toast(ok ? 'ذخیره شد (فقط در همین مرورگر).' : 'ذخیره نشد.', ok ? 'ok' : 'err');
      $('#savedInfo').textContent = ok ? 'آخرین ذخیره: ' + C.toFaDigits(d) : '';
    });

    $('#loadBtn').addEventListener('click', function () {
      var d = dateOrToday();
      if (!d) { C.toast('اول تاریخ جلسه را درست وارد کنید.', 'err'); return; }
      var data = S.getAttendance(d);
      if (!data) { C.toast('برای این تاریخ چیزی ذخیره نشده.', 'err'); return; }
      picks = data.picks || {};
      $('#sessionNote').value = data.note || '';
      Array.prototype.forEach.call(document.querySelectorAll('.att-card'), function (card) {
        var st = picks[card.dataset.id];
        if (st) card.setAttribute('data-chosen', st);
        else card.removeAttribute('data-chosen');
        Array.prototype.forEach.call(card.querySelectorAll('.seg button'), function (b) {
          b.setAttribute('aria-pressed', String(b.dataset.status === st));
        });
      });
      renderStats();
      C.toast('اطلاعات ذخیره‌شده بازخوانی شد.', 'ok');
    });

    $('#txtBtn').addEventListener('click', function () {
      var d = dateOrToday() || C.todayString();
      var ok = C.download('حضور-غیاب-' + d.replace(/\//g, '-') + '.txt', reportText());
      C.toast(ok ? 'فایل دانلود شد.' : 'دانلود ممکن نشد.', ok ? 'ok' : 'err');
    });
  }
})(window);
