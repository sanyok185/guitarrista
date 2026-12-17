/* Guitarrista music school — поведінка сторінки */

/*
 * Адреса, куди форма надсилає заявку (POST, JSON).
 * Тут має бути URL серверного посередника, який пересилає заявку в Telegram,
 * наприклад Cloudflare Worker з server/telegram-worker.js.
 * Токен бота НЕ можна класти сюди: цей файл бачить кожен відвідувач.
 */
const FORM_ENDPOINT = '';

const INSTAGRAM_URL = 'https://www.instagram.com/guitarrista_school/';

(() => {
  const body = document.body;
  let lastFocus = null;

  const focusables = (root) =>
    [...root.querySelectorAll('a[href], button:not([disabled]), input:not([type="hidden"]):not(.hp), select, textarea, [tabindex]:not([tabindex="-1"])')]
      .filter((el) => el.offsetParent !== null || el === document.activeElement);

  const trapTab = (root, e) => {
    if (e.key !== 'Tab') return;
    const list = focusables(root);
    if (!list.length) return;
    const first = list[0];
    const last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  /* Показ і приховування оверлеїв з плавною анімацією */
  const show = (el) => {
    el.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-open')));
    body.classList.add('is-locked');
  };
  const hide = (el, done) => {
    el.classList.remove('is-open');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => {
      el.hidden = true;
      if (!document.querySelector('.modal.is-open, .mmenu.is-open')) body.classList.remove('is-locked');
      if (done) done();
    }, reduce ? 0 : 450);
  };


  /* ---------- Випадаючий список у стилі сайту ----------
     Справжній <select> лишається в формі (значення, скидання),
     а користувач бачить кнопку й список, які ми малюємо самі. */
  let csCount = 0;
  const closeAllCs = (except) => document.querySelectorAll('.cs.is-open').forEach((c) => { if (c !== except) c._close(); });

  document.querySelectorAll('.sel').forEach((wrap) => {
    const select = wrap.querySelector('select');
    const id = `cs-${++csCount}`;
    const opts = [...select.options].filter((o) => !o.disabled);
    const placeholder = select.querySelector('option[disabled]')?.text || '';

    wrap.classList.add('cs');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fld cs__btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', id);
    const labelText = wrap.closest('label')?.querySelector('.sr-only')?.textContent || placeholder;
    btn.innerHTML = '<span class="cs__value"></span>';

    const list = document.createElement('ul');
    list.className = 'cs__list';
    list.id = id;
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', labelText);
    list.tabIndex = -1;
    opts.forEach((o, i) => {
      const li = document.createElement('li');
      li.className = 'cs__opt';
      li.id = `${id}-${i}`;
      li.setAttribute('role', 'option');
      li.dataset.value = o.value;
      li.innerHTML = `<span>${o.text}</span><svg class="cs__check" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      list.appendChild(li);
    });

    select.before(btn);
    wrap.appendChild(list);
    // Клік по <label> не повинен фокусувати прихований select
    // і не повинен пересилати клік зі списку на кнопку
    wrap.closest('label')?.addEventListener('click', (e) => { if (!btn.contains(e.target)) e.preventDefault(); });
    list.addEventListener('mousedown', (e) => e.preventDefault());

    const items = [...list.children];
    let active = -1;

    const sync = () => {
      const val = select.value;
      const cur = opts.find((o) => o.value === val && val !== '');
      btn.querySelector('.cs__value').textContent = cur ? cur.text : placeholder;
      btn.classList.toggle('is-empty', !cur);
      btn.setAttribute('aria-label', `${labelText}: ${cur ? cur.text : 'не вибрано'}`);
      items.forEach((li) => li.setAttribute('aria-selected', String(li.dataset.value === val)));
    };

    const setActive = (i) => {
      active = Math.max(0, Math.min(items.length - 1, i));
      items.forEach((li, k) => li.classList.toggle('is-active', k === active));
      list.setAttribute('aria-activedescendant', items[active].id);
      // Прокручуємо лише сам список, не сторінку
      const li = items[active];
      if (li.offsetTop < list.scrollTop) list.scrollTop = li.offsetTop - 6;
      else if (li.offsetTop + li.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = li.offsetTop + li.offsetHeight - list.clientHeight + 6;
    };

    const open = () => {
      closeAllCs(wrap);
      // Відкриваємо вгору, якщо внизу екрана не вистачає місця
      const r = btn.getBoundingClientRect();
      wrap.classList.toggle('cs--up', window.innerHeight - r.bottom < 330 && r.top > window.innerHeight - r.bottom);
      wrap.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      const sel = items.findIndex((li) => li.dataset.value === select.value);
      setActive(sel >= 0 ? sel : 0);
      list.focus({ preventScroll: true });
    };
    const close = (focusBtn = true) => {
      if (!wrap.classList.contains('is-open')) return;
      wrap.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      if (focusBtn) btn.focus({ preventScroll: true });
    };
    const choose = (i) => {
      select.value = items[i].dataset.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      close();
    };
    wrap._close = () => close(false);

    btn.addEventListener('click', () => (wrap.classList.contains('is-open') ? close() : open()));
    btn.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); }
    });
    list.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
      else if (e.key === 'End') { e.preventDefault(); setActive(items.length - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Tab') { close(false); }
      else if (e.key.length === 1) {
        const k = items.findIndex((li) => li.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()));
        if (k >= 0) setActive(k);
      }
    });
    list.addEventListener('mousemove', (e) => {
      const li = e.target.closest('.cs__opt');
      if (li) setActive(items.indexOf(li));
    });
    list.addEventListener('click', (e) => {
      const li = e.target.closest('.cs__opt');
      if (li) choose(items.indexOf(li));
    });

    select.addEventListener('change', () => {
      sync();
      btn.classList.remove('is-invalid');
      btn.removeAttribute('aria-invalid');
    });
    select.form?.addEventListener('reset', () => setTimeout(sync));
    select._cs = { sync, btn };
    sync();
  });

  document.addEventListener('click', (e) => { if (!e.target.closest('.cs')) closeAllCs(); });

  /* ---------- Мобільне меню ---------- */
  const menu = document.getElementById('mobile-menu');
  const burger = document.querySelector('.header .burger');

  const openMenu = () => {
    lastFocus = document.activeElement;
    burger.setAttribute('aria-expanded', 'true');
    show(menu);
    setTimeout(() => menu.querySelector('.burger--close').focus(), 50);
  };
  const closeMenu = (restoreFocus = true) => {
    if (menu.hidden) return;
    burger.setAttribute('aria-expanded', 'false');
    hide(menu);
    if (restoreFocus && lastFocus) lastFocus.focus({ preventScroll: true });
  };

  burger.addEventListener('click', openMenu);
  menu.addEventListener('keydown', (e) => trapTab(menu, e));
  menu.querySelectorAll('[data-menu-close]').forEach((el) => {
    el.addEventListener('click', () => {
      // Посилання-якорі: даємо меню закритися, прокрутка спрацює сама.
      closeMenu(!el.matches('a'));
    });
  });

  /* ---------- Попап запису ---------- */
  const modal = document.getElementById('cta');
  const modalSelect = modal.querySelector('select[name="direction"]');

  const openModal = (direction) => {
    if (!modal.hidden) return;
    lastFocus = document.activeElement;
    resetForm(modal.querySelector('form'));
    if (direction) {
      const opt = [...modalSelect.options].find((o) => o.value === direction || o.text === direction);
      if (opt) modalSelect.value = opt.value;
    } else {
      modalSelect.selectedIndex = 0;
    }
    if (modalSelect._cs) modalSelect._cs.sync();
    show(modal);
    setTimeout(() => {
      const first = modal.querySelector('input[name="name"]');
      if (first) first.focus({ preventScroll: true });
    }, 60);
  };
  const closeModal = () => {
    if (modal.hidden) return;
    hide(modal);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  };

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-cta]');
    if (!trigger) return;
    e.preventDefault();
    const direction = trigger.dataset.direction || '';
    if (!menu.hidden) {
      closeMenu(false);
      setTimeout(() => openModal(direction), 200);
    } else {
      openModal(direction);
    }
  });

  modal.querySelectorAll('[data-modal-close]').forEach((el) => el.addEventListener('click', closeModal));
  modal.addEventListener('keydown', (e) => trapTab(modal, e));

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!modal.hidden) closeModal();
    else if (!menu.hidden) closeMenu();
  });

  // Пряме посилання на #cta відкриває попап
  if (location.hash === '#cta') {
    history.replaceState(null, '', location.pathname + location.search);
    openModal('');
  }

  /* ---------- Часті питання: відкрите лише одне ---------- */
  // Атрибут name на <details> робить це в нових браузерах, тут запасний варіант для старих.
  const faqs = document.querySelectorAll('.faq');
  faqs.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) faqs.forEach((o) => { if (o !== d) o.open = false; });
  }));

  /* ---------- Форми ---------- */
  function setMsg(form, text, isError) {
    const msg = form.querySelector('.form-msg');
    msg.classList.toggle('is-error', !!isError);
    msg.innerHTML = text;
  }

  function resetForm(form) {
    if (!form) return;
    const done = form.parentElement.querySelector('.lead-done');
    if (done) { done.remove(); form.hidden = false; }
    form.querySelectorAll('.is-invalid').forEach((f) => { f.classList.remove('is-invalid'); f.removeAttribute('aria-invalid'); });
    setMsg(form, '');
  }

  const digits = (s) => s.replace(/\D/g, '');

  function validate(form) {
    const name = form.elements.name;
    const phone = form.elements.phone;
    const dir = form.elements.direction;
    const bad = [];
    if (name.value.trim().length < 2) bad.push(name);
    const d = digits(phone.value);
    if (d.length < 10 || d.length > 13) bad.push(phone);
    if (!dir.value) bad.push(dir);

    [name, phone, dir].forEach((f) => {
      const isBad = bad.includes(f);
      f.classList.toggle('is-invalid', isBad);
      if (isBad) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid');
      if (f._cs) {
        f._cs.btn.classList.toggle('is-invalid', isBad);
        if (isBad) f._cs.btn.setAttribute('aria-invalid', 'true'); else f._cs.btn.removeAttribute('aria-invalid');
      }
    });

    if (bad.length) {
      const text = bad[0] === phone
        ? 'Перевірте номер телефону: потрібно щонайменше 10&nbsp;цифр.'
        : bad[0] === dir ? 'Оберіть, будь ласка, бажаний&nbsp;напрям.' : 'Вкажіть, будь ласка, як до вас&nbsp;звертатися.';
      setMsg(form, text, true);
      (bad[0]._cs ? bad[0]._cs.btn : bad[0]).focus();
      return false;
    }
    return true;
  }

  function showDone(form) {
    const done = document.createElement('div');
    done.className = 'lead-done';
    done.setAttribute('role', 'status');
    done.innerHTML =
      '<span class="lead-done__title">Дякуємо, заявку&nbsp;прийнято!</span>' +
      '<p>Адміністратор зателефонує вам найближчим часом, щоб підібрати зручний&nbsp;час.</p>';
    form.hidden = true;
    form.after(done);
    done.tabIndex = -1;
    done.focus();
  }

  document.querySelectorAll('.lead-form').forEach((form) => {
    form.querySelectorAll('.fld').forEach((f) => {
      f.addEventListener('input', () => {
        if (f.classList.contains('is-invalid')) { f.classList.remove('is-invalid'); f.removeAttribute('aria-invalid'); }
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      setMsg(form, '');
      if (!validate(form)) return;

      // Пастка для ботів: справжні люди це поле не бачать і не заповнюють
      if (form.elements.website.value) { showDone(form); return; }

      const btn = form.querySelector('[type="submit"]');
      const payload = {
        name: form.elements.name.value.trim(),
        phone: form.elements.phone.value.trim(),
        direction: form.elements.direction.value,
        source: form.closest('.modal') ? 'Попап' : 'Форма в контактах',
        page: location.href,
      };

      const fail = () => setMsg(form,
        `Не вдалося надіслати заявку. Спробуйте ще раз або напишіть нам в&nbsp;<a href="${INSTAGRAM_URL}" target="_blank" rel="noopener">Instagram</a>.`, true);

      if (!FORM_ENDPOINT) {
        console.warn('FORM_ENDPOINT не налаштовано: див. js/main.js і server/README.md');
        fail();
        return;
      }

      btn.disabled = true;
      try {
        const res = await fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        form.reset();
        showDone(form);
      } catch (err) {
        console.error(err);
        fail();
      } finally {
        btn.disabled = false;
      }
    });
  });
})();

/* Поява блоків при скролі.
   Варіанти (data-rv): mask — заголовок виїжджає з-під лінії; wipe — фото відкривається знизу;
   row — рядок напрямку заходить зліва; up — підйом. Усе один раз, без пружинок. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var STEP = 90, MAX = 5;
  var variants = [
    ['mask', '.why-section__title, .section-head .h2, .faq-section__title, .contacts__title, .free__title'],
    ['wipe', '.why--stage, .map'],
    ['row', '.dir__row'],
    ['up', '.why--award, .why--cafe, .why-li--free, .section-head__text, .reviews__meta, .rev, .faq-section__aside, .faq, .free__text, .free__cta, .form-card, .soc-pills']
  ];
  var hero = [['up', '.header'], ['mask', '.hero__title'], ['up', '.hero__text'], ['up', '.hero__cta']];

  document.documentElement.classList.add('rv-on');

  hero.forEach(function (h, i) {
    var el = document.querySelector(h[1]);
    if (!el) return;
    el.classList.add('rv');
    el.dataset.rv = h[0];
    el.style.setProperty('--rv-d', (i === 0 ? 0 : 120 + i * 140) + 'ms');
    requestAnimationFrame(function () { el.classList.add('rv-in'); });
  });

  var els = [];
  variants.forEach(function (v) {
    document.querySelectorAll(v[1]).forEach(function (el) {
      if (el.classList.contains('rv')) return;
      el.classList.add('rv');
      el.dataset.rv = v[0];
      els.push(el);
    });
  });
  // порядок спостереження = порядок у документі, щоб черговість була природною
  els.sort(function (a, b) { return a.compareDocumentPosition(b) & 2 ? 1 : -1; });

  var io = new IntersectionObserver(function (entries) {
    var n = 0, batch = [];
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      // стрічка відгуків на мобільному: картки за краєм екрана з’являються разом з видимими
      if (e.target.matches('.rev')) {
        e.target.parentNode.querySelectorAll('.rev.rv:not(.rv-in)').forEach(function (r) { if (batch.indexOf(r) < 0) batch.push(r); });
      } else if (batch.indexOf(e.target) < 0) batch.push(e.target);
    });
    batch.forEach(function (el) {
      el.style.setProperty('--rv-d', (Math.min(n++, MAX) * STEP) + 'ms');
      el.classList.add('rv-in');
      io.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  els.forEach(function (el) { io.observe(el); });
})();

/* Кнопка «Нагору» */
(function () {
  var btn = document.querySelector('.to-top');
  if (!btn) return;
  btn.hidden = false;
  var shown = false;
  function update() {
    var on = window.scrollY > window.innerHeight * 0.9;
    if (on !== shown) { shown = on; btn.classList.toggle('is-shown', on); btn.tabIndex = on ? 0 : -1; }
  }
  btn.tabIndex = -1;
  window.addEventListener('scroll', update, { passive: true });
  update();
  btn.addEventListener('click', function () {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    var logo = document.querySelector('.header__logo');
    if (logo) logo.focus({ preventScroll: true });
  });
})();
