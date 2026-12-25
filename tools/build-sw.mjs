// Tạo sw.js với danh sách tệp cần lưu để chạy khi mất mạng. Chạy lại mỗi khi sửa ứng dụng.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root));

export function buildServiceWorker() {
  const files = ['js', 'vendor', 'icons', 'images', 'fonts']
    .flatMap((folder) => readdirSync(new URL(folder, root), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => `${entry.parentPath}/${entry.name}`.slice(fileURLToPath(root).length)))
    .concat('index.html', 'styles.css', 'manifest.webmanifest')
    .sort();
  const template = read('tools/sw.template.js').toString();
  const hash = createHash('sha256').update(template);
  files.forEach((file) => hash.update(file).update(read(file)));
  const urls = files.map((file) => (file === 'index.html' ? './' : file));
  return template
    .replace('__VERSION__', hash.digest('hex').slice(0, 12))
    .replace('__FILES__', JSON.stringify(urls, null, 2));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL('sw.js', root), buildServiceWorker());
}
