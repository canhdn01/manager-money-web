import { html, useEffect } from '../../vendor/preact-htm.js';
import { reducedMotion } from './motion.js';
import { MoneyPouch } from './pouch.js';

/** Thời điểm ứng dụng bắt đầu hiện ra, tính bằng mili giây. */
const REVEAL_AT = { full: 2350, short: 780 };
const COINS = [-34, 22, -12, 38, 4];

/** Chạm vào bất kỳ đâu để vào ngay. */
export function Intro({ kind, onReveal }) {
  useEffect(() => {
    const timer = setTimeout(onReveal, reducedMotion() ? 500 : REVEAL_AT[kind]);
    return () => clearTimeout(timer);
  }, []);
  const full = kind === 'full';
  return html`
    <div class=${`intro intro-${kind}`} onPointerDown=${onReveal}>
      <span class="intro-glow" />
      <div class="intro-stage">
        ${full && COINS.map((x, index) => html`
          <span class="coin intro-coin" style=${{ '--x': `${x}px`, '--n': index }}>₫</span>`)}
        <div class="intro-pouch"><${MoneyPouch} fraction=${0.72} size=${190} /></div>
        <span class="intro-shadow" />
      </div>
      <p class="intro-name" aria-label="Manager Money">
        ${[...'Manager Money'].map((letter, index) => html`
          <span aria-hidden="true" style=${{ '--n': index }}>${letter === ' ' ? '\u00a0' : letter}</span>`)}
      </p>
    </div>`;
}
