import { MAX_NAME_LENGTH, isNameTaken, leastUsedColor } from '../domain/category.js';
import { formatPercent, parsePercent } from '../domain/format.js';
import { shareOf, sharedTotal } from '../domain/jar.js';
import { EditViewModel } from './view-model.js';

/**
 * `digits` và `percent` là hai cách nhập cùng một `share`: gõ ô này thì ô kia đổi theo.
 * `share` là null khi chưa nhập.
 */
export class EditJarViewModel extends EditViewModel {
  #repository;

  constructor(repository, { id = 0, month }, onClose) {
    const jars = repository.jars(month);
    const jar = jars.find((item) => item.id === id);
    const income = repository.income(month);
    const share = jar ? jar.share ?? 0 : null;
    super({
      id,
      month,
      income,
      name: jar?.name ?? '',
      color: jar?.color ?? leastUsedColor(jars),
      isSaving: jar?.isSaving ?? false,
      share,
      digits: share !== null && income > 0 ? String(shareOf(income, share)) : '',
      percent: share !== null ? formatPercent(share) : '',
    }, onClose);
    this.#repository = repository;
  }

  get #others() {
    return this.#repository.jars(this.state.month).filter((jar) => jar.id !== this.state.id);
  }

  get isNew() {
    return this.state.id === 0;
  }

  get nameTaken() {
    return isNameTaken(this.state.name, this.#others, this.state.id);
  }

  get tooLarge() {
    return this.state.share > 1;
  }

  /** Phần thu nhập các hũ khác chưa dùng, trừ đi phần của hũ này. */
  get shareLeft() {
    return 1 - sharedTotal(this.#others) - (this.state.share ?? 0);
  }

  get canSave() {
    const { name, share, busy } = this.state;
    return name.trim() !== '' && !this.nameTaken && share !== null && !this.tooLarge && !busy;
  }

  get expenseCount() {
    return this.#repository.countExpenses('jarId', this.state.id);
  }

  setName(name) {
    this.update({ name: name.slice(0, MAX_NAME_LENGTH) });
  }

  setColor(color) {
    this.update({ color });
  }

  setSaving(isSaving) {
    this.update({ isSaving });
  }

  setDigits(digits) {
    const share = digits ? Number(digits) / this.state.income : null;
    this.update({ digits, share, percent: share === null ? '' : formatPercent(share) });
  }

  setPercent(text) {
    const percent = text.replace(/[^\d.,]/g, '').slice(0, 5);
    const share = parsePercent(percent);
    const { income } = this.state;
    this.update({ percent, share, digits: share !== null && income > 0 ? String(shareOf(income, share)) : '' });
  }

  save() {
    const { id, name, color, isSaving, share, month } = this.state;
    if (!this.canSave) return;
    this.finishAfter(async () => {
      await this.#repository.saveJar({ id, name: name.trim(), color, isSaving, share }, month);
    });
  }

  delete() {
    this.finishAfter(() => this.#repository.deleteJar(this.state.id));
  }
}
