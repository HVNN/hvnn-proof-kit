# React

Dùng trình quản lý gói theo lockfile: `package-lock.json` là npm, `pnpm-lock.yaml` là pnpm, `yarn.lock` là yarn, `bun.lock` là bun. Ưu tiên script có sẵn trong `package.json`.

- Kiểm kiểu: `npx tsc --noEmit`, hoặc `npx tsc -b` khi `tsconfig.json` chỉ chứa `references` (thêm `--noEmit` nếu bản TypeScript của dự án cho phép)
- Lint: script `lint` của dự án
- Test: `npx vitest run` hoặc `CI=1 npx jest`
- Build: script `build`

Bẫy:

- **Vite không kiểm kiểu.** `vite build` chỉ chuyển mã, nên build đạt mà vẫn có thể sai kiểu. Chạy thêm `tsc`.
- **`tsc --noEmit` trên tsconfig kiểu "solution"** (mẫu Vite mặc định, `"files": []` cùng `references`) không kiểm file nào mà vẫn đạt. Dùng `tsc -b`.
- **Chế độ theo dõi.** `vitest` không có `run` sẽ chờ mãi khi chạy trong terminal tương tác.
- **Test đạt nhưng giao diện hỏng.** jsdom không tính bố cục. Đổi giao diện thì mở trang thật nếu có công cụ trình duyệt; nếu không, nói rõ là chưa xem trên trình duyệt.
- **Cảnh báo `act(...)` và cập nhật sau unmount** trong output test thường là lỗi bất đồng bộ thật, đừng bỏ qua vì test vẫn xanh.
