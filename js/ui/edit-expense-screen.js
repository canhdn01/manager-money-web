import { html, useEffect, useRef, useState } from '../../vendor/preact-htm.js';
import { groupDigits, shortDate, suggestAmounts } from '../domain/format.js';
import { today } from '../domain/period.js';
import {
  CategoryBadge, DeleteDialog, EditHeader, ErrorText, FittingText, Icon, useViewModel,
} from './components.js';
import { reducedMotion } from './motion.js';
import { MoneyPouch } from './pouch.js';

/** Ngày, số tiền và ghi chú ở trên, bàn phím ở dưới; chỉ lưới danh mục ở giữa mới cuộn. */
export function EditExpenseScreen({ viewModel, open }) {
  const state = useViewModel(viewModel);
  const [confirming, setConfirming] = useState(false);
  const [typingNote, setTypingNote] = useState(false);
  const amountRef = useRef(null);
  // Số tiền phồng nhẹ mỗi khi thêm hoặc bớt chữ số.
  useEffect(() => {
    if (state.digits && !reducedMotion()) {
      amountRef.current.animate([{ transform: 'scale(1.09)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' });
    }
  }, [state.digits]);
  return html`
    <${EditHeader} onClose=${() => viewModel.close()} deleteLabel="Xóa khoản chi"
      onDelete=${viewModel.isNew ? null : () => setConfirming(true)}>
      <${DatePill} date=${state.date} onDate=${(date) => viewModel.setDate(date)} />
    <//>
    <div class="amount-box" ref=${amountRef}>
      <${FittingText} class=${`amount ${state.digits ? '' : 'secondary'}`} text=${`${groupDigits(state.digits || '0')} ₫`} />
    </div>
    <div class="chips suggestions">
      ${suggestAmounts(state.digits).map((amount) => html`
        <button class="chip label-large" key=${amount} onClick=${() => viewModel.setAmount(amount)}>${groupDigits(String(amount))}</button>`)}
    </div>
    <input class="note" type="text" placeholder="Thêm ghi chú" aria-label="Ghi chú" value=${state.note}
      autocomplete="off" enterkeyhint="done"
      onInput=${(event) => viewModel.setNote(event.target.value)}
      onKeyDown=${(event) => event.key === 'Enter' && event.target.blur()}
      onFocus=${() => setTypingNote(true)} onBlur=${() => setTypingNote(false)} />
    ${viewModel.jars.length > 0 && html`<${JarPicker} viewModel=${viewModel} />`}
    <${CategoryGrid} viewModel=${viewModel} onNew=${() => open('category')} />
    <${ErrorText} text=${state.error} />
    ${!typingNote && html`<${Keypad} viewModel=${viewModel} />`}
    ${confirming && html`
      <${DeleteDialog} title="Xóa khoản chi này?" onDelete=${() => viewModel.delete()} onDismiss=${() => setConfirming(false)}>
        Bạn sẽ không khôi phục lại được.
      <//>`}`;
}

/** Ô chọn ngày của iPhone nằm trong suốt trên nút, nên chạm vào nút là mở lịch của máy. */
const DatePill = ({ date, onDate }) => html`
  <label class="date-pill title-small">
    <${Icon} name="calendar" size=${20} />
    ${shortDate(date, today())}
    <input type="date" aria-label="Ngày chi" value=${date} max=${today()} required
      onClick=${(event) => event.target.showPicker?.()}
      onChange=${(event) => {
        onDate(event.target.value);
      }} />
  </label>`;

function JarPicker({ viewModel }) {
  return html`
    <div class="chips jar-picker" role="group" aria-label="Hũ">
      <span class="title-small">Hũ</span>
      ${viewModel.jars.map((jar) => html`
        <button class="jar-chip label-large" key=${jar.id} aria-pressed=${jar.id === viewModel.state.jarId}
          onClick=${() => viewModel.setJar(jar.id)}>
          <${MoneyPouch} fraction=${1} size=${26} label="" still />${jar.name}
        </button>`)}
    </div>`;
}

function CategoryGrid({ viewModel, onNew }) {
  const selectedRef = useRef(null);
  const { categoryId } = viewModel.state;
  // Khi mở khoản chi cũ hoặc vừa tạo danh mục, mục đang chọn có thể nằm ngoài phần nhìn thấy.
  useEffect(() => selectedRef.current?.scrollIntoView({ block: 'nearest' }), [categoryId]);
  return html`
    <div class="category-grid" role="radiogroup" aria-label="Danh mục">
      ${viewModel.categories.map((category, index) => {
        const selected = category.id === categoryId;
        return html`
          <button class="category-cell label-small" key=${category.id} role="radio" aria-checked=${selected} style=${{ '--n': index }}
            ref=${selected ? selectedRef : null} onClick=${() => viewModel.setCategory(category.id)}>
            <${CategoryBadge} category=${category} size=${48} />
            <span class="ellipsis">${category.name}</span>
          </button>`;
      })}
      <button class="category-cell label-small new" key="new" style=${{ '--n': viewModel.categories.length }} onClick=${onNew}>
        <span class="badge"><${Icon} name="add" /></span>
        <span class="ellipsis">Thêm mục</span>
      </button>
    </div>`;
}

/** Nút Lưu nằm trong cột phải của bàn phím để không tốn thêm một hàng. */
function Keypad({ viewModel }) {
  const digitKey = (digits) => html`
    <button class="key title-large" onClick=${() => viewModel.typeDigits(digits)}>${digits}</button>`;
  return html`
    <div class="keypad">
      ${['1', '2', '3'].map(digitKey)}
      <button class="key" aria-label="Xóa một chữ số" onClick=${() => viewModel.eraseDigit()}><${Icon} name="backspace" /></button>
      ${['4', '5', '6'].map(digitKey)}
      <button class="button key-save title-medium" disabled=${!viewModel.canSave} onClick=${() => viewModel.save()}>Lưu</button>
      ${['7', '8', '9'].map(digitKey)}
      <button class="key title-large key-clear" aria-label="Xóa hết số tiền" onClick=${() => viewModel.update({ digits: '' })}>C</button>
      ${['0', '000'].map(digitKey)}
    </div>`;
}
