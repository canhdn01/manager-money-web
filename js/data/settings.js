/** Lựa chọn hiển thị của máy này, tách khỏi số liệu nên không nằm trong tệp sao lưu. */
const LOOK = 'look';
const LAST_INTRO = 'last-intro';

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.error(error);
  }
}

export const readLook = () => read(LOOK);
export const saveLook = (look) => write(LOOK, look);

/** Màn mở đầu dài chỉ dùng cho lần mở đầu tiên trong ngày `today`. */
export function takeIntro(today) {
  if (read(LAST_INTRO) === today) return 'short';
  write(LAST_INTRO, today);
  return 'full';
}
