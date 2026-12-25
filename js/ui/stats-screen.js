import { html, useState } from '../../vendor/preact-htm.js';
import {
  dayMonth, formatMoney, fullDate, periodLabel, periodTitle, roundPercent, shortWeekday,
} from '../domain/format.js';
import { PERIODS, dateParts, today } from '../domain/period.js';
import { pieSlices } from '../domain/stats.js';
import { BarChart, DonutChart } from './charts.js';
import { CategoryBadge, CategoryImage, CountingMoney, FittingText, Icon, PeriodSwitcher, useViewModel } from './components.js';

const MAX_TILES = 6;
const TILES_WHEN_COLLAPSED = 4;

export function StatsScreen({ viewModel }) {
  useViewModel(viewModel);
  const { stats } = viewModel;
  const [activeId, setActiveId] = useState(null);
  const { period, range, total } = stats;
  const categories = stats.categories.map((item) => ({ ...item, category: viewModel.category(item.categoryId) }));
  const slices = pieSlices(categories).map(({ category, share }) => ({
    share,
    name: category?.name ?? 'Còn lại',
    color: category?.color ?? null,
  }));
  // Chạm vào thẻ danh mục thì phần của nó trên vòng tròn nổi lên; chạm lại để trở về tổng.
  const active = categories.find((item) => item.categoryId === activeId && slices.some((slice) => slice.name === item.category.name));
  return html`
    <${PeriodSwitcher} title=${periodTitle(period, range, today())} viewModel=${viewModel} />
    <div class="segments" role="radiogroup" aria-label="Xem theo" style=${{ '--index': Object.keys(PERIODS).indexOf(period) }}>
      ${Object.entries(PERIODS).map(([key, { label }]) => html`
        <button class="title-small" role="radio" aria-checked=${key === period}
          onClick=${() => viewModel.selectPeriod(key)}>${label}</button>`)}
    </div>
    <${DonutChart} slices=${slices} active=${active?.category.name} drawKey=${`${period} ${range.start}`}>
      <span class="body-medium secondary">${active ? active.category.name : 'Tổng chi'}</span>
      <${CountingMoney} class="title-large" value=${active ? active.total : total} />
      ${active
        ? html`<span class="body-small secondary">${roundPercent(active.share)} tổng chi</span>`
        : html`<${ComparisonText} stats=${stats} />`}
    <//>
    ${total > 0
      ? html`<${CategoryTiles} categories=${categories} activeId=${active?.categoryId}
          onSelect=${(id) => setActiveId(id === active?.categoryId ? null : id)} />`
      : html`<p class="empty body-medium secondary">Chưa có khoản chi nào trong kỳ này.</p>`}
    <${TrendCard} stats=${stats} onSelect=${(date) => viewModel.select(date)} />
    ${total > 0 && period !== 'day' && html`<${DailyCard} key=${`${period} ${range.start}`} stats=${stats} />`}`;
}

/** Trống khi kỳ trước không có khoản chi nào để so. */
function ComparisonText({ stats }) {
  const { previousTotal, difference, samePartOnly } = stats.comparison;
  if (previousTotal === 0) return null;
  const previous = `${samePartOnly ? 'cùng kỳ ' : ''}${periodLabel(stats.period)} trước`;
  return html`
    <span class="body-small secondary">
      ${difference === 0 ? `Bằng ${previous}` : html`
        ${difference > 0 ? 'Nhiều hơn' : 'Ít hơn'} ${previous}<br />${formatMoney(Math.abs(difference))}`}
    </span>`;
}

/** Nhiều danh mục thì chỉ các mục lớn nhất có thẻ riêng, phần còn lại nằm trong một thẻ mở ra được. */
function CategoryTiles({ categories, activeId, onSelect }) {
  const tiles = categories.length > MAX_TILES ? categories.slice(0, TILES_WHEN_COLLAPSED) : categories;
  const rest = categories.slice(tiles.length);
  return html`
    <div class="tiles">
      ${tiles.map(({ category, total, share }) => html`
        <button class=${`tile color-${category.color}`} key=${category.id} aria-pressed=${category.id === activeId}
          onClick=${() => onSelect(category.id)}>
          <div class="tile-top">
            <${CategoryImage} icon=${category.icon} size=${34} />
            <span class="title-small tinted">${roundPercent(share)}</span>
          </div>
          <div class="body-medium tinted ellipsis">${category.name}</div>
          <${FittingText} class="title-medium" text=${formatMoney(total)} />
        </button>`)}
    </div>
    ${rest.length > 0 && html`<${RestCard} rest=${rest} />`}`;
}

function RestCard({ rest }) {
  const [expanded, setExpanded] = useState(false);
  return html`
    <section class="card rest">
      <button class="rest-toggle" aria-expanded=${expanded} onClick=${() => setExpanded(!expanded)}>
        <span class="rest-title">
          <span class="title-small">${rest.length} danh mục khác</span>
          <span class="body-medium secondary">${formatMoney(rest.reduce((sum, item) => sum + item.total, 0))}</span>
        </span>
        <span class=${`badges ${expanded ? 'hidden' : ''}`}>
          ${rest.slice(0, 3).map(({ category }) => html`<${CategoryBadge} category=${category} size=${36} />`)}
        </span>
        <span class=${`chevron ${expanded ? 'up' : ''}`}><${Icon} name="next" /></span>
      </button>
      <div class=${`rest-body ${expanded ? 'open' : ''}`} aria-hidden=${!expanded}><div>${rest.map(({ category, total, share }) => html`
        <div class=${`rest-row color-${category.color}`}>
          <${CategoryBadge} category=${category} size=${40} />
          <div class="rest-detail">
            <div class="rest-line">
              <span class="body-medium ellipsis">${category.name}</span>
              <span class="title-small">${formatMoney(total)}</span>
              <span class="body-medium secondary rest-percent">${roundPercent(share)}</span>
            </div>
            <span class="rest-bar" style=${{ width: `${Math.max(2, (share / rest[0].share) * 100)}%` }} />
          </div>
        </div>`)}</div></div>
    </section>`;
}

const barLabel = {
  day: (date) => shortWeekday(date),
  week: (date) => dayMonth(date),
  month: (date) => `Th${dateParts(date).month}`,
};

function TrendCard({ stats, onSelect }) {
  const { period, range, bars } = stats;
  return html`
    <section class="card chart-card">
      <h2 class="title-medium">Chi theo ${periodLabel(period)}</h2>
      <p class="body-medium secondary">${periodTitle(period, range, today())}: ${formatMoney(stats.total)}</p>
      ${period !== 'day' && html`
        <p class="body-medium secondary">Trung bình ${formatMoney(stats.averagePerDay)} mỗi ngày</p>`}
      <${BarChart} key=${period}
        bars=${bars.map((bar) => ({
          value: bar.total,
          label: barLabel[period](bar.range.start),
          description: periodTitle(period, bar.range, today()),
        }))}
        selected=${bars.findIndex((bar) => bar.range.start === range.start)}
        onSelect=${(index) => onSelect(bars[index].range.start)} />
    </section>`;
}

function DailyCard({ stats }) {
  const [selected, setSelected] = useState(null);
  const day = stats.dailyBars[selected];
  return html`
    <section class="card chart-card">
      <h2 class="title-medium">Chi từng ngày</h2>
      <p class="body-medium secondary">
        ${day ? `${fullDate(day.date)}: ${formatMoney(day.total)}` : 'Chạm vào một cột để xem số tiền'}
      </p>
      <${BarChart}
        bars=${stats.dailyBars.map(({ date, total }) => ({
          value: total,
          label: stats.period === 'week' ? shortWeekday(date) : dateParts(date).day,
          description: fullDate(date),
        }))}
        selected=${selected}
        onSelect=${(index) => setSelected(selected === index ? null : index)} />
    </section>`;
}
