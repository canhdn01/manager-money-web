import { buildJarSummary } from '../domain/jar.js';
import { addMonths, monthOf, monthRange, rangeOf, shift, today, windowEnd } from '../domain/period.js';
import { buildStats, sumAmounts } from '../domain/stats.js';
import { ViewModel } from './view-model.js';

export class StatsViewModel extends ViewModel {
  #repository;

  constructor(repository) {
    const now = today();
    super({ period: 'month', date: now, windowEnd: now });
    this.#repository = repository;
  }

  get stats() {
    const { period, date, windowEnd: end } = this.state;
    return buildStats({
      expenses: this.#repository.expensesIn({ start: '0000-01-01', end: '9999-12-31' }),
      period,
      selected: date,
      windowEnd: end,
      today: today(),
    });
  }

  category(id) {
    return this.#repository.categories.find((category) => category.id === id);
  }

  /** Đổi Ngày/Tuần/Tháng luôn đưa về kỳ hiện tại. */
  selectPeriod(period) {
    this.update({ period, date: today(), windowEnd: today() });
  }

  select(date) {
    const { period, windowEnd: end } = this.state;
    this.update({ date, windowEnd: windowEnd(period, end, date) });
  }

  step(count) {
    this.select(shift(this.state.period, this.state.date, count));
  }

  get canGoNext() {
    return rangeOf(this.state.period, this.state.date).end < today();
  }
}

class MonthViewModel extends ViewModel {
  constructor(repository) {
    super({ month: monthOf(today()) });
    this.repository = repository;
  }

  step(count) {
    this.update({ month: addMonths(this.state.month, count) });
  }

  get canGoNext() {
    return this.state.month < monthOf(today());
  }

  get expenses() {
    return this.repository.expensesIn(monthRange(this.state.month));
  }

  category(id) {
    return this.repository.categories.find((category) => category.id === id);
  }
}

export class ExpensesViewModel extends MonthViewModel {
  get total() {
    return sumAmounts(this.expenses);
  }

  /** Các ngày có khoản chi, từ mới nhất đến cũ nhất. */
  get days() {
    const days = new Map();
    for (const expense of this.expenses) {
      if (!days.has(expense.date)) days.set(expense.date, []);
      days.get(expense.date).push(expense);
    }
    return [...days].map(([date, expenses]) => ({ date, expenses, total: sumAmounts(expenses) }));
  }
}

export class JarsViewModel extends MonthViewModel {
  get summary() {
    const { month } = this.state;
    return buildJarSummary({
      month,
      income: this.repository.income(month),
      jars: this.repository.jars(month),
      expenses: this.expenses,
    });
  }

  saveIncome(amount) {
    return this.repository.saveIncome(this.state.month, amount);
  }
}

export class CategoriesViewModel extends ViewModel {
  #repository;

  constructor(repository) {
    super({});
    this.#repository = repository;
  }

  get categories() {
    return this.#repository.categories;
  }
}
