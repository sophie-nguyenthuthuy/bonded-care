# BHXH compliance

Luật Bảo hiểm Xã hội (BHXH) 2024 — số 41/2024/QH15 — có hiệu lực từ
01/07/2025, lần đầu tiên bắt buộc đóng BHXH cho **lao động giúp việc gia đình**
(Điều 2, khoản 1, điểm k). Trước luật này, đối tượng này chỉ thuộc BHXH tự
nguyện. Đây là lý do nền tảng Bonded Care tồn tại: vì lao động giúp việc bây
giờ là người lao động chính thức, việc đóng BHXH là **bắt buộc**, không phải
"giá trị gia tăng".

## Đối tượng & người sử dụng lao động

- **Người lao động** (HelperProfile): mọi helper đang hoạt động trên nền tảng.
- **Người sử dụng lao động** (`employerEntity` trong `BhxhRegistration`):
  - `PLATFORM` — Bonded Care đứng tên người sử dụng lao động, hợp đồng lao động
    do nền tảng ký, đóng cả phần chủ và khấu trừ phần lao động qua chu kỳ chi trả.
  - `CUSTOMER_HOUSEHOLD` — Hộ gia đình khách hàng đứng tên (khi khách thuê dài
    hạn, full-time). Bonded Care chỉ đóng vai trò agent: tính số tiền, sinh hồ
    sơ, nộp giùm. Hộ gia đình ký uỷ quyền trong hợp đồng.

Mặc định nền tảng chọn mô hình `PLATFORM` cho các ca giờ/ngắn hạn, và
`CUSTOMER_HOUSEHOLD` cho live-in/full-time có thời hạn ≥ 12 tháng.

## Tỷ lệ đóng (2025)

Hằng số trong `apps/api/src/bhxh/bhxh.constants.ts`:

| Quỹ                       | Người lao động | Người sử dụng |
| ------------------------- | --------------- | -------------- |
| Hưu trí, tử tuất (BHXH)   | 8.0%            | 14.0%          |
| Ốm đau, thai sản          | —               | 3.0%           |
| Tai nạn lao động, bệnh NN | —               | 0.5%           |
| BHYT                      | 1.5%            | 3.0%           |
| BHTN                      | 1.0%            | 1.0%           |
| **Tổng**                  | **10.5%**       | **21.5%**      |

> Nguồn: Luật BHXH 2024, Luật BHYT, Luật Việc làm 2013, các nghị định hướng dẫn.
> Tỷ lệ có thể thay đổi theo nghị định mới — chỉ sửa hằng số ở một chỗ.

## Mức tiền lương đóng

- **Sàn**: mức lương tối thiểu vùng. Mặc định lưu trong constants theo Vùng I
  (HN, HCMC) — `4.960.000 VND/tháng` từ 01/07/2024. Hộ gia đình ở vùng khác
  được phép khai thấp hơn nhưng phải tối thiểu mức tối thiểu vùng tương ứng.
- **Trần**: 20× lương cơ sở (`2.340.000 × 20 = 46.800.000 VND/tháng` từ 01/07/2024).

Service `BhxhService.computeMonthlyContribution()` áp cả sàn lẫn trần trước khi
tính phần trăm. Test `bhxh.constants.spec.ts` đảm bảo các trường hợp biên.

## Quy trình hằng tháng

1. **Worker `bhxh-monthly.processor.ts`** chạy ngày 1 hằng tháng:
   - Lấy tất cả `BhxhRegistration` có `status = ACTIVE`.
   - Với mỗi registration, tổng hợp lương tháng trước (qua các `Payout` đã
     `PAID`) hoặc dùng `monthlySalaryVnd` mặc định nếu không có payout.
   - Tạo `BhxhContribution` cho (`registrationId`, `year`, `month`) — unique
     constraint chặn ghi đôi.
2. **Operator** dùng dashboard `/admin/bhxh` để rà soát, ký số, nộp qua cổng
   bhxh.gov.vn (API tích hợp ngoài phạm vi MVP này — placeholder adapter có sẵn).
3. **Cập nhật `paidAt` và `receiptUrl`** sau khi nộp; helper thấy được kỳ đóng
   gần nhất trong app.

## Báo cáo cho cơ quan

- **Mẫu D02-TS** (Báo cáo tình hình sử dụng lao động): sinh hằng quý từ
  `BhxhRegistration` + `BhxhContribution`.
- **Mẫu D01-TS** (Đăng ký, điều chỉnh lao động): sinh khi helper onboard /
  offboard.

Cả hai chưa tự động xuất XML chuẩn của BHXH trong MVP — `BhxhService.exportD0X`
trả về JSON tương đương cho dev verify; XML serializer là TODO theo quy chuẩn
BHXH (cần file XSD mới nhất từ cổng nộp).

## Audit & lưu trữ

- `BhxhContribution.receiptUrl` lưu link biên lai trong S3 (mã hoá at-rest).
- Theo Luật Kế toán & Luật Thuế VN, biên lai BHXH lưu **tối thiểu 10 năm**.
- Mỗi thay đổi `monthlySalaryVnd` hoặc `status` của `BhxhRegistration` đều ghi
  `AuditLog` — đối chiếu được khi thanh tra BHXH.

## Khi nào helper được phép nhận booking

Booking chuyển từ `MATCHING` → `CONFIRMED` chỉ khi helper có:

- `KycRecord.status = PASSED`
- `BackgroundCheck.status = CLEAR`
- `BhxhRegistration.status` ∈ {`SUBMITTED`, `ACTIVE`}
- Hợp đồng `Contract` đã ký bởi cả ba bên cho booking đó.

Quy tắc này nằm trong `bookings.service.ts → assertHelperCanWork()`.
