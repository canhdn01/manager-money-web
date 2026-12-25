import { appendDigits } from '../domain/format.js';
import { isDate, monthOf, today } from '../domain/period.js';
import { EditViewModel } from './view-model.js';

export class EditExpenseViewModel extends EditViewModel {
  #repository;
  /** Khi đã tự chọn hũ, hoặc đang sửa khoản chi cũ, thì không chọn sẵn nữa. */
  #jarChosen;

  constructor(repository, { id = 0 }, onClose) {
    const expense = repository.findExpense(id);
    const categoryId = expense?.categoryId ?? repository.categories[0].id;
    super({
      id,
      digits: expense ? String(expense.amount) : '',
      categoryId,
      jarId: expense ? expense.jarId : repository.lastJarOf(categoryId),
      date: expense?.date ?? today(),
      note: expense?.note ?? '',
    }, onClose);
    this.#repository = repository;
    this.#jarChosen = Boolean(expense);
  }

  get isNew() {
    return this.state.id === 0;
  }

  get categories() {
    return this.#repository.categories;
  }

  /** Các hũ nhận khoản chi, không gồm hũ để dành. */
  get jars() {
    return this.#repository.jars(monthOf(today())).filter((jar) => !jar.isSaving);
  }

  get canSave() {
    return this.state.digits !== '' && !this.state.busy;
  }

  typeDigits(digits) {
    this.update({ digits: appendDigits(this.state.digits, digits) });
  }

  setAmount(amount) {
    this.update({ digits: String(amount) });
  }

  eraseDigit() {
    this.update({ digits: this.state.digits.slice(0, -1) });
  }

  setCategory(categoryId) {
    const jarId = this.#jarChosen ? this.state.jarId : this.#repository.lastJarOf(categoryId);
    this.update({ categoryId, jarId });
  }

  /** Chạm lại hũ đang chọn thì bỏ chọn. */
  setJar(id) {
    this.#jarChosen = true;
    this.update({ jarId: this.state.jarId === id ? null : id });
  }

  /** Bộ chọn ngày của iPhone có thể trả về ngày trống hoặc ngày trong tương lai. */
  setDate(date) {
    if (isDate(date)) this.update({ date: date > today() ? today() : date });
    else this.update({});
  }

  setNote(note) {
    this.update({ note });
  }

  save() {
    const { id, digits, categoryId, jarId, date, note } = this.state;
    if (!this.canSave) return;
    this.finishAfter(async () => {
      const savedId = await this.#repository.saveExpense({ id, amount: Number(digits), categoryId, jarId, date, note: note.trim() });
      return this.isNew ? { createdExpenseId: savedId } : undefined;
    });
  }

  delete() {
    this.finishAfter(() => this.#repository.deleteExpense(this.state.id));
  }
}
