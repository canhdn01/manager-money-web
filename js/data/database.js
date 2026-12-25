import { defaultCategories } from '../domain/category.js';
import { defaultJars, defaultShares } from '../domain/jar.js';

const NAME = 'manager-money';
const VERSION = 1;
export const STORES = ['categories', 'jars', 'shares', 'incomes', 'expenses'];

const promisify = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

function createStores(db) {
  const autoId = { keyPath: 'id', autoIncrement: true };
  const categories = db.createObjectStore('categories', autoId);
  const jars = db.createObjectStore('jars', autoId);
  const shares = db.createObjectStore('shares', { keyPath: ['jarId', 'month'] });
  db.createObjectStore('incomes', { keyPath: 'month' });
  db.createObjectStore('expenses', autoId);
  defaultCategories.forEach((row) => categories.add(row));
  defaultJars.forEach((row) => jars.add(row));
  defaultShares.forEach((row) => shares.add(row));
}

export class Database {
  #connection = null;

  #open() {
    this.#connection ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(NAME, VERSION);
      request.onupgradeneeded = () => createStores(request.result);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        // iOS có thể đóng kết nối khi ứng dụng nằm nền lâu; lần dùng sau sẽ mở lại.
        db.onclose = () => { this.#connection = null; };
        db.onversionchange = () => {
          db.close();
          this.#connection = null;
        };
        resolve(db);
      };
    }).catch((error) => {
      this.#connection = null;
      throw error;
    });
    return this.#connection;
  }

  async #begin(mode) {
    try {
      return (await this.#open()).transaction(STORES, mode);
    } catch (error) {
      if (error.name !== 'InvalidStateError') throw error;
      this.#connection = null;
      return (await this.#open()).transaction(STORES, mode);
    }
  }

  /** Đọc toàn bộ dữ liệu, mỗi bảng là một mảng xếp theo khóa. */
  async readAll() {
    const transaction = await this.#begin('readonly');
    const rows = await Promise.all(STORES.map((name) => promisify(transaction.objectStore(name).getAll())));
    return Object.fromEntries(STORES.map((name, index) => [name, rows[index]]));
  }

  /** Chạy `action` trong một giao dịch: hoặc ghi hết, hoặc không ghi gì. */
  async write(action) {
    const transaction = await this.#begin('readwrite');
    const done = new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onabort = () => reject(transaction.error ?? new Error('Giao dịch bị hủy'));
    });
    let result;
    try {
      result = action((name) => transaction.objectStore(name));
    } catch (error) {
      transaction.abort();
      await done.catch(() => {});
      throw error;
    }
    await done;
    return result?.result;
  }
}
