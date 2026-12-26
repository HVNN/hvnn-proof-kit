---
name: review-lessons
description: Rà lại auto memory của dự án hiện tại, kiểm từng mục còn đúng không và để người dùng duyệt từng thay đổi.
disable-model-invocation: true
allowed-tools: Read Grep Glob
---

# Rà soát bài học đã lưu

Claude Code tự ghi memory trong lúc làm việc. Mục sai hoặc lỗi thời sẽ làm lệch các phiên sau, nên thỉnh thoảng cần rà lại.

1. Tìm thư mục auto memory của dự án này. Đường dẫn thường có trong chỉ dẫn hệ thống của phiên; mặc định là `~/.claude/projects/<dự án>/memory/`. Đọc `MEMORY.md` và các file nó trỏ tới. Không có gì thì báo vậy và dừng.
2. Kiểm từng mục với code hiện tại: file, lệnh, hàm được nhắc còn tồn tại không, nhận định còn đúng không. Ghi bằng chứng `file:dòng`.
3. Đưa một bảng gồm: mục, đề xuất, bằng chứng. Đề xuất là một trong bốn:
   - **Giữ**: còn đúng và khó suy ra từ code.
   - **Sửa**: đúng một phần, kèm câu mới.
   - **Xoá**: sai, lỗi thời, trùng, hoặc đọc code là thấy ngay.
   - **Chuyển vào CLAUDE.md**: quy tắc mà mọi phiên hoặc cả nhóm cần.
   Mục không kiểm được bằng code, như sở thích của người dùng, thì hỏi thay vì đoán.
4. Chờ người dùng duyệt, rồi chỉ áp dụng những mục được duyệt. Cập nhật `MEMORY.md` để không còn dòng nào trỏ tới file đã xoá.
