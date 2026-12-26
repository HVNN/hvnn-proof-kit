---
name: verify-loop
description: Tìm đúng lệnh build, kiểm kiểu, lint và test của dự án (C#/.NET, React, Angular và ngôn ngữ khác), chạy, sửa lỗi rồi chạy lại đến khi đạt, và báo bằng output thật. Dùng sau khi sửa code, khi người dùng hỏi "chạy test", "kiểm tra lại", "build có lỗi không", "đã xong chưa", hoặc muốn bật kiểm tự động (.claude/verify.json) cho dự án.
---

# Kiểm bằng lệnh thật

Mục tiêu là để câu "đã xong" dựa trên một lệnh vừa chạy, không dựa trên việc code trông có vẻ đúng.

## 1. Tìm lệnh

Lấy từ nguồn đầu tiên có câu trả lời:

1. `.claude/verify.json` của dự án.
2. `CLAUDE.md`, `README`, `CONTRIBUTING`.
3. File CI (`.github/workflows`, `azure-pipelines.yml`, `.gitlab-ci.yml`). Đây là định nghĩa "đạt" mà nhóm đang dùng.
4. Manifest: `package.json` scripts, `*.sln`, `*.slnx`, `*.csproj`, `angular.json`.

Suy lệnh từ manifest thì nói rõ là suy ra. Không tìm được lệnh nào thì hỏi người dùng.

Đọc nội dung script trước khi chạy lần đầu. Script tên `test` hay `verify` vẫn có thể deploy, xoá dữ liệu hoặc chạy migration vào cơ sở dữ liệu thật; gặp loại đó thì hỏi trước.

Đọc file ứng với công nghệ của phần vừa đổi, vì mỗi loại có vài bẫy khiến lệnh báo đạt mà thực ra chưa kiểm:

- C#/.NET: [references/stacks/dotnet.md](references/stacks/dotnet.md)
- React: [references/stacks/react.md](references/stacks/react.md)
- Angular: [references/stacks/angular.md](references/stacks/angular.md)

Công nghệ khác thì làm theo cùng thứ tự tìm lệnh ở trên.

## 2. Chạy và sửa

Chạy từ rẻ đến đắt: kiểm kiểu hoặc build, lint, test của phần bị ảnh hưởng, rồi cả bộ test nếu thời gian cho phép. Khi hỏng, sửa nguyên nhân rồi chạy lại đúng phần vừa hỏng trước.

- Không xoá, bỏ qua hay nới lỏng test để qua. Nếu tin rằng test sai, giải thích và để người dùng quyết định.
- Muốn biết một lỗi có từ trước hay không, chạy cùng lệnh trên bản gốc trong một `git worktree` tạm. Đừng `git stash` thay đổi của người dùng.
- Sau ba lần sửa mà cùng lỗi vẫn còn, dừng và báo những gì đã thử.

## 3. Báo cáo

Nêu lệnh đã chạy và dòng tổng kết thật của nó, ví dụ số test đạt và hỏng. Phần nào chưa chạy, vì thiếu công cụ hay thiếu môi trường, thì nói là chưa chạy. Kiểm xem số test có lớn hơn 0 không trước khi coi là đạt.

## Bật kiểm tự động

Khi người dùng muốn các lệnh này tự chạy mỗi lần Claude kết thúc lượt, làm theo [references/auto-check.md](references/auto-check.md).
