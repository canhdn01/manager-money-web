import { html, useState } from '../../vendor/preact-htm.js';
import { MAX_NAME_LENGTH, iconGroups } from '../domain/category.js';
import {
  CategoryBadge, CategoryImage, ColorPicker, DeleteDialog, EditHeader, ErrorText, TextField, useViewModel,
} from './components.js';

export function EditCategoryScreen({ viewModel }) {
  const state = useViewModel(viewModel);
  const [confirming, setConfirming] = useState(false);
  return html`
    <${EditHeader} onClose=${() => viewModel.close()} deleteLabel="Xóa danh mục"
      onDelete=${viewModel.canDelete ? () => setConfirming(true) : null}>
      <h1 class="title-medium">${viewModel.isNew ? 'Thêm danh mục' : 'Sửa danh mục'}</h1>
    <//>
    <div class="form">
      <div class="form-image"><${CategoryBadge} category=${state} size=${88} /></div>
      <${TextField} label="Tên danh mục" value=${state.name} maxLength=${MAX_NAME_LENGTH}
        onValue=${(name) => viewModel.setName(name)} error=${viewModel.nameTaken && 'Đã có danh mục tên này'} />
      <h2 class="title-small">Màu</h2>
      <${ColorPicker} selected=${state.color} onColor=${(color) => viewModel.setColor(color)} />
      <h2 class="title-small">Biểu tượng</h2>
      <div class=${`color-${state.color}`} role="radiogroup" aria-label="Biểu tượng">
        ${iconGroups.map((group) => html`
          <h3 class="label-medium secondary">${group.title}</h3>
          <div class="icon-picker">
            ${group.icons.map(({ name, label }) => html`
              <button role="radio" aria-checked=${name === state.icon} onClick=${() => viewModel.setIcon(name)}>
                <${CategoryImage} icon=${name} size=${34} label=${label} />
              </button>`)}
          </div>`)}
      </div>
    </div>
    <footer class="form-footer">
      <${ErrorText} text=${state.error} />
      <button class="button save title-medium" disabled=${!viewModel.canSave} onClick=${() => viewModel.save()}>Lưu danh mục</button>
    </footer>
    ${confirming && html`
      <${DeleteDialog} title="Xóa danh mục này?" onDelete=${() => viewModel.delete()} onDismiss=${() => setConfirming(false)}>
        ${viewModel.expenseCount === 0
          ? 'Danh mục này chưa có khoản chi nào.'
          : `${viewModel.expenseCount} khoản chi sẽ được chuyển sang "${viewModel.fallbackName}".`}
      <//>`}`;
}
