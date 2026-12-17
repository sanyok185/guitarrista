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
    });

    if (bad.length) {
      const text = bad[0] === phone
        ? 'Перевірте номер телефону: потрібно щонайменше 10&nbsp;цифр.'
        : bad[0] === dir ? 'Оберіть, будь ласка, бажаний&nbsp;напрям.' : 'Вкажіть, будь ласка, як до вас&nbsp;звертатися.';
      setMsg(form, text, true);
      bad[0].focus();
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
