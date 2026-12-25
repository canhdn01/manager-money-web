import { PERIODS, dateParts, daysBetween, inRange } from './period.js';

/** 12 chữ số là đủ cho chi tiêu cá nhân và cộng dồn vẫn chính xác. */
export const MAX_AMOUNT_DIGITS = 12;

export const groupDigits = (digits) => digits.replace(/\B(?=(\d{3})+$)/g, '.');

export const formatMoney = (amount) =>
  `${amount < 0 ? '-' : ''}${groupDigits(String(Math.abs(amount)))} ₫`;

/** Dạng ngắn cho trục biểu đồ: 350 N, 1,5 Tr, 2 Tỷ. */
export function formatCompact(amount) {
  const [unit, suffix] =
    amount >= 1e9 ? [1e9, ' Tỷ'] : amount >= 1e6 ? [1e6, ' Tr'] : amount >= 1e3 ? [1e3, ' N'] : [0, ''];
  if (!unit) return String(amount);
  const tenths = Math.floor(amount / (unit / 10));
  return `${Math.floor(tenths / 10)}${tenths % 10 ? `,${tenths % 10}` : ''}${suffix}`;
}

/** Thêm chữ số vào cuối số tiền; bỏ qua nếu quá dài, không để số 0 đứng đầu. */
export function appendDigits(current, digits) {
  const next = (current + digits).replace(/^0+/, '');
  return next.length <= MAX_AMOUNT_DIGITS ? next : current;
}

/** Lấy phần chữ số của một ô nhập tiền. */
export const cleanDigits = (text) => appendDigits('', text.replace(/\D/g, '').slice(0, MAX_AMOUNT_DIGITS));

/** Gõ 10 thì gợi ý 10.000, 100.000 và 1.000.000. Trống khi số đã đủ lớn. */
export function suggestAmounts(digits) {
  if (!digits) return [20_000, 50_000, 100_000, 200_000];
  const typed = Number(digits);
  return typed < 1_000 ? [1_000, 10_000, 100_000].map((factor) => typed * factor) : [];
}

/** Tối đa một chữ số lẻ: 50 hoặc 33,3. */
export function formatPercent(share) {
  const tenths = Math.round(share * 1000);
  return `${Math.trunc(tenths / 10)}${tenths % 10 ? `,${Math.abs(tenths % 10)}` : ''}`;
}

/** Đọc phần trăm người dùng gõ (dấu phẩy hoặc dấu chấm); null nếu không phải số. */
export function parsePercent(text) {
  const normalized = text.trim().replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(normalized) ? Number(normalized) / 100 : null;
}

export function roundPercent(share) {
  const percent = Math.round(share * 100);
  return percent === 0 && share > 0 ? '<1%' : `${percent}%`;
}

const WEEKDAY_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const WEEKDAY_FULL = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];

export const shortWeekday = (date) => WEEKDAY_SHORT[dateParts(date).weekday];

export function dayMonth(date) {
  const { day, month } = dateParts(date);
  return `${day}/${month}`;
}

export const fullDate = (date) =>
  `${WEEKDAY_FULL[dateParts(date).weekday]}, ${dayMonth(date)}/${dateParts(date).year}`;

const recentDay = (date, today) => ['Hôm nay', 'Hôm qua'][daysBetween(date, today)];

export function relativeDate(date, today) {
  const recent = recentDay(date, today);
  return recent ? `${recent}, ${dayMonth(date)}` : fullDate(date);
}

/** Dạng gọn cho nút chọn ngày. */
export const shortDate = (date, today) =>
  recentDay(date, today) ?? `${dayMonth(date)}/${dateParts(date).year}`;

export function monthTitle(month) {
  const [year, number] = month.split('-').map(Number);
  return `Tháng ${number}/${year}`;
}

export function periodTitle(period, range, today) {
  if (period === 'day') return relativeDate(range.start, today);
  if (period === 'month') return monthTitle(range.start.slice(0, 7));
  const dates = `${dayMonth(range.start)} – ${dayMonth(range.end)}`;
  return inRange(today, range) ? `Tuần này, ${dates}` : `Tuần ${dates}/${dateParts(range.end).year}`;
}

export const periodLabel = (period) => PERIODS[period].label.toLowerCase();
