import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { takeIntro } from '../js/data/settings.js';
import { createBackup, readBackup } from '../js/domain/backup.js';
import { defaultCategories, iconNames, isNameTaken, leastUsedColor } from '../js/domain/category.js';
import {
  appendDigits, formatCompact, formatMoney, formatPercent, parsePercent, periodTitle, relativeDate, suggestAmounts,
} from '../js/domain/format.js';
import { buildJarSummary, defaultJars, defaultShares, incomeIn, jarsIn, shareOf } from '../js/domain/jar.js';
import { addMonths, isDate, monthRange, rangeOf, shift, today, windowEnd } from '../js/domain/period.js';
import { buildStats, niceCeiling, pieSlices } from '../js/domain/stats.js';
import { buildServiceWorker } from '../tools/build-sw.mjs';

const expense = (date, amount, categoryId = 2) => ({ date, amount, categoryId, jarId: null });
const monthStats = (expenses, selected, now = selected) =>
  buildStats({ expenses, period: 'month', selected, windowEnd: now, today: now });

test('tuần bắt đầu từ thứ Hai, kể cả qua năm mới', () => {
  assert.deepEqual(rangeOf('week', '2027-01-01'), { start: '2026-12-28', end: '2027-01-03' });
  assert.deepEqual(rangeOf('week', '2027-01-03'), { start: '2026-12-28', end: '2027-01-03' });
});

test('lùi và tiến tháng', () => {
  assert.equal(shift('month', '2027-03-31', -1), '2027-02-01');
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2027-01', -1), '2026-12');
  assert.equal(monthRange('2028-02').end, '2028-02-29');
});

test('ngày hôm nay theo giờ máy, và nhận ra ngày sai', () => {
  assert.equal(today(new Date(2026, 11, 5, 0, 30)), '2026-12-05');
  assert.ok(isDate('2028-02-29'));
  for (const text of ['2027-02-29', '2027-1-1', '', null]) assert.ok(!isDate(text));
});

test('biểu đồ chỉ trượt khi kỳ được chọn nằm ngoài', () => {
  const end = '2026-12-25';
  assert.equal(windowEnd('day', end, '2026-12-19'), end);
  assert.equal(windowEnd('day', end, '2026-12-18'), '2026-12-24');
  assert.equal(windowEnd('day', end, '2026-12-26'), '2026-12-26');
});

test('tháng đang diễn ra so với cùng số ngày của tháng trước', () => {
  const stats = monthStats([
    expense('2026-11-05', 100), expense('2026-11-10', 50), expense('2026-11-11', 9000),
    expense('2026-12-01', 300, 6), expense('2026-12-10', 100),
  ], '2026-12-10');
  assert.equal(stats.total, 400);
  assert.equal(stats.averagePerDay, 40);
  assert.deepEqual(stats.comparison, { previousTotal: 150, difference: 250, samePartOnly: true });
  assert.deepEqual(stats.bars.map((bar) => bar.total), [0, 0, 0, 0, 9150, 400]);
  assert.equal(stats.dailyBars.length, 31);
  assert.deepEqual(stats.categories.map((item) => [item.categoryId, item.share]), [[6, 0.75], [2, 0.25]]);
});

test('tháng đã xong so với cả tháng trước', () => {
  const stats = monthStats([expense('2026-10-31', 70), expense('2026-11-30', 100)], '2026-11-15', '2026-12-25');
  assert.deepEqual(stats.comparison, { previousTotal: 70, difference: 30, samePartOnly: false });
});

test('số ngày so sánh không vượt quá tháng trước ngắn hơn', () => {
  const stats = monthStats([expense('2027-02-28', 10), expense('2027-03-01', 20)], '2027-03-30');
  assert.equal(stats.comparison.previousTotal, 10);
});

test('định dạng tiền, ngày và phần trăm', () => {
  assert.equal(formatMoney(0), '0 ₫');
  assert.equal(formatMoney(1_250_000), '1.250.000 ₫');
  assert.equal(formatMoney(-350_000), '-350.000 ₫');
  assert.equal(formatCompact(1_500_000), '1,5 Tr');
  assert.equal(formatCompact(250_000), '250 N');
  assert.equal(formatCompact(2_000_000_000), '2 Tỷ');
  assert.equal(periodTitle('month', rangeOf('month', '2026-12-25'), '2026-12-25'), 'Tháng 12/2026');
  assert.equal(relativeDate('2026-12-24', '2026-12-25'), 'Hôm qua, 24/12');
  assert.equal(formatPercent(0.5), '50');
  assert.equal(formatPercent(1 / 3), '33,3');
  assert.equal(parsePercent('12,5'), 0.125);
  assert.equal(parsePercent(''), null);
  assert.equal(parsePercent('1,2,3'), null);
});

test('nhập và gợi ý số tiền', () => {
  assert.equal(appendDigits('', '000'), '');
  assert.equal(appendDigits('1250', '000'), '1250000');
  assert.equal(appendDigits('12345678901', '000'), '12345678901');
  assert.deepEqual(suggestAmounts('10'), [10_000, 100_000, 1_000_000]);
  assert.equal(suggestAmounts('')[0], 20_000);
  assert.deepEqual(suggestAmounts('10000'), []);
});

test('mức trần của trục là số tròn', () => {
  const cases = [[0, 0], [1, 1], [100_001, 200_000], [500_000, 500_000], [5_100_000, 10_000_000]];
  cases.forEach(([max, ceiling]) => assert.equal(niceCeiling(max), ceiling));
});

test('biểu đồ tròn gộp danh mục nhỏ', () => {
  const totals = Array.from({ length: 9 }, (_, index) => ({ categoryId: index + 1, share: 0.1 }));
  const slices = pieSlices(totals);
  assert.equal(slices.length, 7);
  assert.equal(slices.at(-1).categoryId, null);
  assert.ok(Math.abs(slices.at(-1).share - 0.3) < 1e-9);
  assert.equal(pieSlices(totals.slice(0, 7)).length, 7);
});

test('danh mục mới lấy màu ít dùng và không trùng tên', () => {
  assert.equal(leastUsedColor(defaultCategories), 0);
  assert.equal(leastUsedColor(defaultCategories.filter((category) => category.color !== 3)), 3);
  assert.ok(isNameTaken(' ăn UỐNG ', defaultCategories, 0));
  assert.ok(isNameTaken('Ăn uống'.normalize('NFD'), defaultCategories, 0));
  assert.ok(!isNameTaken('Ăn uống', defaultCategories, 2));
});

test('mỗi biểu tượng có một tệp ảnh', () => {
  const files = readdirSync(new URL('../images', import.meta.url));
  assert.deepEqual(iconNames.map((name) => `${name}.webp`).sort(), files.sort());
});

test('chia thu nhập và khoản chi theo hũ', () => {
  const jarExpense = (amount, jarId) => ({ amount, jarId });
  const summary = buildJarSummary({
    month: '2026-12',
    income: 10_000_000,
    jars: jarsIn(defaultJars, defaultShares, '2026-12'),
    expenses: [jarExpense(3_000_000, 1), jarExpense(500_000, 1), jarExpense(200_000, 2), jarExpense(90_000, null)],
  });
  assert.deepEqual(summary.jars.map((jar) => jar.planned), [5_000_000, 3_000_000, 2_000_000]);
  assert.deepEqual(summary.jars.map((jar) => jar.spent), [3_500_000, 200_000, 0]);
  assert.equal(summary.unassigned[0].amount, 90_000);
  assert.equal(summary.spent, 3_790_000);
});

test('thu nhập và tỉ lệ được giữ sang tháng sau, không đổi tháng trước', () => {
  const incomes = [{ month: '2026-11', amount: 10 }, { month: '2027-01', amount: 20 }];
  assert.deepEqual(['2026-10', '2026-12', '2027-05'].map((month) => incomeIn(incomes, month)), [0, 10, 20]);
  const shares = [...defaultShares, { jarId: 1, month: '2026-12', share: 0.4 }, { jarId: 4, month: '2026-12', share: 0 }];
  const jars = [...defaultJars, { id: 4 }];
  assert.deepEqual(jarsIn(jars, shares, '2026-11').map((jar) => jar.share), [0.5, 0.3, 0.2, null]);
  assert.deepEqual(jarsIn(jars, shares, '2027-01').map((jar) => jar.share), [0.4, 0.3, 0.2, 0]);
});

test('hũ tạo sau tháng đang xem thì ẩn, trừ khi có khoản chi', () => {
  const summaryOf = (expenses) => buildJarSummary({
    month: '2026-11', income: 0, jars: jarsIn([{ id: 4 }], [{ jarId: 4, month: '2026-12', share: 0.1 }], '2026-11'), expenses,
  });
  assert.equal(summaryOf([]).jars.length, 0);
  assert.equal(summaryOf([{ amount: 5, jarId: 4 }]).jars.length, 1);
});

test('số tiền đã gõ không bị lệch khi lưu thành tỉ lệ', () => {
  [[3_333_333, 15_000_000], [1, 999_999_999_999], [4_999_999, 17_345_678]].forEach(([amount, income]) =>
    assert.equal(shareOf(income, amount / income), amount));
});

const sample = () => ({
  categories: defaultCategories,
  jars: defaultJars,
  shares: defaultShares,
  incomes: [{ month: '2026-12', amount: 15_000_000 }],
  expenses: [{ id: 7, amount: 45_000, categoryId: 2, date: '2026-12-25', note: 'Phở "bò"', jarId: null }],
});

test('sao lưu rồi khôi phục được đúng dữ liệu', () => {
  assert.deepEqual(readBackup(createBackup(sample())).data, sample());
});

test('từ chối tệp lạ hoặc hỏng', () => {
  assert.throws(() => readBackup('không phải json'), /không phải bản sao lưu/);
  assert.throws(() => readBackup('null'), /không phải bản sao lưu/);
  const broken = [
    (data) => { data.expenses[0].categoryId = 99; },
    (data) => { data.expenses[0].amount = -1; },
    (data) => { data.expenses[0].date = '2026-02-30'; },
    (data) => { data.expenses.push(data.expenses[0]); },
    (data) => { data.shares[0].share = 2; },
    (data) => { data.categories = data.categories.slice(1); },
    (data) => { delete data.jars; },
  ];
  broken.forEach((damage) => {
    const data = structuredClone(sample());
    damage(data);
    assert.throws(() => readBackup(createBackup(data)), /bị hỏng/);
  });
});

test('sw.js khớp với các tệp của ứng dụng', () => {
  assert.equal(
    readFileSync(new URL('../sw.js', import.meta.url), 'utf8'),
    buildServiceWorker(),
    'Hãy chạy: node tools/build-sw.mjs',
  );
});

test('màn mở đầu dài chỉ hiện lần đầu trong ngày', () => {
  const values = new Map();
  globalThis.localStorage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  assert.deepEqual(
    ['2026-12-25', '2026-12-25', '2026-12-26'].map(takeIntro),
    ['full', 'short', 'full'],
  );
  delete globalThis.localStorage;
});
