/* ==========================================================================
   layout.js — هدر، منوی کناری و فوتر مشترک همه صفحات
   ========================================================================== */
(function (w) {
  'use strict';

  var DEV_NAME = 'fardad-rad';
  var DEV_LINK = 'https://fardad990b.github.io/';

  var NAV = [
    { href: 'index.html',                ico: '🏠', text: 'صفحه اصلی' },
    { href: 'page_beme.html',            ico: '🛡️', text: 'بیمه و شهریه هنرجویان' },
    { href: 'video_kata.html',           ico: '🎥', text: 'ویدیو کاتاها' },
    { href: 'pape_kyokoshin_chest.html', ico: '🥋', text: 'کیوکوشین چیست؟' },
    { href: 'tel:09016027369',           ico: '📞', text: 'تماس با کمک مربی', ext: true },
    { sep: 'بخش مدیریت' },
    { href: 'panel_teacher.html',        ico: '👨‍🏫', text: 'پنل استاد' },
    { href: 'admin.html',                ico: '⚙️', text: 'پنل مدیر' }
  ];

  var SOCIALS = [
    { href: 'https://splus.ir/Fardad_990B',  text: 'سروش' },
    { href: 'https://eitaa.com/Admin_Fardad', text: 'ایتا' },
    { href: 'https://rubika.ir/Fardad990B',  text: 'روبیکا' },
    { href: 'https://ble.ir/Fardad_990B',    text: 'بله' }
  ];

  function currentPage() {
    var p = w.location.pathname.split('/').pop();
    return (!p || p === '') ? 'index.html' : p;
  }

  function buildHeader() {
    var h = document.createElement('header');
    h.className = 'site-header';
    h.innerHTML =
      '<button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" ' +
        'aria-controls="siteNav" aria-label="باز کردن منو">' +
        '<span></span><span></span><span></span>' +
      '</button>' +
      '<div class="brand">' +
        '<img src="icon.png" alt="" width="34" height="34">' +
        '<h1 class="brand-title">باشگاه کیوکوشین شهید هریری</h1>' +
      '</div>';
    return h;
  }

  function buildNav() {
    var here = currentPage();
    var items = NAV.map(function (it) {
      if (it.sep) {
        return '<li class="side-nav__sep">— ' + it.sep + ' —</li>';
      }
      var cur = (it.href === here) ? ' aria-current="page"' : '';
      var rel = it.ext ? '' : '';
      return '<li><a href="' + it.href + '"' + cur + rel + '>' +
             '<span class="ico" aria-hidden="true">' + it.ico + '</span>' +
             '<span>' + it.text + '</span></a></li>';
    }).join('');

    var overlay = document.createElement('div');
    overlay.className = 'nav-overlay';
    overlay.id = 'navOverlay';

    var nav = document.createElement('nav');
    nav.className = 'side-nav';
    nav.id = 'siteNav';
    nav.setAttribute('aria-label', 'منوی اصلی');
    nav.innerHTML =
      '<div class="side-nav__head">' +
        '<img src="icon.png" alt="" width="46" height="46">' +
        '<div><h2>منوی سایت</h2><p>شیهان رستمی</p></div>' +
        '<button class="side-nav__close" id="navClose" type="button" aria-label="بستن منو">✕</button>' +
      '</div>' +
      '<ul>' + items + '</ul>';

    return [overlay, nav];
  }

  function buildFooter() {
    var f = document.createElement('footer');
    f.className = 'site-footer';
    f.innerHTML =
      '<p class="site-footer__by">ساخته شده توسط ' +
        '<a href="' + DEV_LINK + '" target="_blank" rel="noopener noreferrer">' + DEV_NAME + '</a>' +
      '</p>' +
      '<p class="site-footer__lbl">ارتباط با سازنده</p>' +
      '<div class="socials">' +
        SOCIALS.map(function (s) {
          return '<a href="' + s.href + '" target="_blank" rel="noopener noreferrer">' + s.text + '</a>';
        }).join('') +
      '</div>' +
      '<p class="site-footer__copy">باشگاه کیوکوشین شهید هریری — تمام حقوق محفوظ است.</p>';
    return f;
  }

  function wireMenu() {
    var btn = document.getElementById('menuBtn');
    var nav = document.getElementById('siteNav');
    var ov = document.getElementById('navOverlay');
    var close = document.getElementById('navClose');
    if (!btn || !nav || !ov) return;

    var lastFocus = null;

    function open() {
      lastFocus = document.activeElement;
      nav.classList.add('open');
      ov.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      var first = nav.querySelector('a');
      if (first) setTimeout(function () { first.focus(); }, 220);
    }

    function shut() {
      nav.classList.remove('open');
      ov.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function isOpen() { return nav.classList.contains('open'); }

    btn.addEventListener('click', function () { isOpen() ? shut() : open(); });
    ov.addEventListener('click', shut);
    if (close) close.addEventListener('click', shut);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) shut();
      // قفل فوکوس داخل منو
      if (e.key === 'Tab' && isOpen()) {
        var f = nav.querySelectorAll('a, button');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    });

    nav.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a') : null;
      if (a) shut();
    });

    w.addEventListener('resize', function () { if (w.innerWidth > 1100 && isOpen()) shut(); });
  }

  function mount() {
    var body = document.body;
    var page = document.querySelector('.page');

    body.insertBefore(buildHeader(), body.firstChild);
    var parts = buildNav();
    body.appendChild(parts[0]);
    body.appendChild(parts[1]);
    if (page && page.nextSibling) body.insertBefore(buildFooter(), null);
    else body.appendChild(buildFooter());

    wireMenu();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }

  w.GymLayout = { developer: DEV_NAME, link: DEV_LINK };
})(window);
