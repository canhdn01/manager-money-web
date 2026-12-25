# Manager Money cho iPhone

Bản web của ứng dụng ghi và thống kê chi tiêu, thêm được vào màn hình chính của iPhone và chạy khi mất mạng. Số liệu chỉ lưu trên máy của người dùng, trong IndexedDB; ứng dụng không gửi dữ liệu đi đâu và kho này không chứa số liệu nào.

## Chạy thử trên máy tính

```
python3 -m http.server 8000
```

Rồi mở http://localhost:8000. Cần Node 22 trở lên để chạy kiểm thử: `npm test`. Không có thư viện nào phải cài.

## Sửa ứng dụng

Sau khi sửa bất kỳ tệp nào, chạy `npm run build` để tạo lại `sw.js`. Nếu quên, iPhone sẽ tiếp tục dùng bản cũ. Khi có bản mới, ứng dụng hiện nút Cập nhật.

Số phiên bản hiện trong tab Cài đặt nằm ở `js/version.js`.

## Cấu trúc

Theo mô hình MVVM như bản Android:

- `js/domain/`: cách tính thống kê, hũ, định dạng tiền và ngày, đọc tệp sao lưu
- `js/data/`: cơ sở dữ liệu IndexedDB và Repository
- `js/viewmodels/`: trạng thái của từng màn hình
- `js/ui/`: các màn hình, biểu đồ và túi tiền đỏ; màn mở đầu ở `intro.js`, hiệu ứng ở `motion.js`, đổi giao diện ở `look.js`
- `tools/`: tạo `sw.js`, phần giúp ứng dụng chạy khi mất mạng

## Bản quyền

Biểu tượng danh mục: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT). Biểu tượng nút bấm: [Tabler Icons](https://tabler.io/icons) (MIT). Phông chữ: [Lexend](https://github.com/googlefonts/lexend) (OFL 1.1). Thư viện giao diện: [Preact](https://preactjs.com) (MIT) và [htm](https://github.com/developit/htm) (Apache 2.0). Giấy phép nằm trong `licenses/`.
