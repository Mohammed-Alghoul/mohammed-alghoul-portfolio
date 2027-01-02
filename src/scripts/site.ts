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
  root.removeAttribute('data-lang-pending');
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
  let hoveredLink: HTMLAnchorElement | null = null;
  const parallaxTargets = [...document.querySelectorAll<HTMLElement>('[data-parallax]')];
  const navIndicator = desktopNav?.querySelector<HTMLElement>('.nav-indicator') ?? null;
  let indicatorFrame = 0;
  let indicatorX = 0;
  let indicatorVelocity = 0;
  let indicatorTarget = 0;
  let indicatorLast = 0;
  let indicatorPlaced = false;
  let glide: HTMLElement | null = null;
  let glideImage: HTMLImageElement | null = null;
  let glideFrame = 0;
  let glideX = 0, glideY = 0, glideTargetX = 0, glideTargetY = 0;

  /**
   * One gold bar under the nav, moved to the hovered, focused or current word
   * (Dokan's SlideRow pattern). The bar travels on a real spring: stiffness 260,
   * damping 30: it arrives fast, then settles the last few pixels instead of
   * sliding on a fixed curve. Reduced motion snaps it.
   */
  function placeIndicator(link: HTMLAnchorElement | null | undefined) {
    if (!desktopNav) return;
    if (!link || !link.offsetWidth) {
      desktopNav.classList.remove('has-indicator');
      return;
    }
    desktopNav.classList.add('has-indicator');
    desktopNav.style.setProperty('--nav-width', `${link.offsetWidth}px`);
    const target = link.offsetLeft;
    if (reducedMotion.matches || !navIndicator) {
      cancelAnimationFrame(indicatorFrame);
      indicatorFrame = 0;
      indicatorX = target;
      indicatorVelocity = 0;
      navIndicator?.style.setProperty('transform', `translateX(${target}px)`);
      indicatorPlaced = true;
      return;
    }
    if (!indicatorPlaced) {
      indicatorX = target;
      indicatorVelocity = 0;
      indicatorPlaced = true;
      navIndicator.style.setProperty('transform', `translateX(${target}px)`);
      return;
    }
    indicatorTarget = target;
    if (!indicatorFrame) {
      indicatorLast = performance.now();
      indicatorFrame = requestAnimationFrame(stepIndicator);
    }
  }

  function stepIndicator(now: number) {
    const dt = Math.min(0.032, Math.max(0.001, (now - indicatorLast) / 1000));
    indicatorLast = now;
    const acceleration = (indicatorTarget - indicatorX) * 260 - indicatorVelocity * 30;
    indicatorVelocity += acceleration * dt;
    indicatorX += indicatorVelocity * dt;
    navIndicator?.style.setProperty('transform', `translateX(${indicatorX.toFixed(2)}px)`);
    if (Math.abs(indicatorTarget - indicatorX) > 0.4 || Math.abs(indicatorVelocity) > 0.6) {
      indicatorFrame = requestAnimationFrame(stepIndicator);
    } else {
      indicatorFrame = 0;
      navIndicator?.style.setProperty('transform', `translateX(${indicatorTarget}px)`);
    }
  }

  function updateMenuLabel() {
    const arabic = language === 'ar';
    menuToggle?.setAttribute('aria-label', menuOpen
      ? (arabic ? 'إغلاق القائمة' : 'Close navigation')
      : (arabic ? 'فتح القائمة' : 'Open navigation'));
  }

  for (const link of navLinks) {
    link.addEventListener('pointerenter', (event) => {
      // Only a mouse moves the gold bar; a tap on a phone must not leave it behind.
      if ((event as PointerEvent).pointerType !== 'mouse') return;
      hoveredLink = link;
      placeIndicator(link);
    }, { signal });
    link.addEventListener('focus', () => {
      hoveredLink = link;
      placeIndicator(link);
    }, { signal });
    link.addEventListener('blur', () => {
      if (hoveredLink === link) hoveredLink = null;
    }, { signal });
  }
  desktopNav?.addEventListener('pointerleave', () => {
    hoveredLink = null;
    requestUpdate();
  }, { signal });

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

    if (!reducedMotion.matches) {
      for (const target of parallaxTargets) {
        const rect = target.getBoundingClientRect();
        if (rect.bottom < -200 || rect.top > window.innerHeight + 200) continue;
        const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
        target.style.setProperty('--parallax', `${Math.max(-16, Math.min(16, offset * -26)).toFixed(2)}px`);
      }
    }

    placeIndicator(hoveredLink ?? navLinks[activeIndex] ?? navLinks[0]);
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

  const revealNodes = document.querySelectorAll<HTMLElement>('[data-reveal], [data-reveal-clip]');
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
      const siblings = node.parentElement
        ? [...node.parentElement.children].filter((child): child is HTMLElement => child instanceof HTMLElement && (child.hasAttribute('data-reveal') || child.hasAttribute('data-reveal-clip')))
        : [];
      const position = siblings.indexOf(node);
      if (position > 0) node.style.setProperty('--reveal-delay', `${Math.min(position, 4) * 60}ms`);
      if (node.getBoundingClientRect().top < window.innerHeight - 24) {
        node.classList.add('is-visible');
      } else {
        observer.observe(node);
      }
    }
  } else {
    root.classList.remove('has-reveal');
  }

  /** The row's artwork lifts out of the card and follows the cursor (Dokan: the card grows from its row). */
  function ensureGlide() {
    if (glide && glide.isConnected) return;
    glide = document.createElement('div');
    glide.className = 'glide-preview';
    glide.setAttribute('aria-hidden', 'true');
    glideImage = document.createElement('img');
    glideImage.alt = '';
    glideImage.decoding = 'async';
    glide.appendChild(glideImage);
    document.body.appendChild(glide);
  }
  function glideStep() {
    glideFrame = 0;
    glideX += (glideTargetX - glideX) * .16;
    glideY += (glideTargetY - glideY) * .16;
    if (glide) glide.style.transform = `translate3d(${(glideX - 132).toFixed(2)}px, ${(glideY - 95).toFixed(2)}px, 0)`;
    if (Math.abs(glideTargetX - glideX) > .4 || Math.abs(glideTargetY - glideY) > .4) glideFrame = requestAnimationFrame(glideStep);
  }
  function glideTo(x: number, y: number) {
    glideTargetX = x;
    glideTargetY = y;
    if (!glideFrame) glideFrame = requestAnimationFrame(glideStep);
  }

  // A mouse lifts the preview out; a finger never does, so touch is untouched.
  if (!reducedMotion.matches) {
    for (const card of document.querySelectorAll<HTMLElement>('[data-card-link]')) {
      const source = card.querySelector('img');
      if (!source) continue;
      card.addEventListener('pointerenter', (event) => {
        const pointer = event as PointerEvent;
        if (pointer.pointerType !== 'mouse') return;
        ensureGlide();
        if (glideImage) glideImage.src = source.currentSrc || source.src;
        glideX = pointer.clientX;
        glideY = pointer.clientY;
        glideTo(pointer.clientX, pointer.clientY);
        glide?.classList.add('is-on');
      }, { signal });
      card.addEventListener('pointermove', (event) => {
        const pointer = event as PointerEvent;
        if (pointer.pointerType !== 'mouse') return;
        glideTo(pointer.clientX, pointer.clientY);
      }, { signal });
      card.addEventListener('pointerleave', () => glide?.classList.remove('is-on'), { signal });
    }
  }

  disposePage = () => {
    controller.abort();
    observer?.disconnect();
    cancelAnimationFrame(animationFrame);
    cancelAnimationFrame(glideFrame);
    cancelAnimationFrame(indicatorFrame);
    indicatorFrame = 0;
    indicatorPlaced = false;
    glide?.classList.remove('is-on');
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
