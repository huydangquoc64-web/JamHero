# JamHero

Game nhịp điệu 4 hoặc 8 phím chạy trên trình duyệt, hỗ trợ phòng thoại Free4Talk.

## Chơi thử

Mở `index.html` hoặc chạy `python -m http.server 8080` tại thư mục gốc rồi vào `http://localhost:8080/`. Mở nhiều tab cùng địa chỉ để thử sảnh cục bộ. Trong Free4Talk, mỗi người mở ứng dụng trong cùng phòng thoại.

- Chủ phòng chọn bài và độ khó. Người tham gia chọn **Sẵn sàng** trước khi chủ phòng bắt đầu.
- **Audition** hiển thị cả dãy mũi tên. Nhập dãy rồi bấm Space theo vạch nhịp. Với mũi tên đỏ, bấm hướng ngược lại.
- **Beat Up** yêu cầu bấm hoặc giữ phím khi nốt đến vạch. Dùng **Ghi nhịp** để tạo beatmap cá nhân.
- **Shop** cho phép thử trang phục và xem nhân vật nhảy. Tắt 3D khi cần ưu tiên hiệu năng.

## Nhạc và dữ liệu

Bản công khai có 5 bài tổng hợp bằng Web Audio và chế độ Quick Jam. Người dùng có thể mở bản thu, MIDI và lời bài hát mà mình có quyền sử dụng. Khi chơi bằng MP3, mỗi người cần mở cùng bản thu trên thiết bị của mình. Phòng có thể nhận MIDI, beatmap và lời bài hát từ chủ phòng. Thiết lập, điểm và trang phục được lưu trên trình duyệt.

## Triển khai

Thư mục gốc có `index.html` và `icon.png` 48 × 48. Có thể dùng GitHub Pages với nhánh `main` và thư mục gốc. Xem [hướng dẫn Free4Talk](https://github.com/daoquangphuong/app-store/blob/main/Publish.md).

## Thành phần bên thứ ba

- [Three.js](assets/three.LICENSE.txt)
- [Biểu tượng và phông chữ](assets/fonts/LICENSES.txt)
