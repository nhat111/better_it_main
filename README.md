# ManFit · Kegel, xà đơn và xà kép

PWA luyện tập cho quý ông: đồng hồ Kegel 8 cấp độ và lộ trình xà đơn 8 tuần cho người mới.
Miễn phí, không cần tài khoản, dữ liệu lưu trên máy, dùng được offline sau lần mở đầu tiên.

## Tính năng
- **Kegel**: vòng tròn hướng dẫn từng pha Siết / Thả (giữ lâu → thang máy từ cấp 3 → nhịp nhanh → thả giãn), 8 cấp,
  tự lên cấp sau 6 ngày tập, tự tạm dừng khi khóa máy hoặc rời app.
- **Xà đơn (beginner)**: 4 giai đoạn × 2 tuần (treo xà → kéo bả vai → hạ chậm → có hỗ trợ → pull-up đầu tiên),
  đếm hiệp, 5 giây chuẩn bị trước khi giữ, đếm ngược khi giữ và khi nghỉ (có thể nghỉ thêm), tập tiếp buổi dở trong ngày,
  câu hỏi chọn điểm bắt đầu, khởi động có đếm giờ, đếm nhịp cho bài hạ chậm, cách tập nhẹ hơn và lỗi hay gặp cho từng bài,
  giãn cơ có đếm giờ sau buổi tập, sau 6 buổi (tối đa 1 buổi mỗi ngày) thì tự kiểm tra các mục cần đạt để lên giai đoạn.
- **Xà kép (beginner)**: 4 giai đoạn riêng (chống vững → hạ chậm → có dây hỗ trợ → hít xà kép đầu tiên), cùng cách tập rảnh tay.
- **Xà thấp**: chọn "Xà của bạn: Thấp" để hình minh họa và lời nhắc chuyển sang tập co gối.
- **Hôm nay**: lịch tuần và gợi ý ngày tập xà tiếp theo.
- **Tiến độ**: lịch 28 ngày, chuỗi ngày, kết quả từng hiệp của mỗi bài xà đơn, ghi số pull-up tối đa mỗi 2 tuần.
- **Cài đặt**: bật/tắt âm báo và giọng đọc tiếng Việt (mặc định tắt), sao lưu / khôi phục dữ liệu ra file JSON, kiểm tra bản cập nhật.
- PWA: cài lên màn hình chính (iPhone: Chia sẻ → Thêm vào MH chính), giữ màn hình sáng khi tập.

## Phát triển
```bash
npm install
npm run dev      # http://localhost:5173
npm run check    # lint + test + build (Vercel chạy lệnh này khi deploy)
npm run icons    # vẽ lại icon PWA (cần Python + Pillow)
```

## Deploy
Import repo vào Vercel, mọi cấu hình đã có trong `vercel.json`. Không cần biến môi trường.

> ManFit chỉ hỗ trợ luyện tập, không thay thế chẩn đoán hay điều trị y khoa.
