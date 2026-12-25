import { html, useState } from '../../vendor/preact-htm.js';
import { formatMoney, formatPercent, monthTitle, roundPercent } from '../domain/format.js';
import { shareOf } from '../domain/jar.js';
import { sumAmounts } from '../domain/stats.js';
import { AmountField, Dialog, ErrorText, ExpenseRow, Icon, PeriodSwitcher, useViewModel } from './components.js';
import { burstCoins, reducedMotion } from './motion.js';
import { MoneyPouch } from './pouch.js';

export function JarsScreen({ viewModel, open }) {
  const { month } = useViewModel(viewModel);
  const { summary } = viewModel;
  const [editingIncome, setEditingIncome] = useState(false);
  return html`
    <${PeriodSwitcher} title=${monthTitle(month)} viewModel=${viewModel} />
    <${IncomeCard} summary=${summary} onEdit=${() => setEditingIncome(true)} />
    ${summary.jars.map((jar) => html`
      <${JarCard} key=${jar.id} jar=${jar} income=${summary.income} onClick=${() => open('jar', { id: jar.id, month })} />`)}
    <button class="add-jar label-large" onClick=${() => open('jar', { month })}><${Icon} name="add" />Tạo hũ mới</button>
    ${summary.unassigned.length > 0 && html`
      <section class="rows">
        <div class="row-header">
          <h2 class="title-small">Chưa chọn hũ</h2>
          <span class="body-medium secondary">${formatMoney(sumAmounts(summary.unassigned))}</span>
        </div>
        <p class="row-hint body-medium secondary">Chạm vào khoản chi để chọn hũ</p>
        ${summary.unassigned.map((expense) => html`
          <${ExpenseRow} key=${expense.id} expense=${expense} category=${viewModel.category(expense.categoryId)}
            onClick=${() => open('expense', { id: expense.id })} />`)}
      </section>`}
    ${editingIncome && html`
      <${IncomeDialog} viewModel=${viewModel} summary=${summary} onClose=${() => setEditingIncome(false)} />`}`;
}

function IncomeCard({ summary, onEdit }) {
  const { income, spent } = summary;
  if (income === 0) {
    return html`
      <section class="card income">
        <${MoneyPouch} fraction=${0} size=${176} />
        <p class="body-medium">Nhập thu nhập để biết bạn đã chi bao nhiêu phần trăm cho từng hũ.</p>
        <button class="button title-small" onClick=${onEdit}>Nhập thu nhập tháng</button>
      </section>`;
  }
  const note = sharingNote(summary);
  return html`
    <section class="card income">
      <button class="big-pouch" aria-label="Lắc túi tiền" onClick=${shakePouch}>
        <${MoneyPouch} fraction=${spent / income} size=${176} label=${roundPercent(spent / income)} />
      </button>
      <p class="title-large">Đã chi ${formatMoney(spent)}</p>
      <p class="body-medium secondary">trên thu nhập ${formatMoney(income)}</p>
      ${note && html`<p class="body-medium secondary">${note}</p>`}
      <button class="button tonal title-small" onClick=${onEdit}>Sửa thu nhập</button>
    </section>`;
}

function shakePouch({ currentTarget: button }) {
  if (reducedMotion()) return;
  button.firstElementChild.animate([
    { transform: 'none' },
    { transform: 'scale(1.12, .84)', offset: 0.16 },
    { transform: 'scale(.9, 1.14) rotate(-7deg)', offset: 0.34 },
    { transform: 'scale(1.05, .95) rotate(6deg)', offset: 0.54 },
    { transform: 'rotate(-3deg)', offset: 0.76 },
    { transform: 'none' },
  ], { duration: 720, easing: 'ease-out' });
  setTimeout(() => burstCoins(button.closest('.app-layer'), button), 150);
}

/** null khi đã chia đúng 100% thu nhập. */
function sharingNote({ income, sharedTotal }) {
  const percent = formatPercent(Math.abs(1 - sharedTotal));
  const amount = formatMoney(shareOf(income, Math.abs(1 - sharedTotal)));
  if (percent === '0') return null;
  return sharedTotal < 1
    ? `Còn ${amount} (${percent}%) chưa chia vào hũ`
    : `Các hũ đang vượt thu nhập ${amount} (${percent}%)`;
}

function JarCard({ jar, income, onClick }) {
  const { planned, spent, isSaving } = jar;
  const share = jar.share ?? 0;
  const fill = isSaving ? Number(planned > 0) : planned > 0 ? spent / planned : 0;
  const percent = isSaving ? `${formatPercent(share)}%` : income > 0 ? roundPercent(spent / income) : '–';
  return html`
    <button class=${`jar color-${jar.color}`} onClick=${onClick}>
      <${MoneyPouch} fraction=${fill} size=${64} />
      <span class="jar-text">
        <span class="title-medium ellipsis">${jar.name}</span>
        ${jarLines(jar, share, income).map((line) => html`<span class="body-small tinted">${line}</span>`)}
      </span>
      <span class="jar-percent tinted">
        <span class="title-large">${percent}</span>
        <span class="label-small">thu nhập</span>
      </span>
    </button>`;
}

function jarLines({ planned, spent, isSaving }, share, income) {
  const limit = `${formatPercent(share)}%`;
  if (isSaving) return [income ? `Để dành ${formatMoney(planned)}` : `Để dành ${limit} thu nhập`];
  const spentLine = `Đã chi ${formatMoney(spent)}`;
  if (!income) return [spentLine, `Mức chi ${limit} thu nhập`];
  return [spentLine, `${spent > planned ? 'Vượt' : 'Còn'} ${formatMoney(Math.abs(planned - spent))} (mức ${limit})`];
}

function IncomeDialog({ viewModel, summary, onClose }) {
  const [digits, setDigits] = useState(summary.income > 0 ? String(summary.income) : '');
  const [error, setError] = useState(null);
  const save = async () => {
    try {
      await viewModel.saveIncome(Number(digits));
      onClose();
    } catch (cause) {
      console.error(cause);
      setError('Chưa lưu được, bạn thử lại nhé.');
    }
  };
  return html`
    <${Dialog} title="Tổng thu nhập" onDismiss=${onClose} actions=${[
      { label: 'Hủy', onClick: onClose },
      { label: 'Lưu', onClick: save, disabled: !digits },
    ]}>
      <${AmountField} label="Thu nhập một tháng" digits=${digits} onDigits=${setDigits} />
      <p>Áp dụng từ ${monthTitle(summary.month).toLowerCase()}, các tháng sau tự lấy số này đến khi bạn sửa.</p>
      <${ErrorText} text=${error} />
    <//>`;
}
