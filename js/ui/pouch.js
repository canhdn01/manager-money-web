import { html } from '../../vendor/preact-htm.js';

const BODY = 'M76 62C38 82 16 116 16 148C16 180 42 192 100 192C158 192 184 180 184 148C184 116 162 82 124 62Z';
const RUFFLE = 'M78 58C72 42 62 32 54 22C64 8 76 24 84 14C92 4 108 4 116 14C124 24 136 8 146 22C138 32 128 42 122 58Z';
const FILL_TOP = 66;
const FILL_BOTTOM = 192;
const COIN_RADIUS = 33;

/** Đặt một lần trong trang, vì mọi túi tiền dùng chung màu tô và khung cắt. */
export const PouchDefs = () => html`
  <svg class="defs" aria-hidden="true">
    <defs>
      <linearGradient id="pouch-fill" gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="200">
        <stop offset="0" stop-color="#F2454B" /><stop offset="1" stop-color="#C81E2F" />
      </linearGradient>
      <linearGradient id="pouch-liquid" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="130">
        <stop offset="0" stop-color="#EA3C45" /><stop offset="1" stop-color="#C81E2F" />
      </linearGradient>
      <clipPath id="pouch-body"><path d=${BODY} /></clipPath>
    </defs>
  </svg>`;

/** Mặt nước dài ba lần túi để trôi ngang được; phẳng lại khi túi đầy. */
function liquid(level) {
  const wave = level < 1 ? 9 : 0;
  const crest = `q50 ${-wave} 100 0q50 ${wave} 100 0`;
  return `M-400 0${crest}${crest}${crest}V200H-400Z`;
}

/** Túi tiền đỏ đầy dần theo `fraction`; `label` nằm trên đồng xu ở giữa túi. */
export function MoneyPouch({ fraction, size, label = '₫', still = false }) {
  const level = Math.min(1, Math.max(0, fraction));
  const fontSize = COIN_RADIUS * (label.length < 2 ? 1.2 : label.length < 4 ? 0.86 : 0.72);
  return html`
    <svg class="pouch" width=${size} height=${size} viewBox="0 0 200 200" aria-hidden="true">
      <path d=${RUFFLE} fill="url(#pouch-fill)" stroke="#A3162A" stroke-width="5" />
      <path d="M90 28L94 48M112 26L107 48" stroke="#A3162A" stroke-width="4" stroke-linecap="round" />
      <path d=${BODY} fill="#FFC2C2" />
      ${level > 0 && html`
        <g clip-path="url(#pouch-body)">
          <g class=${still ? '' : 'liquid'} style=${{ transform: `translateY(${FILL_BOTTOM - (FILL_BOTTOM - FILL_TOP) * level}px)` }}>
            <path class=${still ? '' : 'wave'} d=${liquid(level)} fill="url(#pouch-liquid)" />
          </g>
        </g>`}
      <path d=${BODY} fill="none" stroke="#A3162A" stroke-width="5" />
      <path d="M32 137.7A48 48 0 0 1 46.7 101.5" fill="none" stroke="#FFF" stroke-opacity=".55" stroke-width="8" stroke-linecap="round" />
      <rect x="68" y="52" width="64" height="16" rx="8" fill="#FFC93C" stroke="#D99512" stroke-width="4" />
      <circle cx="100" cy="134" r=${COIN_RADIUS + 6} fill="#FFC93C" stroke="#D99512" stroke-width="4" />
      <circle cx="100" cy="134" r=${COIN_RADIUS} fill="#FFF3CF" />
      <text x="100" y="134" dy=".35em" text-anchor="middle" fill="#7A3E00" font-weight="700" font-size=${fontSize}>${label}</text>
    </svg>`;
}
