# Một chút thương gửi

Lá thư năm mới 2027 dạng website. Người nhận mở đường dẫn, chạm phong bì, thư tự cuộn theo nhịp đọc (chạm vào là dừng, tự cuộn tay được). Không đăng nhập, không cơ sở dữ liệu, không thu thập gì.

## Trước khi gửi
1. **Kiểm tra tên người gửi**: `NGUOI_GUI` (phong bì) và `CHU_KY` (cuối thư) trong [src/noi-dung.ts](src/noi-dung.ts). Toàn bộ lời thư cũng ở tệp này. Phần lời chúc cần giữ đúng bảy đoạn, vì mỗi đoạn là một ngôi sao.
2. Build kèm địa chỉ thật của trang, để ảnh xem trước hiện khi gửi qua Zalo, Messenger:
   ```powershell
   $env:SITE_URL = "https://dia-chi-cua-ban"; npm run build
   ```
3. Đưa thư mục `dist` lên một dịch vụ hosting tĩnh.

## Gửi riêng từng người
Thêm `#Tên` vào cuối đường dẫn, dấu cách viết thành `_`: `https://dia-chi-cua-ban/#Thảo_Nguyên`. Phong bì và đầu thư sẽ ghi "Gửi Thảo Nguyên". Không thêm thì ghi "Gửi bạn". Tên nằm sau dấu `#` nên không được gửi lên máy chủ. Nên gửi thử cho mình trước, vì có ứng dụng cắt đường dẫn ở chữ có dấu; gặp vậy thì viết tên không dấu.

## Chạy trên máy
```powershell
npm install
npm run dev
```
Xem bản build: `npm run build` rồi `npm run preview`, mở http://localhost:4328.

## Cấu trúc
| Tệp | Việc |
|---|---|
| `src/noi-dung.ts` | Lời thư |
| `src/main.ts` | Dựng trang, chữ viết dần, mở và khép phong bì |
| `src/troi.ts` | Sao, bụi sáng, pháo hoa (Canvas 2D) |
| `src/tu-cuon.ts` | Tự cuộn: đưa từng đoạn vào khung, đợi viết xong và đợi đọc |
| `src/bai-hat.ts` | Nối ba bài hát theo cảnh, cắt đúng phách; tệp nằm ở `public/nhac/` |
| `src/nhac.ts` | Lofi mở đầu, tiếng hiệu ứng, và bản nhạc tự viết để dự phòng khi không tải được bài hát |
| `src/style.css` | Phong bì, giấy ô ly, bố cục |
| `docs/STORYBOARD.md` | Ý tưởng và từng cảnh |

Trang không dùng thư viện nào khi chạy. Công cụ lúc phát triển: Vite, TypeScript 5.9, Playwright, axe-core, Lighthouse. Phông Square Peg và Be Vietnam Pro (giấy phép OFL, kèm trong `src/fonts`).

## Kiểm thử
Muốn thư nán lại lâu hơn ở câu nào, sửa số giây trong `LANG_LAI` ở `src/noi-dung.ts`.

`node tests/tu-cuon.mjs` kiểm tra tự cuộn (thêm `THAT=1` để chạy đúng tốc độ thật), `node tests/am-thanh.mjs` đo âm lượng và cao độ, `node tests/nhac-trang.mjs` kiểm tra đổi bài; đều cần `npm run preview`. `npm test` đi hết lá thư ở 8 cỡ màn hình trên Chrome. `node tests/lighthouse.mjs` và `node tests/do-muot.mjs` cần `npm run preview` đang chạy. Sửa phong bì thì chạy `node tests/og.mjs` để tạo lại ảnh xem trước.

Trang cố ý chặn công cụ tìm kiếm (`noindex`) vì đây là thư riêng, nên điểm SEO của Lighthouse thấp.
