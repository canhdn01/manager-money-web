import { html } from '../../vendor/preact-htm.js';
import { CategoryBadge, Icon, useViewModel } from './components.js';

export function CategoriesScreen({ viewModel, open }) {
  useViewModel(viewModel);
  return html`
    <h1 class="page-title headline-small">Danh mục chi tiêu</h1>
    <section class="rows">
      ${viewModel.categories.map((category) => html`
        <button class="pill-row" key=${category.id} onClick=${() => open('category', { id: category.id })}>
          <${CategoryBadge} category=${category} />
          <span class="pill-text label-large ellipsis">${category.name}</span>
          <span class="secondary"><${Icon} name="next" /></span>
        </button>`)}
      <button class="pill-row tonal" onClick=${() => open('category')}>
        <span class="badge pill-icon"><${Icon} name="add" /></span>
        <span class="pill-text label-large">Thêm danh mục</span>
      </button>
    </section>
    <section class="rows">
      <div class="row-header"><h2 class="title-small">Dữ liệu</h2></div>
      <button class="pill-row" onClick=${() => open('backup')}>
        <span class="badge pill-icon"><${Icon} name="save" /></span>
        <span class="pill-text label-large">Sao lưu và khôi phục</span>
        <span class="secondary"><${Icon} name="next" /></span>
      </button>
    </section>`;
}
