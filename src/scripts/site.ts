import { translations } from '../data/i18n';

type Language = 'en' | 'ar';
const languageKey = 'ma-portfolio-language';

function getValue(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((value, key) => {
    if (value && typeof value === 'object' && key in value) {
      return (value as Record<string, unknown>)[key];
    }
    return undefined;
  }, source);
}

function applyLanguage(language: Language) {
  const dictionary = translations[language];
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.dataset.language = language;

  document.querySelectorAll<HTMLElement>('[data-en][data-ar]').forEach((element) => {
    const value = language === 'ar' ? element.dataset.ar : element.dataset.en;
    if (typeof value === 'string') element.textContent = value;
  });

  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => {
    const key = element.dataset.i18n;
    if (!key) return;
    const value = getValue(dictionary, key);
    if (typeof value === 'string') element.textContent = value;
  });

  document.querySelectorAll<HTMLElement>('[data-language-toggle]').forEach((button) => {
    button.textContent = language === 'en' ? 'AR' : 'EN';
    button.setAttribute('aria-label', language === 'en' ? 'Switch to Arabic' : 'Switch to English');
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-alt]').forEach((element) => {
    const key = element.dataset.i18nAlt;
    if (!key) return;
    const value = getValue(dictionary, key);
    if (typeof value === 'string') element.setAttribute('aria-label', value);
  });

  try { localStorage.setItem(languageKey, language); } catch { /* storage may be unavailable */ }
}

const languageButtons = document.querySelectorAll<HTMLButtonElement>('[data-language-toggle]');
languageButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const current = document.documentElement.dataset.language === 'ar' ? 'ar' : 'en';
    applyLanguage(current === 'en' ? 'ar' : 'en');
  });
});

let initialLanguage: Language = 'en';
try {
  const saved = localStorage.getItem(languageKey);
  if (saved === 'ar' || saved === 'en') initialLanguage = saved;
} catch { /* use default */ }
applyLanguage(initialLanguage);

const menuToggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const mobileNav = document.querySelector<HTMLElement>('[data-mobile-nav]');
menuToggle?.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  mobileNav?.classList.toggle('is-open', open);
  document.body.classList.toggle('menu-open', open);
});
mobileNav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  menuToggle?.setAttribute('aria-expanded', 'false');
  mobileNav.classList.remove('is-open');
  document.body.classList.remove('menu-open');
}));

const header = document.querySelector<HTMLElement>('[data-header]');
let scrollTicking = false;
function updateScroll() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
  document.documentElement.style.setProperty('--scroll-progress', `${Math.min(1, Math.max(0, progress))}`);
  header?.classList.toggle('is-scrolled', window.scrollY > 28);
  const orb = document.querySelector<HTMLElement>('.art-core');
  if (orb && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    orb.style.setProperty('--orb-shift', `${Math.min(42, window.scrollY * 0.045)}px`);
  }
  scrollTicking = false;
}
window.addEventListener('scroll', () => {
  if (!scrollTicking) {
    window.requestAnimationFrame(updateScroll);
    scrollTicking = true;
  }
}, { passive: true });
updateScroll();

const revealNodes = document.querySelectorAll<HTMLElement>('[data-reveal]');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -48px 0px' });
  revealNodes.forEach((node) => observer.observe(node));
} else {
  revealNodes.forEach((node) => node.classList.add('is-visible'));
}

document.querySelectorAll<HTMLElement>('[data-year]').forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});
