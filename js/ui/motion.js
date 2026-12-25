import { useEffect, useRef, useState } from '../../vendor/preact-htm.js';

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const PRESSABLE = 'button:not(:disabled), .date-pill';
const MIN_PRESS_MS = 90;

/** Phần tử lún xuống ngay khi chạm và nảy lại khi thả; hình bên trong nhún theo khi nhấn thật. */
export function startPressEffects(root) {
  let pressed = null;
  let pressedAt = 0;
  const release = () => {
    if (!pressed) return;
    const element = pressed;
    pressed = null;
    setTimeout(() => element.classList.remove('pressed'), Math.max(0, MIN_PRESS_MS - (performance.now() - pressedAt)));
  };
  root.addEventListener('pointerdown', (event) => {
    release();
    pressed = event.target.closest(PRESSABLE);
    if (!pressed) return;
    const box = pressed.getBoundingClientRect();
    pressed.style.setProperty('--press-x', `${event.clientX - box.left}px`);
    pressed.style.setProperty('--press-y', `${event.clientY - box.top}px`);
    pressed.classList.add('pressed');
    pressedAt = performance.now();
  });
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, release);
  root.addEventListener('click', (event) => {
    const button = event.target.closest(PRESSABLE);
    if (button && !button.matches('.big-pouch')) hop(button.querySelector('img, .pouch, .icon'));
  }, true);
}

export function hop(element) {
  if (!element || reducedMotion()) return;
  element.animate([
    { transform: 'none' },
    { transform: 'translateY(-16%) rotate(-10deg) scale(1.16)', offset: 0.28 },
    { transform: 'translateY(0) rotate(8deg) scale(1.06, .94)', offset: 0.55 },
    { transform: 'translateY(-4%) rotate(-3deg) scale(1.02)', offset: 0.78 },
    { transform: 'none' },
  ], { duration: 520, easing: 'ease-out' });
}

/** Số chạy từ giá trị cũ đến giá trị mới. */
export function useCountUp(value, duration = 750) {
  const [shown, setShown] = useState(reducedMotion() ? value : 0);
  const current = useRef(shown);
  useEffect(() => {
    const from = current.current;
    if (from === value) return undefined;
    if (reducedMotion()) {
      current.current = value;
      setShown(value);
      return undefined;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const progress = Math.min(1, Math.max(0, now - start) / duration);
      current.current = progress === 1 ? value : Math.round(from + (value - from) * (1 - (1 - progress) ** 4));
      setShown(current.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

function addCoin(layer, x, y) {
  const coin = document.createElement('span');
  coin.className = 'coin flying';
  coin.textContent = '₫';
  coin.style.left = `${x}px`;
  coin.style.top = `${y}px`;
  layer.append(coin);
  return coin;
}

const centerIn = (layer, element) => {
  const box = element.getBoundingClientRect();
  const origin = layer.getBoundingClientRect();
  // `layer` có thể đang thu phóng dở, còn vị trí đồng xu tính theo cỡ thật của nó.
  const scale = origin.width / layer.offsetWidth;
  return { x: (box.left + box.width / 2 - origin.left) / scale, y: (box.top + box.height / 2 - origin.top) / scale };
};

/** Đồng xu bay theo đường cong từ điểm `from` vào `target`, rồi `target` nhún một cái. */
export function flyCoins(layer, from, target) {
  if (reducedMotion() || !target) return;
  const to = centerIn(layer, target);
  for (let index = 0; index < 3; index += 1) {
    const coin = addCoin(layer, from.x, from.y);
    const middle = { x: (from.x + to.x) / 2 - from.x, y: Math.min(from.y, to.y) - 150 - index * 26 - from.y };
    const end = { x: to.x - from.x, y: to.y - from.y };
    // Đường cong bậc hai chia thành nhiều đoạn, vì offset-path chưa chạy đều trên mọi máy.
    const frames = Array.from({ length: 17 }, (_, step) => {
      const t = step / 16;
      const x = 2 * (1 - t) * t * middle.x + t * t * end.x;
      const y = 2 * (1 - t) * t * middle.y + t * t * end.y;
      return { transform: `translate(${x}px, ${y}px) rotateY(${t * 540}deg) scale(${1 - t * 0.45})` };
    });
    coin.animate(frames, { duration: 720, delay: index * 90, easing: 'cubic-bezier(.4,.1,.7,1)', fill: 'both' })
      .finished.then(() => {
        coin.remove();
        hop(target);
      });
  }
}

/** Đồng xu bắn lên từ túi tiền rồi rơi xuống. */
export function burstCoins(layer, source) {
  if (reducedMotion()) return;
  const from = centerIn(layer, source);
  from.y -= source.clientHeight * 0.36;
  for (let index = 0; index < 7; index += 1) {
    const coin = addCoin(layer, from.x, from.y);
    const side = (index - 3) * 30 + (Math.random() - 0.5) * 18;
    const height = 70 + Math.random() * 50;
    const frames = Array.from({ length: 15 }, (_, step) => {
      const t = step / 14;
      const y = -4 * height * t * (1 - t) + 130 * t * t;
      return {
        transform: `translate(${side * t}px, ${y}px) rotateY(${t * 720}deg) scale(.8)`,
        opacity: t < 0.75 ? 1 : (1 - t) * 4,
      };
    });
    coin.animate(frames, { duration: 950, delay: index * 22, fill: 'both' }).finished.then(() => coin.remove());
  }
}
