import { COLOR_NAMES, FALLBACK_ID, iconNames } from './category.js';
import { MAX_AMOUNT_DIGITS } from './format.js';
import { FIRST_MONTH } from './jar.js';
import { isDate } from './period.js';

const APP = 'manager-money';
const VERSION = 1;

export const createBackup = (data, now = new Date()) =>
  JSON.stringify({ app: APP, version: VERSION, createdAt: now.toISOString(), ...data });

const isId = (value) => Number.isSafeInteger(value) && value > 0;
const isAmount = (value) => Number.isSafeInteger(value) && value >= 0 && value < 10 ** MAX_AMOUNT_DIGITS;
const isName = (value) => typeof value === 'string' && value.trim() !== '';
const isColor = (value) => Number.isInteger(value) && value >= 0 && value < COLOR_NAMES.length;
const isMonth = (value) => value === FIRST_MONTH || isDate(`${value}-01`);

/** Chỉ giữ các trường đã biết của mỗi dòng, và báo lỗi nếu có dòng không hợp lệ hoặc trùng khóa. */
function readRows(rows, fields, keyOf) {
  if (!Array.isArray(rows)) throw new Error('Thiếu dữ liệu');
  const keys = new Set();
  return rows.map((row) => {
    const clean = {};
    for (const [field, isValid] of Object.entries(fields)) {
      if (!isValid(row?.[field])) throw new Error(`Sai trường ${field}`);
      clean[field] = row[field];
    }
    const key = keyOf(clean);
    if (keys.has(key)) throw new Error(`Trùng khóa ${key}`);
    keys.add(key);
    return clean;
  });
}

/** Đọc tệp sao lưu. Lỗi có `message` hiện được cho người dùng. */
export function readBackup(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Tệp này không phải bản sao lưu của Manager Money.');
  }
  if (raw?.app !== APP) throw new Error('Tệp này không phải bản sao lưu của Manager Money.');
  if (raw.version !== VERSION) throw new Error('Bản sao lưu này được tạo từ phiên bản ứng dụng khác.');

  try {
    const byId = (row) => row.id;
    const categories = readRows(
      raw.categories,
      { id: isId, name: isName, icon: (icon) => iconNames.includes(icon), color: isColor },
      byId,
    );
    const jars = readRows(
      raw.jars,
      { id: isId, name: isName, color: isColor, isSaving: (value) => typeof value === 'boolean' },
      byId,
    );
    const hasCategory = (id) => categories.some((category) => category.id === id);
    const hasJar = (id) => jars.some((jar) => jar.id === id);
    if (!hasCategory(FALLBACK_ID)) throw new Error('Thiếu danh mục dự phòng');
    return {
      createdAt: raw.createdAt,
      data: {
        categories,
        jars,
        shares: readRows(
          raw.shares,
          { jarId: hasJar, month: isMonth, share: (share) => Number.isFinite(share) && share >= 0 && share <= 1 },
          (row) => `${row.jarId} ${row.month}`,
        ),
        incomes: readRows(raw.incomes, { month: isMonth, amount: isAmount }, (row) => row.month),
        expenses: readRows(
          raw.expenses,
          {
            id: isId,
            amount: isAmount,
            categoryId: hasCategory,
            date: isDate,
            note: (note) => typeof note === 'string',
            jarId: (id) => id === null || hasJar(id),
          },
          byId,
        ),
      },
    };
  } catch (error) {
    throw new Error('Bản sao lưu bị hỏng nên không khôi phục được.', { cause: error });
  }
}
