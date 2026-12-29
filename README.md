# Đi Đâu?

[Mở website](https://luongnhatinh.github.io/di-dau/)

Chọn Đồ ăn hoặc Chỗ chơi, thêm địa điểm, lọc rồi bấm Random ngay. Dữ liệu được lưu riêng trên từng trình duyệt. Để chuyển danh sách từ bản máy tính sang bản web, vào **Quản lý dữ liệu**, xuất CSV từ bản cũ rồi nhập file đó trên web.

## Tự điền Google Maps

Trang công khai có thể đọc tên từ đường dẫn chứa tên địa điểm. Để lấy cả địa chỉ, khu vực và ảnh từ link chia sẻ, dùng máy Windows có Node.js 20 trở lên và Chrome hoặc Edge.

1. Tải và giải nén [mã nguồn](https://github.com/luongnhatinh/di-dau/archive/refs/heads/main.zip).
2. Chạy **Di Dau Online.cmd** để mở trang web có kết nối với tiện ích trên máy. Lần đầu tiện ích cài thư viện Playwright Core qua npm.
3. Giữ cửa sổ lệnh mở, dùng tab vừa mở và cho phép truy cập mạng cục bộ nếu trình duyệt hỏi. Dán link chia sẻ của một địa điểm và kiểm tra thông tin trước khi lưu.
4. Đóng cửa sổ lệnh để dừng tiện ích. Dùng **Mo Di Dau.cmd** nếu muốn làm việc với bản lưu riêng ở máy.

Tiện ích chỉ lắng nghe trên máy này và dùng một phiên Chrome hoặc Edge riêng để mở địa điểm. Thông tin và ảnh phụ thuộc vào trang Google Maps. Nếu không lấy được, bạn vẫn có thể nhập tay.

Ảnh minh họa từ Unsplash. Phông chữ Be Vietnam Pro và biểu tượng Lucide có giấy phép trong thư mục assets.
