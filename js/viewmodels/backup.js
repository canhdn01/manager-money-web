import { createBackup, readBackup } from '../domain/backup.js';
import { today } from '../domain/period.js';
import { ViewModel } from './view-model.js';

const LAST_BACKUP = 'last-backup';

export class BackupViewModel extends ViewModel {
  #repository;

  constructor(repository) {
    super({ busy: false, message: null, isError: false, pending: null, lastBackup: localStorage.getItem(LAST_BACKUP) });
    this.#repository = repository;
  }

  /** `saveFile` trả về false khi người dùng đóng bảng chia sẻ mà không lưu. */
  async backUp(saveFile) {
    const file = new File(
      [createBackup(this.#repository.exportAll())],
      `manager-money-${today()}.json`,
      { type: 'application/json' },
    );
    try {
      if (!(await saveFile(file))) return;
    } catch (error) {
      console.error(error);
      this.update({ message: 'Chưa tạo được tệp sao lưu, bạn thử lại nhé.', isError: true });
      return;
    }
    localStorage.setItem(LAST_BACKUP, today());
    this.update({ lastBackup: today(), message: null });
  }

  /** Chỉ đọc và kiểm tra tệp; dữ liệu được thay khi gọi `restore`. */
  async choose(file) {
    try {
      this.update({ pending: readBackup(await file.text()), message: null });
    } catch (error) {
      console.error(error);
      this.update({ message: error.message, isError: true });
    }
  }

  cancelRestore() {
    this.update({ pending: null });
  }

  async restore() {
    const { pending } = this.state;
    if (!pending || this.state.busy) return;
    this.update({ pending: null, busy: true });
    try {
      await this.#repository.replaceAll(pending.data);
      this.update({ busy: false, message: `Đã khôi phục ${pending.data.expenses.length} khoản chi.`, isError: false });
    } catch (error) {
      console.error(error);
      this.update({ busy: false, message: 'Chưa khôi phục được. Dữ liệu cũ vẫn còn nguyên.', isError: true });
    }
  }
}
