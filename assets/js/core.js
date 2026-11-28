/* ==========================================================================
   core.js — ابزارهای پایه: تاریخ شمسی، ذخیره‌سازی، توست، هش
   باشگاه کیوکوشین شهید هریری | ساخته شده توسط fardad-rad
   ========================================================================== */
(function (w) {
  'use strict';

  /* ------------------------------------------------------------------ اعداد */
  var FA = '۰۱۲۳۴۵۶۷۸۹';
  var AR = '٠١٢٣٤٥٦٧٨٩';

  /** تبدیل ارقام فارسی/عربی به لاتین */
  function toLatinDigits(s) {
    if (s == null) return '';
    return String(s).replace(/[۰-۹٠-٩]/g, function (ch) {
      var i = FA.indexOf(ch);
      if (i > -1) return String(i);
      return String(AR.indexOf(ch));
    });
  }

  /** تبدیل ارقام لاتین به فارسی (برای نمایش) */
  function toFaDigits(s) {
    if (s == null) return '';
    return String(s).replace(/[0-9]/g, function (d) { return FA[+d]; });
  }

  /* ------------------------------------------------- تبدیل تاریخ شمسی/میلادی */
  function div(a, b) { return ~~(a / b); }
  function mod(a, b) { return a - ~~(a / b) * b; }

  function jalCal(jy) {
    var breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210,
                  1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
    var bl = breaks.length, gy = jy + 621, leapJ = -14, jp = breaks[0];
    var jm, jump = 0, leap, n, i;
    if (jy < jp || jy >= breaks[bl - 1]) return null;
    for (i = 1; i < bl; i++) {
      jm = breaks[i];
      jump = jm - jp;
      if (jy < jm) break;
      leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
      jp = jm;
    }
    n = jy - jp;
    leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
    var leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    var march = 20 + leapJ - leapG;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
    return { leap: leap, gy: gy, march: march };
  }

  /** میلادی -> شماره روز جولیَن */
  function g2d(gy, gm, gd) {
    var d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4)
          + div(153 * mod(gm + 9, 12) + 2, 5)
          + gd - 34840408;
    d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
    return d;
  }

  /** شمسی -> شماره روز جولیَن */
  function j2d(jy, jm, jd) {
    var r = jalCal(jy);
    if (!r) return null;
    return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  }

  /** شماره روز جولیَن -> شمسی */
  function d2j(jdn) {
    var gy = d2g(jdn).gy, jy = gy - 621, r = jalCal(jy), jdn1f, k, jm, jd;
    if (!r) return null;
    jdn1f = g2d(gy, 3, r.march);
    k = jdn - jdn1f;
    if (k >= 0) {
      if (k <= 185) {
        jm = 1 + div(k, 31);
        jd = mod(k, 31) + 1;
        return { jy: jy, jm: jm, jd: jd };
      }
      k -= 186;
    } else {
      jy -= 1;
      k += 179;
      if (jalCal(jy).leap === 1) k += 1;
    }
    jm = 7 + div(k, 30);
    jd = mod(k, 30) + 1;
    return { jy: jy, jm: jm, jd: jd };
  }

  function d2g(jdn) {
    var j = 4 * jdn + 139361631;
    j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    var i = div(mod(j, 1461), 4) * 5 + 308;
    var gd = div(mod(i, 153), 5) + 1;
    var gm = mod(div(i, 153), 12) + 1;
    var gy = div(j, 1461) - 100100 + div(8 - gm, 6);
    return { gy: gy, gm: gm, gd: gd };
  }

  /** رشته تاریخ شمسی را تجزیه می‌کند؛ 1406/5/9 یا ۱۴۰۶-۰۵-۰۹ */
  function parseJalali(str) {
    if (!str) return null;
    var s = toLatinDigits(str).trim().replace(/[-.\\]/g, '/');
    var m = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
    if (!m) return null;
    var jy = +m[1], jm = +m[2], jd = +m[3];
    if (jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
    if (jy < 1300 || jy > 1500) return null;
    var r = jalCal(jy);
    if (!r) return null;
    var maxDay = jm <= 6 ? 31 : (jm <= 11 ? 30 : (r.leap === 0 ? 30 : 29));
    // ماه ۱۲ در سال کبیسه ۳۰ روز است
    if (jm === 12) maxDay = (r.leap === 0) ? 30 : 29;
    if (jd > maxDay) return null;
    return { jy: jy, jm: jm, jd: jd };
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /** قالب‌بندی استاندارد: 1406/05/09 */
  function formatJalali(o) {
    if (!o) return '---';
    return o.jy + '/' + pad2(o.jm) + '/' + pad2(o.jd);
  }

  /** تاریخ شمسی امروز */
  function todayJalali() {
    var n = new Date();
    var jdn = g2d(n.getFullYear(), n.getMonth() + 1, n.getDate());
    return d2j(jdn);
  }

  /** چند روز تا تاریخ مانده؟ منفی = گذشته */
  function daysUntil(jalaliStr) {
    var o = parseJalali(jalaliStr);
    if (!o) return null;
    var target = j2d(o.jy, o.jm, o.jd);
    var n = new Date();
    var now = g2d(n.getFullYear(), n.getMonth() + 1, n.getDate());
    if (target == null) return null;
    return target - now;
  }

  var MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
                'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  var WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

  /** تاریخ خوانا: «شنبه ۷ آذر ۱۴۰۵» */
  function prettyToday() {
    var j = todayJalali();
    if (!j) return '';
    var n = new Date();
    var wd = WEEKDAYS[(n.getDay() + 1) % 7];
    return wd + ' ' + toFaDigits(j.jd) + ' ' + MONTHS[j.jm - 1] + ' ' + toFaDigits(j.jy);
  }

  /** وضعیت بیمه: none | expired | soon | ok  (soon = ۳۰ روز یا کمتر) */
  function insuranceStatus(jalaliStr) {
    if (!jalaliStr || toLatinDigits(jalaliStr).replace(/[^0-9]/g, '') === '') {
      return { key: 'none', days: null, label: 'ثبت نشده' };
    }
    var d = daysUntil(jalaliStr);
    if (d === null) return { key: 'none', days: null, label: 'نامعتبر' };
    if (d < 0) return { key: 'expired', days: d, label: 'منقضی شده' };
    if (d <= 30) return { key: 'soon', days: d, label: 'نزدیک به اتمام' };
    return { key: 'ok', days: d, label: 'معتبر' };
  }

  /* --------------------------------------------------------------- SHA-256 */
  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function utf8Bytes(str) {
    var out = [], i, c;
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(i + 1);
        var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        i++;
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63),
                 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      }
    }
    return out;
  }

  /** هش SHA-256 به صورت رشته هگز */
  function sha256(str) {
    var msg = utf8Bytes(str);
    var len = msg.length * 8;
    msg.push(0x80);
    while (msg.length % 64 !== 56) msg.push(0);
    var hi = Math.floor(len / 4294967296), lo = len >>> 0;
    msg.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    msg.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
             0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var wArr = new Array(64), i, j, t1, t2, a, b, c, d, e, f, g, h, s0, s1, ch, maj;

    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

    for (i = 0; i < msg.length; i += 64) {
      for (j = 0; j < 16; j++) {
        wArr[j] = (msg[i + j * 4] << 24) | (msg[i + j * 4 + 1] << 16)
                | (msg[i + j * 4 + 2] << 8) | msg[i + j * 4 + 3];
      }
      for (j = 16; j < 64; j++) {
        s0 = rotr(wArr[j - 15], 7) ^ rotr(wArr[j - 15], 18) ^ (wArr[j - 15] >>> 3);
        s1 = rotr(wArr[j - 2], 17) ^ rotr(wArr[j - 2], 19) ^ (wArr[j - 2] >>> 10);
        wArr[j] = (wArr[j - 16] + s0 + wArr[j - 7] + s1) | 0;
      }
      a = H[0]; b = H[1]; c = H[2]; d = H[3];
      e = H[4]; f = H[5]; g = H[6]; h = H[7];
      for (j = 0; j < 64; j++) {
        s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        ch = (e & f) ^ (~e & g);
        t1 = (h + s1 + ch + K[j] + wArr[j]) | 0;
        s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        maj = (a & b) ^ (a & c) ^ (b & c);
        t2 = (s0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0;
      H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0;
      H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var hex = '';
    for (i = 0; i < 8; i++) hex += ('00000000' + (H[i] >>> 0).toString(16)).slice(-8);
    return hex;
  }

  /* ------------------------------------------------------- ذخیره‌سازی محلی */
  var LS_OK = (function () {
    try {
      var k = '__t' + Date.now();
      w.localStorage.setItem(k, '1');
      w.localStorage.removeItem(k);
      return true;
    } catch (e) { return false; }
  })();

  var mem = {};

  var Storage = {
    available: LS_OK,
    get: function (key, fallback) {
      try {
        var raw = LS_OK ? w.localStorage.getItem(key) : mem[key];
        if (raw == null) return fallback;
        return JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set: function (key, val) {
      var raw = JSON.stringify(val);
      try {
        if (LS_OK) w.localStorage.setItem(key, raw);
        else mem[key] = raw;
        return true;
      } catch (e) { mem[key] = raw; return false; }
    },
    remove: function (key) {
      try { if (LS_OK) w.localStorage.removeItem(key); } catch (e) {}
      delete mem[key];
    },
    session: {
      get: function (k, f) {
        try {
          var r = w.sessionStorage.getItem(k);
          return r == null ? f : JSON.parse(r);
        } catch (e) { return f; }
      },
      set: function (k, v) {
        try { w.sessionStorage.setItem(k, JSON.stringify(v)); return true; }
        catch (e) { return false; }
      },
      remove: function (k) { try { w.sessionStorage.removeItem(k); } catch (e) {} }
    }
  };

  /* ------------------------------------------------------------------ توست */
  function toast(msg, kind, ms) {
    var host = document.querySelector('.toast-host');
    if (!host) {
      host = document.createElement('div');
      host.className = 'toast-host';
      document.body.appendChild(host);
    }
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' toast--' + kind : '');
    el.setAttribute('role', 'status');
    var ico = kind === 'err' ? '⚠️' : (kind === 'ok' ? '✅' : 'ℹ️');
    el.innerHTML = '<span>' + ico + '</span><span></span>';
    el.lastChild.textContent = msg;
    host.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, ms || 2600);
  }

  /** کپی در کلیپ‌بورد با روش جایگزین برای مرورگرهای قدیمی */
  function copyText(text) {
    return new Promise(function (resolve, reject) {
      if (w.navigator && w.navigator.clipboard && w.isSecureContext) {
        w.navigator.clipboard.writeText(text).then(resolve, function () { fallback(); });
      } else { fallback(); }

      function fallback() {
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.top = '-1000px';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          ta.setSelectionRange(0, text.length);
          var ok = document.execCommand('copy');
          document.body.removeChild(ta);
          ok ? resolve() : reject(new Error('copy failed'));
        } catch (e) { reject(e); }
      }
    });
  }

  /** دانلود یک فایل متنی */
  function download(filename, content, mime) {
    try {
      var blob = new Blob(['﻿' + content], { type: (mime || 'text/plain') + ';charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      return true;
    } catch (e) { return false; }
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  w.GymCore = {
    toLatinDigits: toLatinDigits,
    toFaDigits: toFaDigits,
    parseJalali: parseJalali,
    formatJalali: formatJalali,
    todayJalali: todayJalali,
    todayString: function () { return formatJalali(todayJalali()); },
    prettyToday: prettyToday,
    daysUntil: daysUntil,
    insuranceStatus: insuranceStatus,
    months: MONTHS,
    sha256: sha256,
    Storage: Storage,
    toast: toast,
    copyText: copyText,
    download: download,
    esc: esc
  };
})(window);
