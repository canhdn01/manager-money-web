import { html } from '../../vendor/preact-htm.js';
import { APP_VERSION } from '../version.js';
import { Icon, useViewModel } from './components.js';
import { LOOKS, currentLook } from './look.js';

const SettingRow = ({ icon, label, value, onClick }) => html`
  <button class="pill-row" onClick=${onClick}>
    <span class="badge setting-icon"><${Icon} name=${icon} /></span>
    <span class="pill-text label-large">${label}</span>
    <span class="body-medium secondary">${value}</span>
    <span class="secondary"><${Icon} name="next" /></span>
  </button>`;

export function SettingsScreen({ viewModel, open }) {
  useViewModel(viewModel);
  return html`
    <h1 class="page-title headline-small">Cài đặt</h1>
    <section class="rows">
      <${SettingRow} icon="categories" label="Danh mục" value=${`${viewModel.categories.length} mục`}
        onClick=${() => open('categories')} />
      <${SettingRow} icon="palette" label="Giao diện" value=${LOOKS[currentLook()]} onClick=${() => open('appearance')} />
      <${SettingRow} icon="save" label="Sao lưu và khôi phục" onClick=${() => open('backup')} />
      <div class="pill-row">
        <span class="badge setting-icon"><${Icon} name="info" /></span>
        <span class="pill-text label-large">Phiên bản</span>
        <span class="body-medium secondary version">${APP_VERSION}</span>
      </div>
    </section>`;
}
