/* ==========================================================================
   store.js — لایه داده هنرجویان (داده پایه + تغییرات محلی)
   ========================================================================== */
(function (w) {
  'use strict';

  var C = w.GymCore;
  var KEY = 'gym.students.v2';
  var KEY_ATT = 'gym.attendance.v1';

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function seed() {
    if (w.GYM_SEED && Array.isArray(w.GYM_SEED.students)) return clone(w.GYM_SEED);
    return { version: 2, updatedAt: '', students: [] };
  }

  function sanitize(s, i) {
    return {
      id: String(s.id || ('s' + (i + 1))).slice(0, 24),
      first: String(s.first || '').trim().slice(0, 40),
      last: String(s.last || '').trim().slice(0, 40),
      insurance: (function () {
        var p = C.parseJalali(s.insurance);
        return p ? C.formatJalali(p) : '---';
      })(),
      tuition: !!s.tuition,
      note: String(s.note || '').trim().slice(0, 120)
    };
  }

  var state = null;

  function load() {
    if (state) return state;
    var base = seed();
    var saved = C.Storage.get(KEY, null);
    if (saved && Array.isArray(saved.students) && saved.students.length >= 0) {
      state = {
        version: 2,
        updatedAt: saved.updatedAt || '',
        students: saved.students.map(sanitize),
        local: true
      };
    } else {
      state = {
        version: 2,
        updatedAt: base.updatedAt || '',
        students: base.students.map(sanitize),
        local: false
      };
    }
    return state;
  }

  function persist() {
    var st = load();
    st.updatedAt = C.todayString();
    st.local = true;
    var ok = C.Storage.set(KEY, {
      version: 2,
      updatedAt: st.updatedAt,
      students: st.students
    });
    return ok;
  }

  function nextId() {
    var st = load(), max = 0;
    st.students.forEach(function (s) {
      var m = /^s(\d+)$/.exec(s.id);
      if (m) max = Math.max(max, +m[1]);
    });
    var n = max + 1;
    return 's' + (n < 10 ? '0' + n : n);
  }

  /** مرتب‌سازی بر اساس حروف فارسی */
  function byName(a, b) {
    var x = (a.first + ' ' + a.last), y = (b.first + ' ' + b.last);
    try { return x.localeCompare(y, 'fa'); } catch (e) { return x < y ? -1 : 1; }
  }

  var Store = {
    /** همه هنرجویان (کپی) */
    all: function () { return clone(load().students); },

    /** مرتب‌شده بر اساس نام */
    sorted: function () { return this.all().sort(byName); },

    count: function () { return load().students.length; },

    updatedAt: function () { return load().updatedAt; },

    isLocal: function () { return !!load().local; },

    find: function (id) {
      var f = load().students.filter(function (s) { return s.id === id; })[0];
      return f ? clone(f) : null;
    },

    fullName: function (s) {
      return (s.first + ' ' + s.last).replace(/\s+/g, ' ').trim();
    },

    add: function (first, last, insurance, tuition, note) {
      first = String(first || '').trim();
      last = String(last || '').trim();
      if (!first && !last) return { ok: false, msg: 'نام هنرجو را وارد کنید.' };
      var st = load();
      var dup = st.students.some(function (s) {
        return s.first === first && s.last === last;
      });
      if (dup) return { ok: false, msg: 'این هنرجو از قبل در لیست هست.' };
      if (insurance && String(insurance).trim() && String(insurance).trim() !== '---') {
        if (!C.parseJalali(insurance)) {
          return { ok: false, msg: 'تاریخ بیمه معتبر نیست. نمونه درست: 1406/05/29' };
        }
      }
      var s = sanitize({
        id: nextId(), first: first, last: last,
        insurance: insurance, tuition: tuition, note: note
      }, st.students.length);
      st.students.push(s);
      persist();
      return { ok: true, student: clone(s) };
    },

    update: function (id, patch) {
      var st = load();
      var i = -1, k;
      for (k = 0; k < st.students.length; k++) {
        if (st.students[k].id === id) { i = k; break; }
      }
      if (i < 0) return { ok: false, msg: 'هنرجو پیدا نشد.' };

      if (patch.insurance !== undefined) {
        var v = String(patch.insurance).trim();
        if (v === '' || v === '---') {
          patch.insurance = '---';
        } else if (!C.parseJalali(v)) {
          return { ok: false, msg: 'تاریخ بیمه معتبر نیست. نمونه درست: 1406/05/29' };
        }
      }
      if (patch.first !== undefined && !String(patch.first).trim() &&
          !String(patch.last !== undefined ? patch.last : st.students[i].last).trim()) {
        return { ok: false, msg: 'نام نمی‌تواند خالی باشد.' };
      }

      var merged = {};
      for (k in st.students[i]) merged[k] = st.students[i][k];
      for (k in patch) if (patch[k] !== undefined) merged[k] = patch[k];
      merged.id = id;
      st.students[i] = sanitize(merged, i);
      persist();
      return { ok: true, student: clone(st.students[i]) };
    },

    remove: function (id) {
      var st = load();
      var before = st.students.length;
      st.students = st.students.filter(function (s) { return s.id !== id; });
      if (st.students.length === before) return { ok: false, msg: 'هنرجو پیدا نشد.' };
      persist();
      return { ok: true };
    },

    /** بازگشت به داده‌ی اصلی فایل */
    reset: function () {
      C.Storage.remove(KEY);
      state = null;
      load();
      return { ok: true };
    },

    stats: function () {
      var list = load().students;
      var out = { total: list.length, paid: 0, unpaid: 0, ok: 0, soon: 0, expired: 0, none: 0 };
      list.forEach(function (s) {
        s.tuition ? out.paid++ : out.unpaid++;
        out[C.insuranceStatus(s.insurance).key]++;
      });
      return out;
    },

    /** خروجی به صورت فایل data/students.js آماده جایگزینی در گیت‌هاب */
    toSeedFile: function () {
      var list = load().students;
      var w1 = 0, w2 = 0;
      list.forEach(function (s) {
        w1 = Math.max(w1, s.first.length);
        w2 = Math.max(w2, s.last.length);
      });
      var rows = list.map(function (s) {
        function pad(str, n) {
          var out = str + '",';
          while (out.length < n + 3) out += ' ';
          return out;
        }
        return '    { id: "' + s.id + '", first: "' + pad(s.first, w1) +
               ' last: "' + pad(s.last, w2) +
               ' insurance: "' + s.insurance + '", tuition: ' +
               (s.tuition ? 'true, ' : 'false,') +
               ' note: ' + JSON.stringify(s.note) + ' }';
      }).join(',\n');

      return '/* ==========================================================================\n' +
        '   داده‌های هنرجویان — باشگاه کیوکوشین شهید هریری\n' +
        '   --------------------------------------------------------------------------\n' +
        '   این فایل از «پنل مدیر» ساخته شده است.\n' +
        '   آن را در گیت‌هاب به جای data/students.js بگذارید تا تغییرات برای همه ثبت شود.\n' +
        '   آخرین ویرایش: ' + C.todayString() + '\n' +
        '   ========================================================================== */\n\n' +
        'window.GYM_SEED = {\n' +
        '  version: 2,\n' +
        '  updatedAt: "' + C.todayString() + '",\n' +
        '  students: [\n' + rows + '\n  ]\n};\n';
    },

    toJSON: function () {
      return JSON.stringify({
        version: 2,
        updatedAt: C.todayString(),
        students: load().students
      }, null, 2);
    },

    /** ورود داده از JSON */
    importJSON: function (text) {
      var data;
      try { data = JSON.parse(text); } catch (e) {
        return { ok: false, msg: 'متن وارد شده JSON معتبر نیست.' };
      }
      var arr = Array.isArray(data) ? data : data.students;
      if (!Array.isArray(arr)) return { ok: false, msg: 'ساختار فایل درست نیست (students پیدا نشد).' };
      var st = load();
      st.students = arr.map(sanitize);
      persist();
      return { ok: true, count: st.students.length };
    },

    /* ----------------------------------------------- حضور و غیاب ذخیره‌شده */
    saveAttendance: function (dateStr, map) {
      var all = C.Storage.get(KEY_ATT, {});
      all[dateStr] = { at: C.todayString(), data: map };
      var keys = Object.keys(all);
      if (keys.length > 60) {
        keys.sort();
        delete all[keys[0]];
      }
      return C.Storage.set(KEY_ATT, all);
    },
    getAttendance: function (dateStr) {
      var all = C.Storage.get(KEY_ATT, {});
      return all[dateStr] ? all[dateStr].data : null;
    },
    attendanceDates: function () {
      return Object.keys(C.Storage.get(KEY_ATT, {})).sort().reverse();
    }
  };

  w.GymStore = Store;
})(window);
