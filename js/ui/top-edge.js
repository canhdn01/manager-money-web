import { html, useEffect, useReducer } from '../../vendor/preact-htm.js';
import { onLook } from './look.js';

/**
 * Dải màu sát mép trên. Từ iOS 26, thanh trạng thái lấy màu của phần tử cố định nằm ở đó, không đọc
 * theme-color, và giữ màu cũ khi phần tử vẫn là một. Vì vậy mỗi lần đổi màu phải thay bằng phần tử mới.
 */
export function TopEdge({ intro }) {
  const [paint, repaint] = useReducer((count) => count + 1, 0);
  useEffect(() => {
    const dark = matchMedia('(prefers-color-scheme: dark)');
    const forget = onLook(repaint);
    dark.addEventListener('change', repaint);
    return () => {
      forget();
      dark.removeEventListener('change', repaint);
    };
  }, []);
  return html`<div class=${`top-edge ${intro ? 'top-edge-intro' : ''}`} key=${`${intro}-${paint}`} />`;
}
