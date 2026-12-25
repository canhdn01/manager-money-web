/** Danh mục nhận lại các khoản chi khi một danh mục khác bị xóa, vì vậy không xóa được. */
export const FALLBACK_ID = 1;
export const MAX_NAME_LENGTH = 24;
export const COLOR_NAMES = ['Cam', 'Xanh ngọc', 'Vàng', 'Xanh dương', 'Tím', 'Hồng', 'Đỏ', 'Xanh lá', 'Xám'];

/** `icon` là tên tệp trong images/, `color` là vị trí trong bảng màu. */
export const defaultCategories = [
  { id: FALLBACK_ID, name: 'Khác', icon: 'package', color: 8 },
  { id: 2, name: 'Ăn uống', icon: 'food', color: 0 },
  { id: 3, name: 'Đi lại', icon: 'moped', color: 1 },
  { id: 4, name: 'Mua sắm', icon: 'cart', color: 2 },
  { id: 5, name: 'Nhà ở', icon: 'home', color: 3 },
  { id: 6, name: 'Hóa đơn', icon: 'receipt', color: 4 },
  { id: 7, name: 'Giải trí', icon: 'movie', color: 5 },
  { id: 8, name: 'Sức khỏe', icon: 'pill', color: 6 },
  { id: 9, name: 'Học tập', icon: 'books', color: 7 },
];

/** Màu ít được dùng nhất, để các mục mới dễ phân biệt. */
export function leastUsedColor(items) {
  const counts = COLOR_NAMES.map((_, color) => items.filter((item) => item.color === color).length);
  return counts.indexOf(Math.min(...counts));
}

const normalize = (name) => name.trim().normalize('NFC').toLowerCase();

export const isNameTaken = (name, items, ownId) =>
  items.some((item) => item.id !== ownId && normalize(item.name) === normalize(name));

export const iconGroups = [
  ['Ăn uống', {
    food: 'Món nước', rice: 'Cơm', bread: 'Bánh mì', fruit: 'Trái cây', vegetable: 'Rau củ',
    meat: 'Thịt', cake: 'Bánh ngọt', coffee: 'Cà phê', beer: 'Bia', baby_bottle: 'Bình sữa',
  }],
  ['Đi lại', {
    moped: 'Xe máy', car: 'Ô tô', bus: 'Xe buýt', taxi: 'Xe công nghệ', bike: 'Xe đạp',
    fuel: 'Xăng', plane: 'Máy bay', train: 'Tàu hỏa',
  }],
  ['Mua sắm', {
    cart: 'Giỏ hàng', shirt: 'Quần áo', shoe: 'Giày dép', bag: 'Túi xách', cosmetics: 'Mỹ phẩm',
    jewelry: 'Trang sức', phone: 'Điện thoại', laptop: 'Máy tính',
  }],
  ['Nhà cửa và hóa đơn', {
    home: 'Nhà', receipt: 'Hóa đơn', bulb: 'Điện', water: 'Nước', gas: 'Ga', internet: 'Internet',
    tv: 'Truyền hình', sofa: 'Nội thất', repair: 'Sửa chữa',
  }],
  ['Sức khỏe và học tập', {
    pill: 'Thuốc', hospital: 'Bệnh viện', run: 'Chạy bộ', sport: 'Thể thao', haircut: 'Cắt tóc',
    books: 'Sách', school: 'Trường học', stationery: 'Bút viết',
  }],
  ['Giải trí và gia đình', {
    movie: 'Phim', game: 'Trò chơi', music: 'Âm nhạc', karaoke: 'Karaoke', travel: 'Du lịch',
    baby: 'Em bé', family: 'Gia đình', dog: 'Chó', cat: 'Mèo', plant: 'Cây cối',
  }],
  ['Khác', {
    package: 'Gói hàng', gift: 'Quà tặng', love: 'Yêu thương', party: 'Tiệc', card: 'Thẻ',
    bank: 'Ngân hàng', work: 'Công việc', star: 'Ngôi sao',
  }],
].map(([title, icons]) => ({ title, icons: Object.entries(icons).map(([name, label]) => ({ name, label })) }));

export const iconNames = iconGroups.flatMap((group) => group.icons.map((icon) => icon.name));
