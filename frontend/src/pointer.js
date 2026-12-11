const INTERACTIVE = 'button, a, input, select, textarea, .badge';

export default function trackPointer() {
  if (
    typeof window === 'undefined' ||
    !window.matchMedia ||
    !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  const root = document.documentElement;
  let frame = 0;
  let x = 0;
  let y = 0;

  const write = () => {
    frame = 0;
    root.style.setProperty('--mx', x + 'px');
    root.style.setProperty('--my', y + 'px');
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      x = e.clientX;
      y = e.clientY;
      root.style.setProperty('--pointer-on', '1');
      if (!frame) {
        frame = window.requestAnimationFrame(write);
      }
    },
    { passive: true }
  );

  window.addEventListener('pointerover', (e) => {
    const near = e.target && e.target.closest && e.target.closest(INTERACTIVE);
    root.style.setProperty('--pointer-scale', near ? '1.9' : '1');
  });

  window.addEventListener('pointerdown', () =>
    root.style.setProperty('--pointer-press', '0.7')
  );
  window.addEventListener('pointerup', () =>
    root.style.setProperty('--pointer-press', '1')
  );
  document.addEventListener('pointerleave', () =>
    root.style.setProperty('--pointer-on', '0')
  );
}
