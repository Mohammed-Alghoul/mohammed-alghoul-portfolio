import type { TransitionBeforePreparationEvent, TransitionBeforeSwapEvent } from 'astro:transitions/client';
import { translations } from '../data/i18n';

type Language = 'en' | 'ar';
const languageKey = 'ma-portfolio-language';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const wideNavigation = window.matchMedia('(min-width: 721px)');
let language: Language = 'en';
let disposePage: (() => void) | undefined;

try {
  const saved = localStorage.getItem(languageKey);
  if (saved === 'ar' || saved === 'en') language = saved;
} catch { /* Continue with the default when storage is unavailable. */ }

function getValue(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((value, key) => {
    if (value && typeof value === 'object' && key in value) {
      return (value as Record<string, unknown>)[key];
    }
    return undefined;
  }, source);
}

function translate(page: Document) {
  const dictionary = translations[language];
  page.documentElement.lang = language;
  page.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';

  page.querySelectorAll<HTMLElement>('[data-en][data-ar]').forEach((element) => {
    const value = element.dataset[language];
    if (value !== undefined) element.textContent = value;
  });

  page.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => {
    const value = getValue(dictionary, element.dataset.i18n ?? '');
    if (typeof value === 'string') element.textContent = value;
  });

  page.querySelectorAll<HTMLElement>('[data-i18n-alt]').forEach((element) => {
    const value = getValue(dictionary, element.dataset.i18nAlt ?? '');
    if (typeof value === 'string') element.setAttribute('aria-label', value);
  });

  page.querySelectorAll<HTMLImageElement>('img[data-alt-en][data-alt-ar]').forEach((image) => {
    image.alt = (language === 'ar' ? image.dataset.altAr : image.dataset.altEn) ?? '';
  });

  page.querySelectorAll<HTMLElement>('[data-language-toggle]').forEach((button) => {
    button.textContent = language === 'en' ? 'AR' : 'EN';
    button.setAttribute('aria-label', language === 'en' ? 'Switch to Arabic' : 'Switch to English');
  });
  page.querySelectorAll<HTMLElement>('[data-year]').forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });
}

function initializePage() {
  disposePage?.();
  translate(document);
  const root = document.documentElement;
  const controller = new AbortController();
  const { signal } = controller;
  const header = document.querySelector<HTMLElement>('[data-header]');
  const desktopNav = document.querySelector<HTMLElement>('[data-desktop-nav]');
  const mobileNav = document.querySelector<HTMLElement>('[data-mobile-nav]');
  const menuToggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const languageToggle = document.querySelector<HTMLButtonElement>('[data-language-toggle]');
  const navLinks = [...(desktopNav?.querySelectorAll<HTMLAnchorElement>('a') ?? [])];
  const mobileLinks = [...(mobileNav?.querySelectorAll<HTMLAnchorElement>('a') ?? [])];
  const sections = navLinks.map((a) => document.getElementById(a.hash.slice(1)));
  const onProjects = window.location.pathname.startsWith('/projects');
  let animationFrame = 0;
  let menuOpen = false;

  function updateMenuLabel() {
    const arabic = language === 'ar';
    menuToggle?.setAttribute('aria-label', menuOpen
      ? (arabic ? 'إغلاق القائمة' : 'Close navigation')
      : (arabic ? 'فتح القائمة' : 'Open navigation'));
  }

  function setMenu(open: boolean, restoreFocus = false) {
    menuOpen = open;
    menuToggle?.setAttribute('aria-expanded', String(open));
    mobileNav?.classList.toggle('is-open', open);
    mobileNav?.toggleAttribute('inert', !open);
    document.body.classList.toggle('menu-open', open);
    updateMenuLabel();
    if (open) mobileLinks[0]?.focus({ preventScroll: true });
    if (restoreFocus) menuToggle?.focus({ preventScroll: true });
  }

  languageToggle?.addEventListener('click', () => {
    language = language === 'en' ? 'ar' : 'en';
    try { localStorage.setItem(languageKey, language); } catch { /* The current page still translates. */ }
    translate(document);
    updateMenuLabel();
    requestUpdate();
  }, { signal });

  menuToggle?.addEventListener('click', () => setMenu(!menuOpen, menuOpen), { signal });
  for (const link of mobileLinks) {
    link.addEventListener('click', () => setMenu(false), { signal });
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuOpen) {
      setMenu(false, true);
    }
  }, { signal });
  wideNavigation.addEventListener('change', (event) => {
    if (event.matches) setMenu(false);
    requestUpdate();
  }, { signal });
  root.classList.add('has-navigation');
  setMenu(false);

  function updateScroll() {
    animationFrame = 0;
    const scrollable = root.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
    root.style.setProperty('--scroll-progress', String(Math.min(1, Math.max(0, progress))));
    header?.classList.toggle('is-scrolled', window.scrollY > 28);

    let activeIndex = onProjects ? 0 : -1;
    for (const [index, section] of sections.entries()) {
      if (section && section.getBoundingClientRect().top <= Math.min(200, window.innerHeight * 0.35)) {
        activeIndex = index;
      }
    }
    for (const [index, link] of navLinks.entries()) {
      for (const item of [link, mobileLinks[index]]) {
        if (index === activeIndex) item?.setAttribute('aria-current', 'location');
        else item?.removeAttribute('aria-current');
      }
    }

    const active = navLinks[activeIndex];
    if (desktopNav) {
      desktopNav.style.setProperty('--nav-width', `${active?.offsetWidth ?? 0}px`);
      if (active) desktopNav.style.setProperty('--nav-offset', `${active.offsetLeft}px`);
    }
  }

  function requestUpdate() {
    if (!animationFrame) animationFrame = requestAnimationFrame(updateScroll);
  }

  window.addEventListener('scroll', requestUpdate, { passive: true, signal });
  window.addEventListener('resize', requestUpdate, { passive: true, signal });
  window.addEventListener('hashchange', requestUpdate, { signal });
  reducedMotion.addEventListener('change', requestUpdate, { signal });
  void document.fonts.ready.then(() => { if (!signal.aborted) requestUpdate(); });
  updateScroll();

  const revealNodes = document.querySelectorAll<HTMLElement>('[data-reveal]');
  let observer: IntersectionObserver | undefined;
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    root.classList.add('has-reveal');
    observer = new IntersectionObserver((entries, currentObserver) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      }
    }, { threshold: 0, rootMargin: '0px 0px -24px 0px' });
    for (const node of revealNodes) {
      if (node.getBoundingClientRect().top < window.innerHeight - 24) {
        node.classList.add('is-visible');
      } else {
        observer.observe(node);
      }
    }
  } else {
    root.classList.remove('has-reveal');
  }

  disposePage = () => {
    controller.abort();
    observer?.disconnect();
    cancelAnimationFrame(animationFrame);
  };
}

document.addEventListener('astro:before-preparation', (event) => {
  const navigation = event as TransitionBeforePreparationEvent;
  const card = navigation.sourceElement?.closest('[data-card-link]');
  if (!card) return;

  card.classList.add('is-activating');
  const reset = () => card.classList.remove('is-activating');
  navigation.signal.addEventListener('abort', reset, { once: true });
  const load = navigation.loader;
  navigation.loader = async () => {
    const feedback = reducedMotion.matches
      ? Promise.resolve()
      : new Promise<void>((done) => window.setTimeout(done, 90));
    try {
      await Promise.all([load(), feedback]);
    } catch (error) {
      reset();
      throw error;
    }
  };
});

document.addEventListener('astro:before-swap', (event) => {
  translate((event as TransitionBeforeSwapEvent).newDocument);
});
document.addEventListener('astro:page-load', initializePage);
