/**
 * Bản mới được tải sẵn trong nền và chỉ thay bản đang chạy khi người dùng đồng ý,
 * để màn hình đang nhập dở không bị tải lại.
 */
export class Updates {
  #waiting = null;
  #listeners = new Set();

  get ready() {
    return this.#waiting !== null;
  }

  subscribe(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  async start() {
    if (!('serviceWorker' in navigator)) return;
    const registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    const check = () => {
      // Lần cài đầu tiên chưa có bản nào đang chạy nên không phải là bản cập nhật.
      if (!registration.waiting || !navigator.serviceWorker.controller) return;
      this.#waiting = registration.waiting;
      this.#listeners.forEach((listener) => listener());
    };
    registration.addEventListener('updatefound', () => {
      registration.installing?.addEventListener('statechange', check);
    });
    check();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration.update().catch(() => {});
    });
  }

  apply() {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    this.#waiting.postMessage('activate');
  }
}
