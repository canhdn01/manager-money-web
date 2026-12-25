import { html } from '../../vendor/preact-htm.js';
import { formatMoney, monthTitle, relativeDate } from '../domain/format.js';
import { today } from '../domain/period.js';
import { ExpenseRow, FittingText, PeriodSwitcher, useViewModel } from './components.js';

export function ExpensesScreen({ viewModel, open }) {
  const { month } = useViewModel(viewModel);
  const { days, total } = viewModel;
  return html`
    <${PeriodSwitcher} title=${monthTitle(month)} viewModel=${viewModel} />
    <section class="total-card">
      <span class="body-medium">Đã chi</span>
      <${FittingText} class="headline-medium" text=${formatMoney(total)} />
    </section>
    ${days.length === 0 && html`<p class="empty body-medium secondary">Tháng này chưa có khoản chi nào.</p>`}
    ${days.map((day) => html`
      <section class="rows" key=${day.date}>
        <div class="row-header">
          <h2 class="title-small">${relativeDate(day.date, today())}</h2>
          <span class="body-medium secondary">${formatMoney(day.total)}</span>
        </div>
        ${day.expenses.map((expense) => html`
          <${ExpenseRow} key=${expense.id} expense=${expense} category=${viewModel.category(expense.categoryId)}
            onClick=${() => open('expense', { id: expense.id })} />`)}
      </section>`)}`;
}
