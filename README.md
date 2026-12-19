# Đo Vẽ – hướng dẫn nhanh

## Cài lên iPhone, iPad (cả iPad mini 6)
1. Mở link ứng dụng bằng **Safari**.
2. Bấm **Chia sẻ** → **Thêm vào MH chính** → Thêm.
3. Từ đó mở bằng biểu tượng Đo Vẽ. Mở một lần khi có mạng, sau đó ra đồng không cần mạng.

Cài xong hãy nhập số liệu trong biểu tượng, đừng nhập trong Safari: hai nơi lưu riêng nhau.

## Làm việc ngoài thực địa
| Việc | Cách làm |
|---|---|
| Đưa số liệu vào | ☰ → Nhập số liệu: tệp TXT, CSV, DXF hoặc dán. Mỗi dòng: số điểm, X, Y, Z, code |
| Bản vẽ nền | Trên MicroStation: File → Save As → DXF, gửi Zalo, trên iPhone lưu vào Tệp rồi nhập |
| Đặt điểm chính xác | Giữ ngón tay rồi rê, dấu vàng hiện là đã bắt điểm, nhấc tay |
| Bắt điểm | Nút Snap: điểm đo, đỉnh, giữa cạnh, giao điểm, tâm, vuông góc, trên nét |
| Nhập số | Nút Nhập: tọa độ, ΔX ΔY, góc – cạnh, giao hội 2 cạnh |
| Nối điểm | Nút Nối: gõ 1-5,8,12 hoặc chọn theo code |
| Phóng, thu, vừa màn | Ba nút góc trái dưới, hoặc hai ngón tay |
| Sửa nét | Chọn nét: kéo ô vuông dời đỉnh, kéo chấm tròn thêm đỉnh |
| Cắt xén | Chạm khúc cần bỏ, khúc sắp bỏ hiện màu đỏ |
| Kéo dài | Để trống: kéo tới nét chặn. Gõ số mét: kéo thêm đúng số đó |
| Offset | Gõ khoảng cách, chạm nét gốc, chạm phía cần. Chạm tiếp để ra nhiều nét cách đều |
| S.song | Chạm nét gốc, chạm điểm mà nét song song phải đi qua |
| Sửa | Giao 2 nét, cắt tại điểm, bỏ đoạn, nối nét |
| Nhãn 16 dòng | Nút Nhãn, chạm giữa thửa. Kiểm như hộp nhập của HoSoThua. "Lấy DT đo" điền diện tích, "Dán mã QR CCCD" điền tên, số, ngày cấp |
| CMĐ | Gõ DT, chạm các góc, Chốt. Cạnh cắt mới tự dời để ra đúng số m². Tự ghi ONT/ODT và CLN còn lại. Bảng CMĐ: số trước và sau chuyển |
| Diện tích | Nút Diện tích, chạm trong vùng khép kín; chạm thêm vùng để cộng |
| Google Maps | G.Map: dán link hoặc lat, long → ra điểm VN-2000. Chọn một điểm → Google Maps: mở, chỉ đường, gửi link |
| Gửi về máy tính | ☰ → Xuất, gửi: DXF, TXT, CSV, KML, sao lưu |
| AirDrop | Giữa iPhone, iPad, máy Mac: tệp nhận được nằm trong Tệp → Tải về, vào Nhập số liệu chọn tệp đó. Máy tính Windows không có AirDrop: dùng Zalo, thư hoặc cáp |

## Mở nhãn và CMĐ trong MicroStation
Xuất DXF, mở bằng MicroStation, Save As ra DGN. Nhãn là text node 16 dòng ở Level 53; vùng xin chuyển ở level XIN, đất ở hiện có ở level O_CO như nút VITRI_O và ONT_OR_ODT.

## Lưu ý
- GPS của iPhone sai khoảng 3–5 m, tọa độ Google Maps cũng lệch vài mét: chỉ để tìm vị trí, không dùng làm ranh thửa.
- Link rút gọn maps.app.goo.gl không chứa tọa độ: mở ra, nhấn giữ ghim, chép dòng lat, long.
- Không nối trực tiếp máy RTK / toàn đạc qua Bluetooth được. Xuất TXT, CSV từ máy đo rồi nhập.
- Xoá biểu tượng là mất số liệu. Cuối buổi đo nên xuất gửi về máy tính.