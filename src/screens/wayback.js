// On a long page the way back scrolls out of sight. Then a copy of that button waits in the same
// corner and presses the real one. Keyboards and screen readers keep the real button, so the copy
// is hidden from them.
const REAL = '.screen-close, header > button:first-child, nav > button:first-child';

export function wayBack(host) {
  const copy = document.createElement('button');
  copy.className = 'way-back';
  copy.type = 'button';
  copy.tabIndex = -1;
  copy.hidden = true;
  copy.setAttribute('aria-hidden', 'true');
  host.after(copy);
  let page = null;
  const real = () => (page?.isConnected ? page.querySelector(REAL) : null);
  const look = () => {
    const button = real(), at = button?.getBoundingClientRect();
    // Only when the button itself is above the page, and never for one that is switched off.
    copy.hidden = !at?.width || button.disabled || at.bottom > page.getBoundingClientRect().top + 4;
    if (copy.hidden) return;
    copy.textContent = button.textContent;
    copy.style.left = `${at.left + at.width / 2}px`;
  };
  host.addEventListener('scroll', ({ target }) => {
    if (!target.querySelector?.(REAL)) return;
    page = target;
    look();
  }, { capture: true, passive: true });
  copy.addEventListener('click', () => {
    const button = real();
    copy.hidden = true;
    button?.click();
  });
  // Another page, or the same page drawn anew.
  new MutationObserver(() => { if (!copy.hidden) look(); }).observe(host, { childList: true, subtree: true });
  window.addEventListener('resize', () => { if (!copy.hidden) look(); });
  return copy;
}
