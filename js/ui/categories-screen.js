import { html } from '../../vendor/preact-htm.js';
import { CategoryBadge, EditHeader, Icon, useViewModel } from './components.js';

export function CategoriesScreen({ viewModel, open, close }) {
  useViewModel(viewModel);
  return html`
    <${EditHeader} onClose=${() => close()}><h1 class="title-medium">Danh mục chi tiêu</h1><//>
    <div class="form">
      <section class="rows">
        ${viewModel.categories.map((category) => html`
          <button class="pill-row" key=${category.id} onClick=${() => open('category', { id: category.id })}>
            <${CategoryBadge} category=${category} />
            <span class="pill-text label-large ellipsis">${category.name}</span>
            <span class="secondary"><${Icon} name="next" /></span>
          </button>`)}
        <button class="pill-row tonal" key="new" onClick=${() => open('category')}>
          <span class="badge pill-icon"><${Icon} name="add" /></span>
          <span class="pill-text label-large">Thêm danh mục</span>
        </button>
      </section>
    </div>`;
}
