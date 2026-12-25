import { PERIODS, addDays, datesIn, daysBetween, daysIn, inRange, rangeOf, shift } from './period.js';

export const sumAmounts = (expenses) => expenses.reduce((sum, expense) => sum + expense.amount, 0);

/** Thống kê của kỳ chứa `selected`, cùng các cột của biểu đồ kết thúc ở `windowEnd`. */
export function buildStats({ expenses, period, selected, windowEnd, today }) {
  const byDate = new Map();
  for (const { date, amount } of expenses) byDate.set(date, (byDate.get(date) ?? 0) + amount);
  const totalOf = (range) => datesIn(range).reduce((sum, date) => sum + (byDate.get(date) ?? 0), 0);

  const range = rangeOf(period, selected);
  const total = totalOf(range);

  // Kỳ đang diễn ra chỉ được so với cùng số ngày của kỳ trước, để không luôn hiện "giảm".
  const inProgress = inRange(today, range) && today < range.end;
  const elapsedDays = inProgress ? daysBetween(range.start, today) + 1 : daysIn(range);
  const previous = rangeOf(period, shift(period, selected, -1));
  if (inProgress) {
    const samePart = addDays(previous.start, elapsedDays - 1);
    if (samePart < previous.end) previous.end = samePart;
  }
  const previousTotal = totalOf(previous);

  const byCategory = new Map();
  for (const { date, amount, categoryId } of expenses) {
    if (inRange(date, range)) byCategory.set(categoryId, (byCategory.get(categoryId) ?? 0) + amount);
  }

  const { barCount } = PERIODS[period];
  return {
    period,
    range,
    total,
    averagePerDay: Math.floor(total / elapsedDays),
    comparison: { previousTotal, difference: total - previousTotal, samePartOnly: inProgress },
    bars: Array.from({ length: barCount }, (_, index) => {
      const barRange = rangeOf(period, shift(period, windowEnd, index - barCount + 1));
      return { range: barRange, total: totalOf(barRange) };
    }),
    dailyBars: period === 'day' ? [] : datesIn(range).map((date) => ({ date, total: byDate.get(date) ?? 0 })),
    categories: [...byCategory]
      .map(([categoryId, sum]) => ({ categoryId, total: sum, share: sum / total }))
      .sort((a, b) => b.total - a.total),
  };
}

/** Mức trần dễ đọc cho trục biểu đồ: 1, 2, 5 hoặc 10 nhân lũy thừa của 10. */
export function niceCeiling(max) {
  if (max <= 0) return 0;
  let magnitude = 1;
  while (magnitude <= max / 10) magnitude *= 10;
  return [1, 2, 5, 10].map((step) => step * magnitude).find((value) => value >= max);
}

export const MAX_SLICES = 7;

/** Gộp các danh mục nhỏ để biểu đồ tròn không bị vụn; phần gộp có `categoryId` là null. */
export function pieSlices(categories) {
  if (categories.length <= MAX_SLICES) return categories;
  const rest = categories.slice(MAX_SLICES - 1);
  return [
    ...categories.slice(0, MAX_SLICES - 1),
    { categoryId: null, share: rest.reduce((sum, item) => sum + item.share, 0) },
  ];
}
