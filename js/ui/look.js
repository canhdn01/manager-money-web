import { readLook, saveLook } from '../data/settings.js';
import { reducedMotion } from './motion.js';

export const LOOKS = { blue: 'Xanh', pink: 'Hồng nhạt' };
const PINK_BAR = '#FFEAF1';
const root = document.documentElement;
const listeners = new Set();
let look = 'blue';

function apply() {
  root.classList.toggle('pink', look === 'pink');
  // iPhone trước iOS 26 và Android lấy màu thanh trạng thái từ các thẻ này; bản mới hơn xem top-edge.js.
  document.querySelectorAll('meta[name=theme-color]').forEach((meta) => {
    meta.dataset.blue ??= meta.content;
    meta.content = look === 'pink' ? PINK_BAR : meta.dataset.blue;
  });
}

export function startLook() {
  const saved = readLook();
  if (Object.hasOwn(LOOKS, saved ?? '')) look = saved;
  apply();
}

export const currentLook = () => look;

/** Trả về hàm hủy đăng ký. */
export function onLook(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Giao diện mới lan ra thành vòng tròn từ chỗ vừa chạm. */
export function setLook(next, event) {
  if (next === look) return;
  look = next;
  saveLook(next);
  const tell = () => listeners.forEach((listener) => listener());
  const change = () => {
    apply();
    tell();
    // Chờ Preact vẽ xong rồi trình duyệt mới chụp giao diện mới.
    return new Promise((resolve) => { setTimeout(resolve, 30); });
  };
  if (!document.startViewTransition || reducedMotion()) {
    change();
    return;
  }
  const box = event.currentTarget.getBoundingClientRect();
  const x = event.clientX || box.left + box.width / 2;
  const y = event.clientY || box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const transition = document.startViewTransition(change);
  // Báo thêm lần nữa khi chuyển xong: iPhone không lấy màu thanh trạng thái giữa lúc đang chuyển.
  transition.finished.then(tell).catch(() => {});
  transition.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 620, easing: 'cubic-bezier(.45,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
    );
  }).catch(() => {});
}
