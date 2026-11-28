/* ==========================================================================
   admin.js — پنل مدیر: ویرایش بیمه، شهریه، افزودن و حذف هنرجو
   ========================================================================== */
(function (w) {
  'use strict';

  var C = w.GymCore, S = w.GymStore, A = w.GymAuth;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  var BADGE = { ok: 'badge--ok', soon: 'badge--warn', expired: 'badge--bad', none: 'badge--mute' };
  var openRows = {};   // ردیف‌هایی که باز مانده‌اند

  A.guard({ title: 'ورود مدیر', onPass: init });

  function init() {
    $('#todayLine').textContent = C.prettyToday();
    wireTabs();
    wireList();
    wireAdd();
    wireData();
    wireSettings();
    A.wireLogout('#logoutBtn');
    refresh();
  }

  function refresh() {
    renderStats();
    renderList();
    var warn = $('#localWarn');
    if (warn) {
      warn.classList.toggle('alert--ok', S.isLocal());
      if (S.isLocal()) {
        warn.innerHTML = '✏️ تغییرات محلی ذخیره شده (' + C.toFaDigits(S.updatedAt()) + ').' +
          ' برای ثبت دائمی برای همه، به تب <strong>«ذخیره در گیت‌هاب»</strong> بروید.';
      }
    }
  }

  function renderStats() {
    var st = S.stats();
    $('#admStats').innerHTML = [
      { n: st.total, l: 'کل هنرجویان', c: '' },
      { n: st.expired, l: 'بیمه منقضی', c: 'stat--bad' },
      { n: st.soon, l: 'نزدیک اتمام', c: 'stat--warn' },
      { n: st.none, l: 'بیمه ثبت نشده', c: '' },
      { n: st.unpaid, l: 'شهریه بدهکار', c: 'stat--bad' }
    ].map(function (x) {
      return '<div class="stat ' + x.c + '"><div class="stat__n num">' +
             C.toFaDigits(x.n) + '</div><div class="stat__l">' + x.l + '</div></div>';
    }).join('');
  }

  /* ------------------------------------------------------------------ تب‌ها */
  function wireTabs() {
    $$('.tabs [role="tab"]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        $$('.tabs [role="tab"]').forEach(function (t) {
          t.setAttribute('aria-selected', String(t === tab));
          var p = document.getElementById(t.getAttribute('aria-controls'));
          if (p) p.hidden = (t !== tab);
        });
      });
    });
  }

  /* ------------------------------------------------------- لیست و ویرایش */
  function filtered() {
    var q = ($('#admSearch').value || '').trim()
      .replace(/ي/g, 'ی').replace(/ك/g, 'ک');
    var f = $('#admFilter').value;
    var list = S.sorted();
    if (q) {
      list = list.filter(function (s) {
        return (s.first + ' ' + s.last + ' ' + s.note)
          .replace(/ي/g, 'ی').replace(/ك/g, 'ک').indexOf(q) > -1;
      });
    }
    if (f === 'unpaid') list = list.filter(function (s) { return !s.tuition; });
    else if (f) list = list.filter(function (s) { return C.insuranceStatus(s.insurance).key === f; });
    return list;
  }

  function renderList() {
    var list = filtered();
    var host = $('#admList');
    if (!list.length) {
      host.innerHTML = '<div class="empty"><span class="ico">👥</span>هنرجویی پیدا نشد.</div>';
      return;
    }
    host.innerHTML = list.map(function (s, i) {
      var st = C.insuranceStatus(s.insurance);
      // فقط برای موارد نیازمند توجه، تعداد روز را هم نشان بده تا ردیف کوتاه بماند
      var days = '';
      if (st.key === 'expired') days = C.toFaDigits(Math.abs(st.days)) + ' روز گذشته';
      else if (st.key === 'soon') days = C.toFaDigits(st.days) + ' روز مانده';

      return '<div class="adm-row" data-id="' + C.esc(s.id) + '">' +
        '<div class="adm-row__top">' +
          '<span class="att-card__num num">' + C.toFaDigits(i + 1) + '</span>' +
          '<span class="adm-row__name">' + C.esc(S.fullName(s)) + '</span>' +
          '<span class="badge ' + BADGE[st.key] + '">🛡 ' + st.label +
            (days ? ' • ' + days : '') + '</span>' +
          '<span class="badge ' + (s.tuition ? 'badge--ok">💳 پرداخت شده' : 'badge--bad">💳 بدهکار') +
            '</span>' +
          '<button class="btn btn--sm" data-act="edit" type="button" aria-expanded="false">✏️ ویرایش</button>' +
        '</div>' +
        '<div class="adm-row__body" hidden>' +
        '<div class="adm-row__grid">' +
          '<div><label class="label">نام</label>' +
            '<input class="input" data-f="first" value="' + C.esc(s.first) + '"></div>' +
          '<div><label class="label">نام خانوادگی</label>' +
            '<input class="input" data-f="last" value="' + C.esc(s.last) + '"></div>' +
          '<div><label class="label">تاریخ بیمه</label>' +
            '<input class="input num" data-f="insurance" inputmode="numeric" maxlength="10" ' +
              'placeholder="1406/05/29" value="' +
              C.esc(s.insurance === '---' ? '' : s.insurance) + '"></div>' +
          '<div><label class="label">شهریه</label>' +
            '<select class="select" data-f="tuition">' +
              '<option value="1"' + (s.tuition ? ' selected' : '') + '>پرداخت شده ✓</option>' +
              '<option value="0"' + (!s.tuition ? ' selected' : '') + '>پرداخت نشده ✕</option>' +
            '</select></div>' +
          '<div><label class="label">یادداشت</label>' +
            '<input class="input" data-f="note" value="' + C.esc(s.note) + '"></div>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button class="btn btn--sm btn--primary" data-act="save" type="button">💾 ذخیره</button>' +
          '<button class="btn btn--sm" data-act="plus" type="button">+۱ سال بیمه</button>' +
          '<button class="btn btn--sm" data-act="toggle" type="button">↔ تغییر وضعیت شهریه</button>' +
          '<button class="btn btn--sm btn--danger" data-act="del" type="button">🗑 حذف هنرجو</button>' +
        '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    // ردیف‌هایی که قبلاً باز بودند را دوباره باز کن
    Object.keys(openRows).forEach(function (id) {
      var row = host.querySelector('.adm-row[data-id="' + id + '"]');
      if (!row) { delete openRows[id]; return; }
      row.querySelector('.adm-row__body').hidden = false;
      var b = row.querySelector('[data-act="edit"]');
      b.setAttribute('aria-expanded', 'true');
      b.textContent = '✕ بستن';
    });
  }

  function rowPatch(row) {
    var p = {};
    row.querySelectorAll('[data-f]').forEach(function (el) {
      var f = el.dataset.f;
      if (f === 'tuition') p.tuition = el.value === '1';
      else p[f] = el.value;
    });
    return p;
  }

  function wireList() {
    var t;
    $('#admSearch').addEventListener('input', function () {
      clearTimeout(t); t = setTimeout(renderList, 160);
    });
    $('#admFilter').addEventListener('change', renderList);

    $('#admList').addEventListener('input', function (e) {
      var el = e.target;
      if (el.dataset && el.dataset.f === 'insurance') {
        var v = C.toLatinDigits(el.value).replace(/[^0-9/]/g, '');
        if (/^\d{5}$/.test(v)) v = v.slice(0, 4) + '/' + v.slice(4);
        else if (/^\d{4}\/\d{3}$/.test(v)) v = v.slice(0, 7) + '/' + v.slice(7);
        el.value = v;
      }
    });

    $('#admList').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!btn) return;
      var row = btn.closest('.adm-row');
      var id = row.dataset.id;
      var act = btn.dataset.act;

      if (act === 'edit') {
        var body = row.querySelector('.adm-row__body');
        var willOpen = body.hidden;
        body.hidden = !willOpen;
        btn.setAttribute('aria-expanded', String(willOpen));
        btn.textContent = willOpen ? '✕ بستن' : '✏️ ویرایش';
        if (willOpen) openRows[id] = true; else delete openRows[id];
        return;
      }

      if (act === 'save') {
        var r = S.update(id, rowPatch(row));
        if (r.ok) { C.toast('ذخیره شد.', 'ok'); refresh(); }
        else C.toast(r.msg, 'err');
        return;
      }

      if (act === 'toggle') {
        var cur = S.find(id);
        if (!cur) return;
        var r2 = S.update(id, { tuition: !cur.tuition });
        if (r2.ok) {
          C.toast(r2.student.tuition ? 'شهریه: پرداخت شده ✓' : 'شهریه: پرداخت نشده ✕', 'ok');
          refresh();
        } else C.toast(r2.msg, 'err');
        return;
      }

      if (act === 'plus') {
        var cur2 = S.find(id);
        if (!cur2) return;
        var base = C.parseJalali(cur2.insurance) || C.todayJalali();
        var ny = base.jy + 1;
        // ۳۰ اسفند در سال غیرکبیسه وجود ندارد
        var cand = ny + '/' + (base.jm < 10 ? '0' : '') + base.jm + '/' +
                   (base.jd < 10 ? '0' : '') + base.jd;
        if (!C.parseJalali(cand)) {
          cand = ny + '/12/29';
        }
        var r3 = S.update(id, { insurance: cand });
        if (r3.ok) { C.toast('بیمه تا ' + C.toFaDigits(cand) + ' تمدید شد.', 'ok'); refresh(); }
        else C.toast(r3.msg, 'err');
        return;
      }

      if (act === 'del') {
        var s = S.find(id);
        if (!s) return;
        if (!w.confirm('«' + S.fullName(s) + '» از لیست حذف شود؟\nاین کار قابل بازگشت نیست.')) return;
        var r4 = S.remove(id);
        if (r4.ok) { delete openRows[id]; C.toast('حذف شد.', 'ok'); refresh(); }
        else C.toast(r4.msg, 'err');
      }
    });
  }

  /* ------------------------------------------------------------------ افزودن */
  function wireAdd() {
    $('#nIns').addEventListener('input', function (e) {
      var v = C.toLatinDigits(e.target.value).replace(/[^0-9/]/g, '');
      if (/^\d{5}$/.test(v)) v = v.slice(0, 4) + '/' + v.slice(4);
      else if (/^\d{4}\/\d{3}$/.test(v)) v = v.slice(0, 7) + '/' + v.slice(7);
      e.target.value = v;
    });

    $('#addForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var r = S.add(
        $('#nFirst').value,
        $('#nLast').value,
        $('#nIns').value,
        $('#nFee').value === '1',
        $('#nNote').value
      );
      if (!r.ok) { C.toast(r.msg, 'err'); return; }
      C.toast('«' + S.fullName(r.student) + '» اضافه شد.', 'ok');
      $('#addForm').reset();
      $('#nFee').value = '0';
      $('#nFirst').focus();
      refresh();
    });
  }

  /* -------------------------------------------------------------------- داده */
  function wireData() {
    $('#dlSeed').addEventListener('click', function () {
      var ok = C.download('students.js', S.toSeedFile(), 'application/javascript');
      C.toast(ok ? 'فایل students.js دانلود شد.' : 'دانلود ممکن نشد؛ از دکمه کپی استفاده کنید.',
              ok ? 'ok' : 'err');
    });

    $('#copySeed').addEventListener('click', function () {
      C.copyText(S.toSeedFile()).then(
        function () { C.toast('متن فایل کپی شد.', 'ok'); },
        function () { C.toast('کپی نشد.', 'err'); }
      );
    });

    $('#dlJson').addEventListener('click', function () {
      var ok = C.download('backup-' + C.todayString().replace(/\//g, '-') + '.json',
                          S.toJSON(), 'application/json');
      C.toast(ok ? 'پشتیبان دانلود شد.' : 'دانلود ممکن نشد.', ok ? 'ok' : 'err');
    });

    $('#impBtn').addEventListener('click', function () {
      var txt = ($('#impText').value || '').trim();
      if (!txt) { C.toast('اول متن پشتیبان را بچسبانید.', 'err'); return; }
      if (!w.confirm('لیست فعلی با این پشتیبان جایگزین شود؟')) return;
      var r = S.importJSON(txt);
      if (r.ok) {
        C.toast(C.toFaDigits(r.count) + ' هنرجو بازگردانی شد.', 'ok');
        $('#impText').value = '';
        refresh();
      } else C.toast(r.msg, 'err');
    });

    $('#resetBtn').addEventListener('click', function () {
      if (!w.confirm('همه تغییرات محلی پاک شود و به اطلاعات فایل برگردیم؟')) return;
      S.reset();
      C.toast('به داده اصلی فایل برگشت.', 'ok');
      refresh();
    });
  }

  /* --------------------------------------------------------------- تنظیمات */
  function wireSettings() {
    function state() {
      $('#pwState').textContent = A.isCustomPassword()
        ? 'در این مرورگر رمز سفارشی فعال است.'
        : 'در حال استفاده از رمز پیش‌فرض پروژه.';
    }
    state();

    $('#pwForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('#pwMsg');
      var r = A.changePassword($('#pwOld').value, $('#pwNew').value, $('#pwNew2').value);
      msg.classList.remove('hidden', 'alert--err', 'alert--ok');
      if (r.ok) {
        msg.classList.add('alert--ok');
        msg.textContent = 'رمز عوض شد. هش جدید پایین صفحه آمده است.';
        $('#hashOut').value = r.hash;
        $('#pwForm').reset();
        state();
      } else {
        msg.classList.add('alert--err');
        msg.textContent = r.msg;
      }
    });

    $('#pwReset').addEventListener('click', function () {
      if (!w.confirm('رمز به حالت پیش‌فرض پروژه برگردد؟')) return;
      A.resetPassword();
      C.toast('رمز به پیش‌فرض برگشت.', 'ok');
      state();
    });

    $('#copyHash').addEventListener('click', function () {
      var v = $('#hashOut').value;
      if (!v || v === '—') { C.toast('اول رمز جدید را ثبت کنید.', 'err'); return; }
      C.copyText(v).then(
        function () { C.toast('هش کپی شد.', 'ok'); },
        function () { C.toast('کپی نشد.', 'err'); }
      );
    });
  }
})(window);
