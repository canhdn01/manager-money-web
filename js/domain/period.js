// Ngày là chuỗi 'YYYY-MM-DD', tháng là chuỗi 'YYYY-MM': so sánh chuỗi cũng là so sánh thời gian.

const DAY_MS = 86_400_000;
const toUtc = (date) => Date.parse(`${date}T00:00:00Z`);
const fromUtc = (ms) => new Date(ms).toISOString().slice(0, 10);
const pad = (number) => String(number).padStart(2, '0');

/** Ngày hôm nay theo giờ của máy. */
export function today(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function isDate(text) {
  return typeof text === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(text) &&
    !Number.isNaN(toUtc(text)) && fromUtc(toUtc(text)) === text;
}

export const addDays = (date, count) => fromUtc(toUtc(date) + count * DAY_MS);
export const daysBetween = (start, end) => Math.round((toUtc(end) - toUtc(start)) / DAY_MS);
export const monthOf = (date) => date.slice(0, 7);

export function addMonths(month, count) {
  const [year, number] = month.split('-').map(Number);
  const total = year * 12 + number - 1 + count;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
}

export const monthRange = (month) => ({
  start: `${month}-01`,
  end: addDays(`${addMonths(month, 1)}-01`, -1),
});

export function dateParts(date) {
  const [year, month, day] = date.split('-').map(Number);
  // Thứ Hai là 0.
  return { year, month, day, weekday: (new Date(toUtc(date)).getUTCDay() + 6) % 7 };
}

export const daysIn = (range) => daysBetween(range.start, range.end) + 1;
export const inRange = (date, range) => date >= range.start && date <= range.end;
export const datesIn = (range) => Array.from({ length: daysIn(range) }, (_, i) => addDays(range.start, i));

/** Đơn vị thống kê. Tuần bắt đầu từ thứ Hai. `barCount` là số cột trên biểu đồ. */
export const PERIODS = {
  day: { label: 'Ngày', barCount: 7 },
  week: { label: 'Tuần', barCount: 6 },
  month: { label: 'Tháng', barCount: 6 },
};

export function rangeOf(period, date) {
  if (period === 'day') return { start: date, end: date };
  if (period === 'month') return monthRange(monthOf(date));
  const start = addDays(date, -dateParts(date).weekday);
  return { start, end: addDays(start, 6) };
}

/** Ngày đầu của kỳ cách kỳ chứa `date` đúng `count` kỳ. */
export function shift(period, date, count) {
  const { start } = rangeOf(period, date);
  if (period === 'month') return `${addMonths(monthOf(start), count)}-01`;
  return addDays(start, count * (period === 'week' ? 7 : 1));
}

/** Kỳ cuối trên biểu đồ; biểu đồ chỉ trượt khi kỳ được chọn nằm ngoài các cột đang thấy. */
export function windowEnd(period, currentEnd, selected) {
  const { barCount } = PERIODS[period];
  const end = rangeOf(period, currentEnd).start;
  const target = rangeOf(period, selected).start;
  if (target > end) return target;
  if (target < shift(period, end, -(barCount - 1))) return shift(period, target, barCount - 1);
  return end;
}
