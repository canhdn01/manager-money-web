/** Trạng thái của một màn hình; màn hình vẽ lại mỗi khi gọi `update`. */
export class ViewModel {
  #listeners = new Set();

  constructor(state) {
    this.state = state;
  }

  update(patch) {
    this.state = { ...this.state, ...patch };
    this.#listeners.forEach((listener) => listener());
  }

  subscribe(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }
}

/** Màn hình thêm hoặc sửa: lưu hoặc xóa xong thì đóng, lỗi thì ở lại và báo. */
export class EditViewModel extends ViewModel {
  constructor(state, onClose) {
    super({ busy: false, error: null, ...state });
    this.close = onClose;
  }

  /** `result` của `action` được chuyển cho màn hình phía sau. */
  async finishAfter(action) {
    if (this.state.busy) return;
    this.update({ busy: true, error: null });
    try {
      this.close(await action());
    } catch (error) {
      console.error(error);
      this.update({ busy: false, error: 'Chưa lưu được, bạn thử lại nhé. Kiểm tra xem iPhone còn trống bộ nhớ không.' });
    }
  }
}
