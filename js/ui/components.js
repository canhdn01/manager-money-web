import { html, useEffect, useLayoutEffect, useRef, useState } from '../../vendor/preact-htm.js';
import { COLOR_NAMES } from '../domain/category.js';
import { cleanDigits, formatMoney, groupDigits } from '../domain/format.js';
import { useCountUp } from './motion.js';

/** Vẽ lại khi trạng thái của `viewModel` đổi. */
export function useViewModel(viewModel) {
  const [, redraw] = useState(0);
  useEffect(() => viewModel.subscribe(() => redraw((count) => count + 1)), [viewModel]);
  return viewModel.state;
}

const ICONS = {
  add: 'M12 5v14M5 12h14',
  backspace: 'M20 6a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-11l-5-5a1.5 1.5 0 0 1 0-2l5-5zM12 10l4 4m0-4l-4 4',
  calendar: 'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2zM16 3v4M8 3v4M4 11h16',
  categories: 'M4 4h6v6h-6zM14 4h6v6h-6zM4 14h6v6h-6zM14 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  check: 'M5 12l5 5l10-10',
  close: 'M18 6l-12 12M6 6l12 12',
  palette: 'M12 21a9 9 0 0 1 0-18c5 0 9 3.6 9 8c0 1-.5 2-1.300 2.800c-.8.8-2 1.200-3.200 1.200h-2.500a2 2 0 0 0-1 3.750a1.300 1.300 0 0 1-1 2.250M7.500 10.500v.01M12 7.500v.01M16.500 10.500v.01',
  delete: 'M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7v-3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3',
  expenses: 'M9 6h11M9 12h11M9 18h11M5 6v.01M5 12v.01M5 18v.01',
  jars: 'M9 8l-2-4c1.7-1 3.3.5 5-.5c1.700 1 3.3-.5 5 .5l-2 4M8 8h8M9 8c-3.5 2-5 5-5 8c0 3 2 5 5 5h6c3 0 5-2 5-5c0-3-1.500-6-5-8M10 15a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  info: 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0M12 9h.01M11 12h1v4h1',
  next: 'M9 6l6 6l-6 6',
  previous: 'M15 6l-6 6l6 6',
  save: 'M12 15v-12M8 7l4-4l4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7',
  settings: 'M10.325 4.317c.426-1.756 2.924-1.756 3.350 0a1.724 1.724 0 0 0 2.573 1.066c1.543-.940 3.310.826 2.370 2.370a1.724 1.724 0 0 0 1.065 2.572c1.756.426 1.756 2.924 0 3.350a1.724 1.724 0 0 0-1.066 2.573c.940 1.543-.826 3.310-2.370 2.370a1.724 1.724 0 0 0-2.572 1.065c-.426 1.756-2.924 1.756-3.350 0a1.724 1.724 0 0 0-2.573-1.066c-1.543.940-3.310-.826-2.370-2.370a1.724 1.724 0 0 0-1.065-2.572c-1.756-.426-1.756-2.924 0-3.350a1.724 1.724 0 0 0 1.066-2.573c-.940-1.543.826-3.310 2.370-2.370c1 .608 2.296.070 2.572-1.065zM9 12a3 3 0 1 0 6 0a3 3 0 0 0-6 0',
  stats: 'M10 3.2a9 9 0 1 0 10.8 10.8a1 1 0 0 0-1-1h-3.8a4.1 4.1 0 1 1-5-5v-4a.9.9 0 0 0-1-.8M15 3.5a9 9 0 0 1 5.5 5.5h-4.500a9 9 0 0 0-1-1z',
};

export const Icon = ({ name, size = 24 }) => html`
  <svg class="icon" width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true"><path d=${ICONS[name]} /></svg>`;

export const RoundButton = ({ icon, label, onClick, disabled }) => html`
  <button class="round-button" aria-label=${label} onClick=${onClick} disabled=${disabled}><${Icon} name=${icon} /></button>`;

export const PeriodSwitcher = ({ title, viewModel }) => html`
  <header class="header">
    <${RoundButton} icon="previous" label="Kỳ trước" onClick=${() => viewModel.step(-1)} />
    <h1 class="title-medium">${title}</h1>
    <${RoundButton} icon="next" label="Kỳ sau" onClick=${() => viewModel.step(1)} disabled=${!viewModel.canGoNext} />
  </header>`;

/** Đầu màn hình thêm hoặc sửa; nút xóa chỉ hiện khi có `onDelete`. */
export const EditHeader = ({ onClose, onDelete, deleteLabel, children }) => html`
  <header class="header edit-header">
    <${RoundButton} icon="close" label="Đóng" onClick=${onClose} />
    ${children}
    ${onDelete
      ? html`<${RoundButton} icon="delete" label=${deleteLabel} onClick=${onDelete} />`
      : html`<span class="round-space" />`}
  </header>`;

export const CategoryImage = ({ icon, size, label = '' }) => html`
  <img src=${`images/${icon}.webp`} width=${size} height=${size} alt=${label} draggable=${false} />`;

/** Biểu tượng danh mục trên nền tròn cùng tông màu. */
export const CategoryBadge = ({ category, size = 46 }) => html`
  <span class=${`badge color-${category.color}`} style=${{ width: size, height: size }}>
    <${CategoryImage} icon=${category.icon} size=${Math.round(size * 0.64)} />
  </span>`;

/** Một dòng chữ tự thu nhỏ để số tiền dài không bị cắt. */
export function FittingText({ text, class: className }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const element = ref.current;
    const fit = () => {
      element.style.fontSize = '';
      const size = parseFloat(getComputedStyle(element).fontSize);
      const ratio = element.clientWidth / element.scrollWidth;
      if (ratio < 1) element.style.fontSize = `${Math.max(10, Math.floor(size * ratio * 10) / 10)}px`;
    };
    fit();
    document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [text, className]);
  return html`<div class=${`fitting ${className}`} ref=${ref}>${text}</div>`;
}

/** Số tiền chạy đến giá trị mới. */
export const CountingMoney = ({ value, class: className }) => html`
  <${FittingText} class=${`counting ${className}`} text=${formatMoney(useCountUp(value))} />`;

/** Ghi chú là dòng chính nếu có, vì nó cho biết đã chi vào việc gì cụ thể hơn danh mục. */
export const ExpenseRow = ({ expense, category, onClick, fresh }) => html`
  <button class=${`pill-row ${fresh ? 'fresh' : ''}`} onClick=${onClick}>
    <${CategoryBadge} category=${category} />
    <span class="pill-text">
      <span class="label-large ellipsis">${expense.note || category.name}</span>
      ${expense.note && html`<span class="body-small secondary ellipsis">${category.name}</span>`}
    </span>
    <span class="title-small">${formatMoney(expense.amount)}</span>
  </button>`;

export const ColorPicker = ({ selected, onColor }) => html`
  <div class="color-picker" role="radiogroup" aria-label="Màu">
    ${COLOR_NAMES.map((name, color) => html`
      <button class=${`color-choice color-${color}`} role="radio" aria-checked=${color === selected}
        aria-label=${`Màu ${name}`} onClick=${() => onColor(color)}><span /></button>`)}
  </div>`;

const blurOnEnter = (event) => {
  if (event.key === 'Enter') event.target.blur();
};

/** Ô nhập có nhãn; `format` chuyển chữ vừa gõ thành chữ được phép hiện trong ô. */
export function TextField({ label, value, onValue, suffix, error, inputMode, autoCapitalize = 'sentences', maxLength }) {
  return html`
    <label class=${`field ${error ? 'field-error' : ''}`}>
      <span class="field-label">${label}</span>
      <span class="field-box">
        <input type="text" value=${value} inputmode=${inputMode} autocapitalize=${autoCapitalize} maxlength=${maxLength}
          autocomplete="off" enterkeyhint="done" onKeyDown=${blurOnEnter}
          onInput=${(event) => {
            onValue(event.target.value, event.target);
          }} />
        ${suffix && html`<span class="secondary">${suffix}</span>`}
      </span>
      ${typeof error === 'string' && html`<span class="field-message">${error}</span>`}
    </label>`;
}

/** Ô nhập số tiền: dấu chấm ngăn cách được thêm khi hiển thị, con trỏ giữ nguyên chỗ đang sửa. */
export const AmountField = ({ digits, onDigits, label }) => html`
  <${TextField} label=${label} suffix="₫" inputMode="numeric" value=${groupDigits(digits)}
    onValue=${(text, input) => {
      const digitsAfter = text.slice(input.selectionStart).replace(/\D/g, '').length;
      const next = cleanDigits(text);
      const grouped = groupDigits(next);
      input.value = grouped;
      let caret = grouped.length;
      for (let left = digitsAfter; left > 0 && caret > 0; caret -= 1) {
        if (grouped[caret - 1] !== '.') left -= 1;
      }
      // Đứng trước dấu chấm, để phím xóa luôn xóa một chữ số.
      if (grouped[caret - 1] === '.') caret -= 1;
      input.setSelectionRange(caret, caret);
      onDigits(next);
    }} />`;

/** `actions` là danh sách { label, onClick, danger, disabled }, nút chính ở cuối. */
export function Dialog({ title, onDismiss, actions, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => ref.current.focus(), []);
  return html`
    <div class="scrim" onClick=${(event) => event.target === event.currentTarget && onDismiss()}>
      <div class="dialog" role="alertdialog" aria-modal="true" aria-label=${title} tabindex="-1" ref=${ref}
        onKeyDown=${(event) => event.key === 'Escape' && onDismiss()}>
        <h2 class="headline-small">${title}</h2>
        <div class="dialog-body body-medium">${children}</div>
        <div class="dialog-actions">
          ${actions.map((action) => html`
            <button class=${`text-button ${action.danger ? 'danger' : ''}`} disabled=${action.disabled}
              onClick=${action.onClick}>${action.label}</button>`)}
        </div>
      </div>
    </div>`;
}

export const DeleteDialog = ({ title, onDelete, onDismiss, children }) => html`
  <${Dialog} title=${title} onDismiss=${onDismiss} actions=${[
    { label: 'Hủy', onClick: onDismiss },
    { label: 'Xóa', danger: true, onClick: () => { onDismiss(); onDelete(); } },
  ]}>${children}<//>`;

export const ErrorText = ({ text }) => text && html`<p class="error body-medium" role="alert">${text}</p>`;
