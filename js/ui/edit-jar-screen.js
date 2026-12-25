import { html, useState } from '../../vendor/preact-htm.js';
import { MAX_NAME_LENGTH } from '../domain/category.js';
import { formatMoney, formatPercent, monthTitle } from '../domain/format.js';
import { shareOf } from '../domain/jar.js';
import {
  AmountField, ColorPicker, DeleteDialog, EditHeader, ErrorText, TextField, useViewModel,
} from './components.js';
import { MoneyPouch } from './pouch.js';

export function EditJarScreen({ viewModel }) {
  const state = useViewModel(viewModel);
  const [confirming, setConfirming] = useState(false);
  return html`
    <${EditHeader} onClose=${() => viewModel.close()} deleteLabel="Xóa hũ"
      onDelete=${viewModel.isNew ? null : () => setConfirming(true)}>
      <h1 class="title-medium">${viewModel.isNew ? 'Tạo hũ' : 'Sửa hũ'}</h1>
    <//>
    <div class="form">
      <div class="form-image">
        <${MoneyPouch} fraction=${state.share ?? 0} size=${120}
          label=${state.share === null ? '₫' : `${formatPercent(state.share)}%`} />
      </div>
      <${TextField} label="Tên hũ" value=${state.name} maxLength=${MAX_NAME_LENGTH}
        onValue=${(name) => viewModel.setName(name)} error=${viewModel.nameTaken && 'Đã có hũ tên này'} />
      <${ShareFields} viewModel=${viewModel} />
      ${viewModel.isNew && html`
        <button class="switch-row" role="switch" aria-checked=${state.isSaving} onClick=${() => viewModel.setSaving(!state.isSaving)}>
          <span>
            <span class="title-small">Hũ để dành</span>
            <span class="body-medium secondary">Số tiền này được cất đi, không dùng cho khoản chi.</span>
          </span>
          <span class="switch" />
        </button>`}
      <h2 class="title-small">Màu</h2>
      <${ColorPicker} selected=${state.color} onColor=${(color) => viewModel.setColor(color)} />
    </div>
    <footer class="form-footer">
      <${ErrorText} text=${state.error} />
      <button class="button save title-medium" disabled=${!viewModel.canSave} onClick=${() => viewModel.save()}>Lưu hũ</button>
    </footer>
    ${confirming && html`
      <${DeleteDialog} title="Xóa hũ này?" onDelete=${() => viewModel.delete()} onDismiss=${() => setConfirming(false)}>
        ${viewModel.expenseCount === 0
          ? 'Hũ này chưa có khoản chi nào.'
          : `${viewModel.expenseCount} khoản chi vẫn được giữ và chuyển về "Chưa chọn hũ".`}
      <//>`}`;
}

/** Chưa có thu nhập thì không đổi được số tiền sang phần trăm, nên chỉ hiện ô phần trăm. */
function ShareFields({ viewModel }) {
  const { income, digits, percent, month } = viewModel.state;
  return html`
    <div class="field-row">
      ${income > 0 && html`
        <${AmountField} label="Số tiền mỗi tháng" digits=${digits} onDigits=${(value) => viewModel.setDigits(value)} />`}
      <${TextField} label="Tỉ lệ" suffix="%" inputMode="decimal" value=${percent} error=${viewModel.tooLarge}
        onValue=${(text, input) => {
          viewModel.setPercent(text);
          input.value = viewModel.state.percent;
        }} />
    </div>
    <div class="body-medium">
      <p class=${viewModel.shareLeft < -0.0005 ? 'error' : ''}>${leftText(income, viewModel.shareLeft)}</p>
      <p class="secondary">Áp dụng từ ${monthTitle(month).toLowerCase()} trở đi.</p>
    </div>`;
}

function leftText(income, shareLeft) {
  const percent = formatPercent(Math.abs(shareLeft));
  if (percent === '0') return 'Các hũ đã chia vừa đủ 100% thu nhập.';
  const amount = income > 0 ? ` (${formatMoney(shareOf(income, Math.abs(shareLeft)))})` : '';
  return shareLeft > 0
    ? `Còn ${percent}%${amount} thu nhập chưa chia.`
    : `Các hũ cộng lại vượt thu nhập ${percent}%${amount}.`;
}
