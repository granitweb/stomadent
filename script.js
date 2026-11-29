// Стомадент — концепт редизайна. Форма записи пока никуда не отправляет (демо).

// Иконки не загрузились — сайт работает без них
const drawIcons = () => { if (window.lucide) window.lucide.createIcons(); };
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Тень под шапкой, как только страница прокручена
function initHeader() {
  const header = document.getElementById('header');
  if (!header) return;
  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

// Мобильное меню
function initMenu() {
  const btn = document.querySelector('[data-menu-toggle]');
  const menu = document.getElementById('mobileMenu');
  if (!btn || !menu) return;
  const setOpen = (open) => {
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    btn.innerHTML = `<i data-lucide="${open ? 'x' : 'menu'}"></i>`;
    drawIcons();
  };
  btn.addEventListener('click', () => setOpen(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setOpen(false); });
  window.matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });
}

// Нижняя панель на телефоне прячется, пока видны кнопки первого экрана или форма записи
function initMobileBar() {
  const bar = document.getElementById('mobileBar');
  const targets = [document.querySelector('.hero__cta'), document.getElementById('booking')].filter(Boolean);
  if (!bar || !targets.length || !('IntersectionObserver' in window)) return;
  const visible = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    bar.classList.toggle('is-hidden', visible.size > 0);
  });
  targets.forEach((t) => observer.observe(t));
}

// Лента врачей: стрелки листают на ширину карточки, на краях выключаются
function initDoctors() {
  const track = document.getElementById('doctorsTrack');
  const buttons = document.querySelectorAll('[data-slide]');
  if (!track) return;

  // Фото врачей — по прямой ссылке с сайта клиники; не загрузилось — показываем инициалы
  track.querySelectorAll('img').forEach((img) => {
    const fail = () => img.parentElement.classList.add('is-broken');
    if (img.complete && img.naturalWidth === 0) fail();
    else img.addEventListener('error', fail);
  });

  if (!buttons.length) return;
  const items = track.children;
  buttons.forEach((b) => b.addEventListener('click', () => {
    const step = items[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
    track.scrollBy({ left: step * Number(b.dataset.slide), behavior: reduceMotion() ? 'auto' : 'smooth' });
  }));
  if (!('IntersectionObserver' in window)) return;
  const [prev, next] = [...buttons].sort((a, b) => a.dataset.slide - b.dataset.slide);
  const edges = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const btn = e.target === items[0] ? prev : next;
      btn.disabled = e.intersectionRatio >= 0.9;
    });
  }, { root: track, threshold: [0, 0.9, 1] });
  edges.observe(items[0]);
  edges.observe(items[items.length - 1]);
}

// Маска телефона +7 (XXX) XXX-XX-XX
function formatPhone(value) {
  let d = value.replace(/\D/g, '');
  if (d.startsWith('8') || d.startsWith('7')) d = d.slice(1);
  d = d.slice(0, 10);
  if (!d) return '';
  let out = '+7 (' + d.slice(0, 3);
  if (d.length >= 3) out += ') ' + d.slice(3, 6);
  if (d.length >= 6) out += '-' + d.slice(6, 8);
  if (d.length >= 8) out += '-' + d.slice(8, 10);
  return out;
}

function initForm() {
  const form = document.getElementById('bookingForm');
  if (!form) return;
  const phone = form.elements.phone;
  const consent = form.elements.consent;
  const status = document.getElementById('formStatus');
  // aria-invalid="" считается false — ставим именно "true"
  const markInvalid = (el, bad) => (bad ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'));

  phone.addEventListener('input', (e) => {
    if (e.inputType && e.inputType.startsWith('delete')) return;
    phone.value = formatPhone(phone.value);
    phone.classList.remove('is-invalid');
    markInvalid(phone, false);
  });
  consent.addEventListener('change', () => {
    consent.closest('.check').classList.toggle('is-invalid', !consent.checked);
    markInvalid(consent, !consent.checked);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const phoneOk = phone.value.replace(/\D/g, '').length === 11;
    phone.classList.toggle('is-invalid', !phoneOk);
    markInvalid(phone, !phoneOk);
    consent.closest('.check').classList.toggle('is-invalid', !consent.checked);
    markInvalid(consent, !consent.checked);
    if (!phoneOk || !consent.checked) {
      status.className = 'form__status is-error';
      status.textContent = !phoneOk ? 'Проверьте номер телефона.' : 'Нужно согласие на обработку данных.';
      (phoneOk ? consent : phone).focus();
      return;
    }
    // TODO: отправка заявки (send.php → Telegram / почта клиники)
    status.className = 'form__status is-info';
    status.textContent = 'Демо-версия: заявка не отправлена. Чтобы записаться, позвоните 8-800-333-27-97.';
  });
}

// Витрина showcase.html: страница во фрейме прокручивается по команде родителя (доля 0…1),
// чтобы ПК- и мобильная версии ехали синхронно. Без родителя ничего не делает.
function initShowcase() {
  if (window.parent === window) return;
  document.documentElement.classList.add('in-showcase');
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || !e.data || e.data.showcase !== 'progress') return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: Math.round(Math.min(1, Math.max(0, e.data.p)) * max), behavior: 'instant' });
  });
  window.parent.postMessage({ showcase: 'ready' }, '*');
}

document.addEventListener('DOMContentLoaded', () => {
  // Ссылки-заглушки href="#" не прокручивают страницу наверх
  document.addEventListener('click', (e) => { if (e.target.closest('a[href="#"]')) e.preventDefault(); });
  drawIcons();
  initHeader();
  initMenu();
  initMobileBar();
  initDoctors();
  initForm();
  initShowcase();
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
});
