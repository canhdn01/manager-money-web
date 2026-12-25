import { html, useRef } from '../../vendor/preact-htm.js';
import { shortDate } from '../domain/format.js';
import { isDate, today } from '../domain/period.js';
import { Dialog, EditHeader, useViewModel } from './components.js';

/** Trên iPhone, bảng chia sẻ cho phép chọn "Lưu vào Tệp"; máy khác thì tải tệp xuống. */
async function saveFile(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error.name === 'AbortError') return false;
      throw error;
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  return true;
}

export function BackupScreen({ viewModel, close }) {
  const state = useViewModel(viewModel);
  const fileInput = useRef(null);
  return html`
    <${EditHeader} onClose=${() => close()}><h1 class="title-medium">Sao lưu và khôi phục</h1><//>
    <div class="form">
      <section class="card backup-card">
        <h2 class="title-medium">Sao lưu</h2>
        <p class="body-medium secondary">
          Số liệu chỉ nằm trên máy này. Xóa ứng dụng hoặc đổi máy là mất, nên hãy thỉnh thoảng lưu một tệp vào iCloud Drive.
        </p>
        <p class="body-medium">
          ${state.lastBackup ? `Sao lưu gần nhất: ${shortDate(state.lastBackup, today())}` : 'Chưa sao lưu lần nào.'}
        </p>
        <button class="button title-small" onClick=${() => viewModel.backUp(saveFile)}>Tạo tệp sao lưu</button>
      </section>
      <section class="card backup-card">
        <h2 class="title-medium">Khôi phục</h2>
        <p class="body-medium secondary">Chọn tệp sao lưu đã lưu trước đó. Tệp sẽ thay toàn bộ số liệu đang có trên máy này.</p>
        <button class="button tonal title-small" disabled=${state.busy} onClick=${() => fileInput.current.click()}>Chọn tệp sao lưu</button>
        <input type="file" accept=".json,application/json" hidden ref=${fileInput}
          onChange=${(event) => {
            const [file] = event.target.files;
            event.target.value = '';
            if (file) viewModel.choose(file);
          }} />
      </section>
      ${state.message && html`<p class=${`body-medium ${state.isError ? 'error' : ''}`} role="status">${state.message}</p>`}
    </div>
    ${state.pending && html`
      <${Dialog} title="Thay số liệu hiện tại?" onDismiss=${() => viewModel.cancelRestore()} actions=${[
        { label: 'Hủy', onClick: () => viewModel.cancelRestore() },
        { label: 'Khôi phục', danger: true, onClick: () => viewModel.restore() },
      ]}>${describe(state.pending)}<//>`}`;
}

function describe({ createdAt, data }) {
  const date = createdAt ? today(new Date(createdAt)) : '';
  const from = isDate(date) ? ` ngày ${date.split('-').reverse().join('/')}` : '';
  return `Bản sao lưu${from} có ${data.expenses.length} khoản chi. Số liệu đang có trên máy này sẽ bị xóa.`;
}
