/* ==========================================================================
   auth.js — ورود و محافظت از صفحات مدیریتی
   --------------------------------------------------------------------------
   توجه: این سایت ایستا (GitHub Pages) است و سروری ندارد؛ پس این قفل فقط
   جلوی دسترسی معمولی را می‌گیرد و امنیت کامل نیست. رمز به صورت هش SHA-256
   نگه داشته می‌شود تا در سورس خوانده نشود، ولی کسی که کد را بررسی کند
   می‌تواند دورش بزند. اطلاعات حساس در سایت قرار ندهید.
   ========================================================================== */
(function (w) {
  'use strict';

  var C = w.GymCore;

  /* هش رمز پیش‌فرض (همان رمز قبلی پروژه) */
  var DEFAULT_HASH = 'b932131587f6832953fdf157522bbb07b6fcddb00ad6dcafd4f881c5a872b643';

  var KEY_HASH = 'gym.auth.hash';
  var KEY_SESSION = 'gym.auth.session';
  var KEY_TRIES = 'gym.auth.tries';
  var TTL = 3 * 60 * 60 * 1000;   // ۳ ساعت
  var MAX_TRIES = 6;
  var LOCK_MS = 60 * 1000;

  function currentHash() {
    return C.Storage.get(KEY_HASH, null) || DEFAULT_HASH;
  }

  function normalize(pw) {
    // یکسان‌سازی «ی» و «ک» عربی و حذف فاصله‌های اضافه
    return String(pw == null ? '' : pw)
      .replace(/ي/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/‌/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isLoggedIn() {
    var s = C.Storage.session.get(KEY_SESSION, null);
    if (!s || !s.t) return false;
    if (Date.now() - s.t > TTL) {
      C.Storage.session.remove(KEY_SESSION);
      return false;
    }
    return true;
  }

  function markIn() {
    C.Storage.session.set(KEY_SESSION, { t: Date.now() });
    C.Storage.remove(KEY_TRIES);
  }

  function logout() {
    C.Storage.session.remove(KEY_SESSION);
  }

  function lockState() {
    var t = C.Storage.get(KEY_TRIES, null);
    if (!t) return { locked: false, left: 0, count: 0 };
    if (t.count >= MAX_TRIES) {
      var passed = Date.now() - t.at;
      if (passed < LOCK_MS) {
        return { locked: true, left: Math.ceil((LOCK_MS - passed) / 1000), count: t.count };
      }
      C.Storage.remove(KEY_TRIES);
      return { locked: false, left: 0, count: 0 };
    }
    return { locked: false, left: 0, count: t.count };
  }

  function bumpTries() {
    var t = C.Storage.get(KEY_TRIES, { count: 0 });
    t.count = (t.count || 0) + 1;
    t.at = Date.now();
    C.Storage.set(KEY_TRIES, t);
    return t.count;
  }

  function login(pw) {
    var lock = lockState();
    if (lock.locked) {
      return { ok: false, msg: 'تلاش زیاد بود. ' + C.toFaDigits(lock.left) + ' ثانیه صبر کنید.' };
    }
    if (!normalize(pw)) return { ok: false, msg: 'رمز عبور را وارد کنید.' };
    if (C.sha256(normalize(pw)) === currentHash()) {
      markIn();
      return { ok: true };
    }
    var n = bumpTries();
    var remain = MAX_TRIES - n;
    return {
      ok: false,
      msg: remain > 0
        ? 'رمز اشتباه است. ' + C.toFaDigits(remain) + ' تلاش باقی مانده.'
        : 'رمز اشتباه است. یک دقیقه قفل شد.'
    };
  }

  function changePassword(oldPw, newPw, confirmPw) {
    if (C.sha256(normalize(oldPw)) !== currentHash()) {
      return { ok: false, msg: 'رمز فعلی درست نیست.' };
    }
    var np = normalize(newPw);
    if (np.length < 4) return { ok: false, msg: 'رمز جدید باید حداقل ۴ کاراکتر باشد.' };
    if (np !== normalize(confirmPw)) return { ok: false, msg: 'تکرار رمز جدید یکسان نیست.' };
    C.Storage.set(KEY_HASH, C.sha256(np));
    return { ok: true, hash: C.sha256(np) };
  }

  function resetPassword() {
    C.Storage.remove(KEY_HASH);
    return { ok: true };
  }

  function isCustomPassword() {
    return !!C.Storage.get(KEY_HASH, null);
  }

  /* -------------------------------------------------------------- دروازه ورود */
  /**
   * محافظت از صفحه.
   * opts: { gate: '#gate', content: '#protected', title: '...', onPass: fn }
   */
  function guard(opts) {
    opts = opts || {};
    var gate = document.querySelector(opts.gate || '#gate');
    var content = document.querySelector(opts.content || '#protected');
    if (!gate || !content) return;

    function pass() {
      gate.hidden = true;
      content.hidden = false;
      content.classList.add('reveal');
      if (typeof opts.onPass === 'function') opts.onPass();
    }

    if (isLoggedIn()) { pass(); return; }

    gate.hidden = false;
    content.hidden = true;
    gate.innerHTML =
      '<div class="card card--pad-lg">' +
        '<h2 class="section-title" style="margin-bottom:6px">🔐 ' +
          C.esc(opts.title || 'ورود به بخش مدیریت') + '</h2>' +
        '<p class="section-sub">برای دیدن این صفحه رمز عبور را وارد کنید</p>' +
        '<form id="authForm" autocomplete="off" novalidate>' +
          '<div class="field">' +
            '<label class="label" for="authPw">رمز عبور</label>' +
            '<div class="input-group">' +
              '<input class="input" id="authPw" name="password" type="password" ' +
                'placeholder="رمز عبور" autocomplete="current-password">' +
              '<button class="input-group__btn" id="authEye" type="button" ' +
                'aria-label="نمایش رمز" title="نمایش رمز">👁️</button>' +
            '</div>' +
          '</div>' +
          '<button class="btn btn--primary btn--block btn--lg" type="submit">ورود</button>' +
          '<p class="alert alert--err hidden" id="authErr" role="alert"></p>' +
        '</form>' +
      '</div>';

    var form = document.getElementById('authForm');
    var input = document.getElementById('authPw');
    var err = document.getElementById('authErr');
    var eye = document.getElementById('authEye');

    eye.addEventListener('click', function () {
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      eye.textContent = show ? '🙈' : '👁️';
      eye.setAttribute('aria-label', show ? 'پنهان کردن رمز' : 'نمایش رمز');
      input.focus();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var r = login(input.value);
      if (r.ok) {
        err.classList.add('hidden');
        C.toast('خوش آمدید 🥋', 'ok');
        pass();
      } else {
        err.textContent = r.msg;
        err.classList.remove('hidden');
        input.select();
      }
    });

    input.addEventListener('input', function () { err.classList.add('hidden'); });
    setTimeout(function () { input.focus(); }, 150);
  }

  /** دکمه خروج */
  function wireLogout(sel) {
    var b = document.querySelector(sel || '#logoutBtn');
    if (!b) return;
    b.addEventListener('click', function () {
      logout();
      C.toast('از حساب خارج شدید.', 'ok');
      setTimeout(function () { w.location.href = 'index.html'; }, 600);
    });
  }

  w.GymAuth = {
    isLoggedIn: isLoggedIn,
    login: login,
    logout: logout,
    guard: guard,
    wireLogout: wireLogout,
    changePassword: changePassword,
    resetPassword: resetPassword,
    isCustomPassword: isCustomPassword,
    hashOf: function (pw) { return C.sha256(normalize(pw)); }
  };
})(window);
