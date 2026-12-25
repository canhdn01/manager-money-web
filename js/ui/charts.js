import { html } from '../../vendor/preact-htm.js';
import { formatCompact, formatMoney, roundPercent } from '../domain/format.js';
import { niceCeiling } from '../domain/stats.js';

const DIAMETER = 236;
const RING_WIDTH = 28;
const GAP_DEGREES = 4;

function arcPath(start, sweep) {
  const radius = (DIAMETER - RING_WIDTH) / 2;
  const point = (degrees) => {
    const angle = ((degrees - 90) * Math.PI) / 180;
    return `${DIAMETER / 2 + radius * Math.cos(angle)} ${DIAMETER / 2 + radius * Math.sin(angle)}`;
  };
  return `M${point(start)}A${radius} ${radius} 0 ${sweep > 180 ? 1 : 0} 1 ${point(start + sweep)}`;
}

/** `slices` là danh sách { name, color, share }; phần gộp có `color` là null. Trống thì vẽ vòng xám. */
export function DonutChart({ slices, active, drawKey, children }) {
  let start = 0;
  const arcs = slices.map((slice) => {
    const sweep = slice.share * 360;
    // Phần rất nhỏ vẫn giữ lại một vạch để nhìn thấy được.
    const gap = Math.min(GAP_DEGREES, sweep * 0.6);
    const path = arcPath(start + gap / 2, sweep - gap);
    start += sweep;
    return { path, className: `${slice.color === null ? 'ring-rest' : `color-${slice.color}`} ${active === slice.name ? 'active' : active ? 'faded' : ''}` };
  });
  const single = slices.length < 2;
  const label = `Tỉ lệ theo danh mục: ${slices.map((slice) => `${slice.name} ${roundPercent(slice.share)}`).join(', ')}`;
  return html`
    <div class="donut">
      <svg width=${DIAMETER} height=${DIAMETER} viewBox=${`0 0 ${DIAMETER} ${DIAMETER}`}
        role=${slices.length ? 'img' : null} aria-label=${slices.length ? label : null} aria-hidden=${!slices.length}>
        <mask id="donut-sweep" maskUnits="userSpaceOnUse" x="-20" y="-20" width="276" height="276">
          <circle key=${drawKey} class="sweep" cx=${DIAMETER / 2} cy=${DIAMETER / 2} r=${(DIAMETER - RING_WIDTH) / 2}
            pathLength="1" fill="none" stroke="#fff" stroke-width="60" transform=${`rotate(-90 ${DIAMETER / 2} ${DIAMETER / 2})`} />
        </mask>
        <g mask="url(#donut-sweep)">${single
          ? html`<circle class=${`ring ${slices.length ? arcs[0].className : 'ring-empty'}`} cx=${DIAMETER / 2} cy=${DIAMETER / 2}
              r=${(DIAMETER - RING_WIDTH) / 2} stroke-width=${RING_WIDTH} />`
          : arcs.map((arc) => html`<path class=${`ring ${arc.className}`} d=${arc.path} stroke-width=${RING_WIDTH} />`)}</g>
      </svg>
      <div class="donut-center">${children}</div>
    </div>`;
}

/** `bars` là danh sách { value, label, description }. `selected` là vị trí cột đang chọn hoặc null. */
export function BarChart({ bars, selected, onSelect }) {
  const ceiling = niceCeiling(Math.max(...bars.map((bar) => bar.value)));
  const dense = bars.length > 10;
  const ticks = ceiling ? [ceiling, Math.floor(ceiling / 2), 0] : [0];
  return html`
    <div class=${`chart ${dense ? 'chart-dense' : ''}`}>
      <div class="chart-plot">
        ${ticks.map((value) => html`
          <div class="chart-line" style=${{ bottom: `${ceiling ? (value / ceiling) * 100 : 0}%` }} aria-hidden="true">
            <span class="label-small">${formatCompact(value)}</span>
          </div>`)}
        <div class="chart-bars">
          ${bars.map((bar, index) => html`
            <button class=${`chart-bar ${selected === null || selected === index ? 'active' : ''}`}
              aria-label=${`${bar.description}: ${formatMoney(bar.value)}`} aria-pressed=${selected === index}
              onClick=${() => onSelect(index)}>
              ${bar.value > 0 && html`<span style=${{ height: `${Math.max(1.5, (bar.value / ceiling) * 100)}%`, '--n': index }} />`}
            </button>`)}
        </div>
      </div>
      <div class="chart-labels label-small" aria-hidden="true">
        ${bars.map((bar, index) => html`
          <span class=${selected === index ? 'selected' : ''}>${!dense || index % 5 === 0 ? bar.label : ''}</span>`)}
      </div>
    </div>`;
}
