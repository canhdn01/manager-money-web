import { html } from '../../vendor/preact-htm.js';

const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent);
const isInstalled = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

/** Safari và ứng dụng trên màn hình chính giữ số liệu riêng, nên nhắc cài trước khi nhập. */
export const InstallHint = () => isIos && !isInstalled && html`
  <section class="notice install">
    <h2 class="title-small">Thêm vào màn hình chính trước khi nhập số liệu</h2>
    <p class="body-medium">
      Trong Safari, bấm nút Chia sẻ (có thể nằm trong nút •••), rồi chọn "Thêm vào MH chính".
      Số liệu nhập ở đây sẽ không tự chuyển sang ứng dụng đã thêm.
    </p>
  </section>`;
