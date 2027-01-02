/**
 * Move one decorative frame to a direct child of its containing block.
 * Physical offsets keep the travel correct in both directions.
 */
export function createGoldFrame(group: HTMLElement | null, reducedMotion: MediaQueryList) {
  const frame = group?.querySelector<HTMLElement>(':scope > [data-gold-frame]');
  let target: HTMLElement | null = null;

  return {
    moveTo(next: HTMLElement | null) {
      if (!frame || !group) return;
      if (!next || next.offsetParent !== group || !next.offsetWidth) {
        frame.classList.remove('is-ready', 'can-travel', 'is-tracing');
        target = null;
        return;
      }

      const changed = next !== target;
      const shouldMove = changed && target !== null && !reducedMotion.matches;
      if (reducedMotion.matches) {
        frame.classList.remove('can-travel', 'is-tracing');
      } else if (shouldMove) {
        frame.classList.add('can-travel');
        frame.classList.remove('is-tracing');
        // Restart the outline without interrupting the position transition.
        void frame.offsetWidth;
        frame.classList.add('is-tracing');
      }
      frame.style.width = `${next.offsetWidth}px`;
      frame.style.height = `${next.offsetHeight}px`;
      frame.style.transform = `translate3d(${next.offsetLeft}px, ${next.offsetTop}px, 0)`;
      frame.classList.add('is-ready');
      target = next;
    },
  };
}
