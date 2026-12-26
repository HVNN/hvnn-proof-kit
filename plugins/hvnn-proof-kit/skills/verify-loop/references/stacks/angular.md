# Angular

Xem phiên bản trong `package.json` và builder của target `test` trong `angular.json` trước khi chọn lệnh.

- Build: `npx ng build`. Lệnh này kiểm cả kiểu trong template
- Test: `npx ng test --no-watch --no-progress`
- Lint: `npx ng lint`, chỉ khi `angular.json` có target `lint`
- Nhiều project trong workspace: thêm tên project, ví dụ `npx ng test admin --no-watch`

Bẫy:

- **`ng test` theo dõi file theo mặc định** và sẽ không thoát. Dùng `--no-watch`, hoặc đặt `CI=true` với bản mới.
- **Vitest hay Karma.** Dự án mới dùng Vitest; dự án cũ thường còn Karma và Jasmine. Với Karma, thêm `--browsers=ChromeHeadless` khi máy không có màn hình. Viết test theo thư viện dự án đang dùng, không trộn `vi.fn()` với `jasmine.createSpy()`.
- **`tsc --noEmit` không kiểm template.** Lỗi trong HTML chỉ hiện khi chạy `ng build` hoặc `ngc`.
- **Zoneless.** Dự án không nạp `zone.js` thì `fakeAsync` và `tick` không dùng được, và view chỉ cập nhật qua signal, `async` pipe hoặc `markForCheck`. Kiểm `angular.json` và `app.config.ts` trước.
- **Nx.** Có `nx.json` thì dùng `npx nx build <project>` và `npx nx test <project>`.
