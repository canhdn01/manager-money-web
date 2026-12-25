import { html, useEffect, useLayoutEffect, useMemo, useRef, useState } from '../../vendor/preact-htm.js';
import { BackupViewModel } from '../viewmodels/backup.js';
import { EditCategoryViewModel } from '../viewmodels/edit-category.js';
import { EditExpenseViewModel } from '../viewmodels/edit-expense.js';
import { EditJarViewModel } from '../viewmodels/edit-jar.js';
import { CategoriesViewModel, ExpensesViewModel, JarsViewModel, StatsViewModel } from '../viewmodels/tabs.js';
import { BackupScreen } from './backup-screen.js';
import { CategoriesScreen } from './categories-screen.js';
import { Icon } from './components.js';
import { EditCategoryScreen } from './edit-category-screen.js';
import { EditExpenseScreen } from './edit-expense-screen.js';
import { EditJarScreen } from './edit-jar-screen.js';
import { ExpensesScreen } from './expenses-screen.js';
import { InstallHint } from './install-hint.js';
import { JarsScreen } from './jars-screen.js';
import { PouchDefs } from './pouch.js';
import { StatsScreen } from './stats-screen.js';

const TABS = {
  stats: { label: 'Thống kê', screen: StatsScreen, viewModel: StatsViewModel },
  expenses: { label: 'Khoản chi', screen: ExpensesScreen, viewModel: ExpensesViewModel },
  jars: { label: 'Hũ', screen: JarsScreen, viewModel: JarsViewModel },
  categories: { label: 'Danh mục', screen: CategoriesScreen, viewModel: CategoriesViewModel },
};

const createOverlay = {
  expense: (repository, params, close) => ({
    screen: EditExpenseScreen, viewModel: new EditExpenseViewModel(repository, params, close),
  }),
  category: (repository, params, close) => ({
    screen: EditCategoryScreen, viewModel: new EditCategoryViewModel(repository, params, close),
  }),
  jar: (repository, params, close) => ({
    screen: EditJarScreen, viewModel: new EditJarViewModel(repository, params, close),
  }),
  backup: (repository) => ({ screen: BackupScreen, viewModel: new BackupViewModel(repository) }),
};

/**
 * Các màn hình thêm và sửa xếp chồng lên tab. Mỗi lớp là một bước trong lịch sử trình duyệt,
 * nên vuốt từ mép màn hình để quay lại cũng đóng được lớp trên cùng.
 */
function useOverlays(repository) {
  const [overlays, setOverlays] = useState([]);
  const current = useRef(overlays);
  const closing = useRef(false);
  const change = (next) => {
    current.current = next;
    setOverlays(next);
  };

  useEffect(() => {
    history.replaceState({ depth: 0 }, '');
    const onPopState = (event) => {
      closing.current = false;
      change(current.current.slice(0, event.state?.depth ?? 0));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  /** Đóng lớp trên cùng; bỏ qua khi lớp đó đang đóng, để nhấn hai lần không đóng thêm lớp dưới. */
  const close = (result) => {
    if (closing.current || current.current.length === 0) return;
    closing.current = true;
    const below = current.current.at(-2);
    if (result?.createdCategoryId) below?.viewModel.setCategory?.(result.createdCategoryId);
    history.back();
  };

  const open = (kind, params = {}) => {
    if (closing.current || current.current.at(-1)?.kind === kind) return;
    const overlay = { kind, ...createOverlay[kind](repository, params, close) };
    change([...current.current, overlay]);
    history.pushState({ depth: current.current.length }, '');
  };

  return { overlays, open, close };
}

export function App({ repository, updates }) {
  const [tab, setTab] = useState('stats');
  const [, redraw] = useState(0);
  const { overlays, open, close } = useOverlays(repository);
  const viewModels = useMemo(
    () => Object.fromEntries(Object.entries(TABS).map(([name, { viewModel: Model }]) => [name, new Model(repository)])),
    [repository],
  );
  const main = useRef(null);
  const scrollOf = useRef({});

  useEffect(() => {
    const refresh = () => redraw((count) => count + 1);
    // Mở lại ứng dụng vào hôm sau thì "Hôm nay" phải đổi theo.
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    const unsubscribers = [repository.subscribe(refresh), updates.subscribe(refresh)];
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  useLayoutEffect(() => {
    main.current.scrollTop = scrollOf.current[tab] ?? 0;
  }, [tab]);

  const openTab = (name) => {
    scrollOf.current[tab] = main.current.scrollTop;
    setTab(name);
  };

  const { screen: Screen } = TABS[tab];
  return html`
    <${PouchDefs} />
    <div class="tab-layer" inert=${overlays.length > 0}>
      <main class="tab" ref=${main}>
        <${InstallHint} />
        ${updates.ready && html`
          <section class="notice">
            <span class="body-medium">Đã có bản mới của ứng dụng.</span>
            <button class="button title-small" onClick=${() => updates.apply()}>Cập nhật</button>
          </section>`}
        <${Screen} key=${tab} viewModel=${viewModels[tab]} open=${open} />
      </main>
      <nav class="tab-bar">
        ${Object.entries(TABS).map(([name, { label }]) => html`
          <button class="tab-button label-small" aria-current=${name === tab ? 'page' : null} onClick=${() => openTab(name)}>
            <${Icon} name=${name} />${label}
          </button>`)}
        <button class="add-button" aria-label="Thêm khoản chi" onClick=${() => open('expense')}><${Icon} name="add" /></button>
      </nav>
    </div>
    ${overlays.map(({ kind, screen: Overlay, viewModel }, index) => html`
      <div class=${`overlay overlay-${kind}`} key=${index} inert=${index < overlays.length - 1}>
        <${Overlay} viewModel=${viewModel} open=${open} close=${close} />
      </div>`)}`;
}
