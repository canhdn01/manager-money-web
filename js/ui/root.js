import { html, useCallback, useRef, useState } from '../../vendor/preact-htm.js';
import { App } from './app.js';
import { Intro } from './intro.js';
import { PouchDefs } from './pouch.js';
import { TopEdge } from './top-edge.js';

const REVEAL_MS = 700;

/** Màn mở đầu nằm dưới; ứng dụng mở ra bên trên thành vòng tròn từ túi tiền. */
export function Root({ repository, updates, intro }) {
  const [phase, setPhase] = useState('intro');
  const started = useRef(false);
  const reveal = useCallback(() => {
    if (started.current) return;
    started.current = true;
    setPhase('reveal');
    setTimeout(() => setPhase('done'), REVEAL_MS);
  }, []);
  return html`
    <${PouchDefs} />
    <${TopEdge} intro=${phase !== 'done'} />
    ${phase !== 'done' && html`<${Intro} key="intro" kind=${intro} onReveal=${reveal} />`}
    ${phase !== 'intro' && html`
      <div class=${`app-layer ${phase === 'reveal' ? 'revealing' : ''}`} key="app">
        <${App} repository=${repository} updates=${updates} />
      </div>`}`;
}
