import { html, useEffect, useLayoutEffect, useMemo, useRef, useState } from '../../vendor/preact-htm.js';
import { BackupViewModel } from '../viewmodels/backup.js';
import { EditCategoryViewModel } from '../viewmodels/edit-category.js';
import { EditExpenseViewModel } from '../viewmodels/edit-expense.js';
import { EditJarViewModel } from '../viewmodels/edit-jar.js';
import { CategoriesViewModel, ExpensesViewModel, JarsViewModel, StatsViewModel } from '../viewmodels/tabs.js';
import { AppearanceScreen } from './appearance-screen.js';
import { BackupScreen } from './backup-screen.js';
import { CategoriesScreen } from './categories-screen.js';
import { Icon } from './components.js';
import { EditCategoryScreen } from './edit-category-screen.js';
import { EditExpenseScreen } from './edit-expense-screen.js';
import { EditJarScreen } from './edit-jar-screen.js';
import { ExpensesScreen } from './expenses-screen.js';
import { InstallHint } from './install-hint.js';
import { JarsScreen } from './jars-screen.js';
import { onLook } from './look.js';
import { flyCoins } from './motion.js';
import { SettingsScreen } from './settings-screen.js';
import { StatsScreen } from './stats-screen.js';

const TABS = {
  stats: { label: 'Thống kê', screen: StatsScreen, viewModel: StatsViewModel },
  expenses: { label: 'Khoản chi', screen: ExpensesScreen, viewModel: ExpensesViewModel },
  jars: { label: 'Hũ', screen: JarsScreen, viewModel: JarsViewModel },
  settings: { label: 'Cài đặt', screen: SettingsScreen, viewModel: CategoriesViewModel },
};
const tabNames = Object.keys(TABS);
/** Nút thêm nằm giữa thanh, sau hai tab đầu. */
const ADD_POSITION = 2;

const createOverlay = {
  expense: (repository, params, close) => ({
    screen: EditExpenseScreen, viewModel: new EditExpenseViewModel(repository, params, close),
  }),
  categories: (repository) => ({ screen: CategoriesScreen, viewModel: new CategoriesViewModel(repository) }),
  category: (repository, params, close) => ({
    screen: EditCategoryScreen, viewModel: new EditCategoryViewModel(repository, params, close),
  }),
  jar: (repository, params, close) => ({
    screen: EditJarScreen, viewModel: new EditJarViewModel(repository, params, close),
  }),
  appearance: () => ({ screen: AppearanceScreen, viewModel: null }),
  backup: (repository) => ({ screen: BackupScreen, viewModel: new BackupViewModel(repository) }),
};

const LEAVE_MS = 260;

/**
 * Các màn hình thêm và sửa xếp chồng lên tab. Mỗi lớp là một bước trong lịch sử trình duyệt,
 * nên vuốt từ mép màn hình để quay lại cũng đóng được lớp trên cùng.
 * Lớp đã đóng có `leaving` và còn ở lại một lúc để trượt xuống.
 */
function useOverlays(repository, onClosed) {
  const [overlays, setOverlays] = useState([]);
  const current = useRef(overlays);
  const closing = useRef(false);
  const lastKey = useRef(0);
  const change = (next) => {
    current.current = next;
    setOverlays(next);
  };
  const opened = () => current.current.filter((overlay) => !overlay.leaving);

  useEffect(() => {
    history.replaceState({ depth: 0 }, '');
    const onPopState = (event) => {
      closing.current = false;
      const closed = new Set(opened().slice(event.state?.depth ?? 0).map((overlay) => overlay.key));
      const remove = () => change(current.current.filter((overlay) => !closed.has(overlay.key)));
      // Khi vuốt từ mép, trình duyệt đã tự làm hiệu ứng nên không trượt thêm lần nữa.
      if (event.hasUAVisualTransition) {
        remove();
        return;
      }
      change(current.current.map((overlay) => (closed.has(overlay.key) ? { ...overlay, leaving: true } : overlay)));
      setTimeout(remove, LEAVE_MS);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  /** Đóng lớp trên cùng; bỏ qua khi lớp đó đang đóng, để nhấn hai lần không đóng thêm lớp dưới. */
  const close = (result) => {
    if (closing.current || opened().length === 0) return;
    closing.current = true;
    if (result?.createdCategoryId) opened().at(-2)?.viewModel.setCategory?.(result.createdCategoryId);
    if (result) onClosed(result);
    history.back();
  };

  const open = (kind, params = {}) => {
    if (closing.current || opened().at(-1)?.kind === kind) return;
    lastKey.current += 1;
    change([...current.current, { kind, key: lastKey.current, ...createOverlay[kind](repository, params, close) }]);
    history.pushState({ depth: opened().length }, '');
  };

  return { overlays, open, close };
}

export function App({ repository, updates }) {
  const [tab, setTab] = useState('stats');
  /** 1 khi sang tab bên phải, -1 khi sang trái, để nội dung trượt vào đúng phía. */
  const [direction, setDirection] = useState(0);
  const [freshId, setFreshId] = useState(null);
  const [, redraw] = useState(0);
  const layer = useRef(null);
  /** Khoản chi vừa thêm: đồng xu bay vào tab Hũ và dòng mới sáng lên trong danh sách. */
  const onClosed = ({ createdExpenseId }) => {
    if (!createdExpenseId) return;
    setFreshId(createdExpenseId);
    setTimeout(() => setFreshId(null), 2600);
    const { clientWidth, clientHeight } = layer.current;
    flyCoins(layer.current, { x: clientWidth - 52, y: clientHeight - 120 }, layer.current.querySelector('[data-tab=jars] .icon'));
  };
  const { overlays, open, close } = useOverlays(repository, onClosed);
  const opened = overlays.filter((overlay) => !overlay.leaving);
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
    const unsubscribers = [repository.subscribe(refresh), updates.subscribe(refresh), onLook(refresh)];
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
    setDirection(Math.sign(tabNames.indexOf(name) - tabNames.indexOf(tab)));
    scrollOf.current[tab] = main.current.scrollTop;
    setTab(name);
  };

  const tabButton = (name) => html`
    <button class="tab-button label-small" key=${name} data-tab=${name} aria-current=${name === tab ? 'page' : null}
      onClick=${() => openTab(name)}>
      <${Icon} name=${name} />${TABS[name].label}
    </button>`;

  const { screen: Screen } = TABS[tab];
  return html`
    <div class=${`tab-layer ${opened.length > 0 ? 'behind' : ''}`} ref=${layer} inert=${opened.length > 0}>
      <main class="tab" ref=${main} style=${{ '--direction': direction }}>
        <${InstallHint} />
        ${updates.ready && html`
          <section class="notice">
            <span class="body-medium">Đã có bản mới của ứng dụng.</span>
            <button class="button title-small" onClick=${() => updates.apply()}>Cập nhật</button>
          </section>`}
        <${Screen} key=${tab} viewModel=${viewModels[tab]} open=${open} freshId=${freshId} />
      </main>
      <nav class="tab-bar" style=${{ '--index': tabNames.indexOf(tab), '--after-add': Number(tabNames.indexOf(tab) >= ADD_POSITION) }}>
        <span class="tab-pill" />
        ${tabNames.slice(0, ADD_POSITION).map(tabButton)}
        <button class="add-button" aria-label="Thêm khoản chi" onClick=${() => open('expense')}><${Icon} name="add" size=${30} /></button>
        ${tabNames.slice(ADD_POSITION).map(tabButton)}
      </nav>
    </div>
    ${overlays.map(({ kind, key, leaving, screen: Overlay, viewModel }) => html`
      <div class=${`overlay overlay-${kind} ${leaving ? 'leaving' : ''}`} key=${key} inert=${key !== opened.at(-1)?.key}>
        <${Overlay} viewModel=${viewModel} open=${open} close=${close} />
      </div>`)}`;
}
