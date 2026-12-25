import { FALLBACK_ID } from '../domain/category.js';
import { incomeIn, jarsIn, latestUpTo } from '../domain/jar.js';
import { inRange } from '../domain/period.js';
import { STORES } from './database.js';

/**
 * Giữ toàn bộ dữ liệu trong bộ nhớ để màn hình đọc ngay, và ghi mọi thay đổi xuống Database.
 * Bộ nhớ chỉ đổi sau khi ghi xong, nên màn hình không bao giờ hiện thứ chưa được lưu.
 */
export class Repository {
  #database;
  #data = null;
  #listeners = new Set();

  constructor(database) {
    this.#database = database;
  }

  async load() {
    this.#data = await this.#database.readAll();
    this.#listeners.forEach((listener) => listener());
  }

  /** Trả về hàm hủy đăng ký. */
  subscribe(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  async #write(action) {
    const result = await this.#database.write(action);
    await this.load();
    return result;
  }

  /** Dòng mới có id là 0 và được cơ sở dữ liệu cấp id. Trả về yêu cầu có kết quả là id. */
  #put(store, { id, ...row }) {
    return id ? store.put({ id, ...row }) : store.add(row);
  }

  // Khoản chi

  /** Mới nhất trước. */
  expensesIn(range) {
    return this.#data.expenses
      .filter((expense) => inRange(expense.date, range))
      .sort((a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1));
  }

  findExpense(id) {
    return this.#data.expenses.find((expense) => expense.id === id);
  }

  countExpenses(field, id) {
    return this.#data.expenses.filter((expense) => expense[field] === id).length;
  }

  /** Hũ của khoản chi gần nhất cùng danh mục, để chọn sẵn cho lần sau. */
  lastJarOf(categoryId) {
    return this.#data.expenses.findLast((expense) => expense.categoryId === categoryId)?.jarId ?? null;
  }

  saveExpense(expense) {
    return this.#write((store) => this.#put(store('expenses'), expense));
  }

  deleteExpense(id) {
    return this.#write((store) => store('expenses').delete(id));
  }

  // Danh mục

  /** Danh mục dự phòng luôn đứng cuối. */
  get categories() {
    const isFallback = (category) => category.id === FALLBACK_ID;
    return [...this.#data.categories.filter((c) => !isFallback(c)), ...this.#data.categories.filter(isFallback)];
  }

  saveCategory(category) {
    return this.#write((store) => this.#put(store('categories'), category));
  }

  /** Các khoản chi thuộc danh mục bị xóa được chuyển sang danh mục dự phòng. */
  deleteCategory(id) {
    if (id === FALLBACK_ID) throw new Error('Không xóa được danh mục dự phòng');
    return this.#write((store) => {
      this.#data.expenses
        .filter((expense) => expense.categoryId === id)
        .forEach((expense) => store('expenses').put({ ...expense, categoryId: FALLBACK_ID }));
      store('categories').delete(id);
    });
  }

  // Hũ và thu nhập

  /** Các hũ kèm tỉ lệ của `month`. */
  jars(month) {
    return jarsIn(this.#data.jars, this.#data.shares, month);
  }

  income(month) {
    return incomeIn(this.#data.incomes, month);
  }

  saveIncome(month, amount) {
    return this.#write((store) => store('incomes').put({ month, amount }));
  }

  /** Chỉ ghi tỉ lệ khi nó đổi, để tháng này vẫn theo tỉ lệ của các tháng trước. */
  saveJar({ share, ...jar }, month) {
    const current = latestUpTo(this.#data.shares.filter((row) => row.jarId === jar.id), month);
    return this.#write((store) => {
      const request = this.#put(store('jars'), jar);
      if (jar.id && current?.share !== share) store('shares').put({ jarId: jar.id, month, share });
      if (!jar.id) {
        request.onsuccess = () => store('shares').put({ jarId: request.result, month, share });
      }
      return request;
    });
  }

  /** Các khoản chi của hũ được giữ lại và trở về trạng thái chưa chọn hũ. */
  deleteJar(id) {
    return this.#write((store) => {
      this.#data.expenses
        .filter((expense) => expense.jarId === id)
        .forEach((expense) => store('expenses').put({ ...expense, jarId: null }));
      this.#data.shares
        .filter((row) => row.jarId === id)
        .forEach((row) => store('shares').delete([row.jarId, row.month]));
      store('jars').delete(id);
    });
  }

  // Sao lưu

  exportAll() {
    return this.#data;
  }

  /** Thay toàn bộ dữ liệu hiện có. */
  replaceAll(data) {
    return this.#write((store) => STORES.forEach((name) => {
      store(name).clear();
      data[name].forEach((row) => store(name).put(row));
    }));
  }
}
