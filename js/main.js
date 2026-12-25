import { html, render } from '../vendor/preact-htm.js';
import { Database } from './data/database.js';
import { Repository } from './data/repository.js';
import { App } from './ui/app.js';
import { Updates } from './updates.js';

/** Chiều cao bàn phím chữ, để nút Lưu và hộp thoại không bị che. */
function trackKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  viewport.addEventListener('resize', () => {
    const covered = window.innerHeight - viewport.height;
    document.documentElement.style.setProperty('--keyboard', `${covered > 100 ? covered : 0}px`);
  });
}

async function start() {
  const root = document.getElementById('app');
  const repository = new Repository(new Database());
  const updates = new Updates();
  updates.start().catch(console.error);
  try {
    await repository.load();
  } catch (error) {
    console.error(error);
    render(html`
      <p class="load-error">
        Không mở được số liệu trên máy này. Hãy đóng hẳn ứng dụng rồi mở lại.
        Nếu đang duyệt web riêng tư, hãy mở bằng cửa sổ thường.
      </p>`, root);
    return;
  }
  trackKeyboard();
  render(html`<${App} repository=${repository} updates=${updates} />`, root);
  // Xin trình duyệt không tự xóa số liệu khi máy sắp hết bộ nhớ.
  navigator.storage?.persist?.().catch(console.error);
}

start();
