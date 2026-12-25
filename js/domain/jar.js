import { sumAmounts } from './stats.js';

/** Tháng của các tỉ lệ có sẵn: đứng trước mọi tháng nên áp dụng cho tất cả. */
export const FIRST_MONTH = '0000-00';

/** Hũ để dành (`isSaving`) chỉ cất tiền đi nên không nhận khoản chi. */
export const defaultJars = [
  { id: 1, name: 'Thiết yếu', color: 0, isSaving: false },
  { id: 2, name: 'Mua sắm, giải trí', color: 5, isSaving: false },
  { id: 3, name: 'Tiết kiệm', color: 1, isSaving: true },
];

export const defaultShares = [
  { jarId: 1, month: FIRST_MONTH, share: 0.5 },
  { jarId: 2, month: FIRST_MONTH, share: 0.3 },
  { jarId: 3, month: FIRST_MONTH, share: 0.2 },
];

/** Dòng mới nhất tính đến `month`: thu nhập và tỉ lệ được giữ sang các tháng sau. */
export function latestUpTo(rows, month) {
  return rows.reduce(
    (latest, row) => (row.month <= month && (!latest || row.month > latest.month) ? row : latest),
    null,
  );
}

export const incomeIn = (incomes, month) => latestUpTo(incomes, month)?.amount ?? 0;

/** Gắn tỉ lệ của `month` vào từng hũ; null khi hũ được tạo sau tháng đó. */
export const jarsIn = (jars, shares, month) => jars.map((jar) => ({
  ...jar,
  share: latestUpTo(shares.filter((row) => row.jarId === jar.id), month)?.share ?? null,
}));

/** Số tiền ứng với tỉ lệ `share` của thu nhập. */
export const shareOf = (income, share) => Math.round(income * share);

export const sharedTotal = (jars) => jars.reduce((sum, jar) => sum + (jar.share ?? 0), 0);

/** `expenses` là các khoản chi trong tháng, `jars` đã có tỉ lệ của tháng đó. */
export function buildJarSummary({ month, income, jars, expenses }) {
  return {
    month,
    income,
    spent: sumAmounts(expenses),
    sharedTotal: sharedTotal(jars),
    jars: jars
      .map((jar) => ({
        ...jar,
        planned: shareOf(income, jar.share ?? 0),
        spent: sumAmounts(expenses.filter((expense) => expense.jarId === jar.id)),
      }))
      .filter((jar) => jar.share !== null || jar.spent > 0),
    unassigned: expenses.filter((expense) => expense.jarId === null),
  };
}
