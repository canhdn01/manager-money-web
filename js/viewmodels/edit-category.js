import { FALLBACK_ID, MAX_NAME_LENGTH, iconGroups, isNameTaken, leastUsedColor } from '../domain/category.js';
import { EditViewModel } from './view-model.js';

export class EditCategoryViewModel extends EditViewModel {
  #repository;

  constructor(repository, { id = 0 }, onClose) {
    const category = repository.categories.find((item) => item.id === id);
    super({
      id,
      name: category?.name ?? '',
      icon: category?.icon ?? iconGroups[0].icons[0].name,
      color: category?.color ?? leastUsedColor(repository.categories),
    }, onClose);
    this.#repository = repository;
  }

  get isNew() {
    return this.state.id === 0;
  }

  get canDelete() {
    return !this.isNew && this.state.id !== FALLBACK_ID;
  }

  get nameTaken() {
    return isNameTaken(this.state.name, this.#repository.categories, this.state.id);
  }

  get canSave() {
    return this.state.name.trim() !== '' && !this.nameTaken && !this.state.busy;
  }

  get expenseCount() {
    return this.#repository.countExpenses('categoryId', this.state.id);
  }

  get fallbackName() {
    return this.#repository.categories.find((category) => category.id === FALLBACK_ID).name;
  }

  setName(name) {
    this.update({ name: name.slice(0, MAX_NAME_LENGTH) });
  }

  setIcon(icon) {
    this.update({ icon });
  }

  setColor(color) {
    this.update({ color });
  }

  /** Danh mục vừa tạo được chọn sẵn ở màn hình thêm khoản chi. */
  save() {
    const { id, name, icon, color } = this.state;
    if (!this.canSave) return;
    this.finishAfter(async () => {
      const savedId = await this.#repository.saveCategory({ id, name: name.trim(), icon, color });
      return this.isNew ? { createdCategoryId: savedId } : undefined;
    });
  }

  delete() {
    this.finishAfter(() => this.#repository.deleteCategory(this.state.id));
  }
}
