# hvnn-proof-kit

Plugin Claude Code cá nhân cho C#/.NET, React và Angular. Nó giữ ba điều: báo xong thì phải có lệnh chạy thật, thay đổi quan trọng có người soát độc lập, và những gì Claude tự ghi nhớ được rà lại định kỳ.

## Cài đặt

Cần `git`, Node.js 18 trở lên và Claude Code. Repo công khai nên không cần đăng nhập GitHub.

```bash
claude plugin marketplace add HVNN/hvnn-proof-kit
claude plugin install hvnn-proof-kit@hvnn
claude plugin list
```

Nếu lệnh đầu báo lỗi SSH, dùng địa chỉ HTTPS: `claude plugin marketplace add https://github.com/HVNN/hvnn-proof-kit.git`.

Mở phiên mới, hoặc gõ `/reload-plugins` trong phiên đang mở.

Bước nên làm thêm: chép nội dung [templates/CLAUDE.md](templates/CLAUDE.md) vào `~/.claude/CLAUDE.md` (Windows: `%USERPROFILE%\.claude\CLAUDE.md`) và điền từ viết tắt của bạn. Plugin không thể tự nạp file này.

## Có gì bên trong

| Thành phần | Dùng khi nào |
| --- | --- |
| Skill `/hvnn-proof-kit:verify-loop` | Tìm, chạy lệnh build, kiểm kiểu, lint, test; sửa rồi chạy lại. Claude tự dùng khi hợp, hoặc bạn gõ tên |
| Skill `/hvnn-proof-kit:review-lessons` | Rà auto memory của dự án, bạn duyệt từng mục. Chỉ chạy khi bạn gõ |
| Agent `hvnn-proof-kit:reviewer` (Opus) | Soát diff bằng ngữ cảnh mới. Gọi bằng lời hoặc `@agent-hvnn-proof-kit:reviewer` |
| Agent `hvnn-proof-kit:builder` (Sonnet) | Việc rõ phạm vi, làm song song hoặc tách khỏi phiên chính |
| Hook `Stop` | Tự chạy lệnh kiểm trước khi Claude kết thúc lượt, chỉ ở dự án có `.claude/verify.json` |

`reviewer` được dặn chỉ đọc nhưng có Bash để xem diff và chạy test, nên đây là chỉ dẫn, không phải rào chặn kỹ thuật.

## Bật kiểm tự động cho một dự án

Mở Claude Code trong dự án và nói: "bật kiểm tự động cho dự án này". Claude sẽ tìm lệnh, chạy thử, cho bạn xem rồi ghi `.claude/verify.json`. Định dạng và hành vi nằm trong [auto-check.md](plugins/hvnn-proof-kit/skills/verify-loop/references/auto-check.md). Xoá file là tắt.

## Cập nhật

```bash
claude plugin marketplace update hvnn
claude plugin update hvnn-proof-kit@hvnn
```

Plugin cố ý không khai `version`, nên mỗi commit được tính là một bản mới. Muốn tự cập nhật: `/plugin`, tab Marketplaces, chọn `hvnn`, bật auto-update.

## Thêm ngôn ngữ

1. Tạo `plugins/hvnn-proof-kit/skills/verify-loop/references/stacks/<tên>.md`, gồm lệnh thường dùng và các bẫy khiến lệnh báo đạt nhầm.
2. Thêm một dòng trỏ tới file đó trong `skills/verify-loop/SKILL.md`.

Hook không cần sửa, vì nó chỉ chạy lệnh khai trong từng dự án.

## Phát triển

```bash
claude --plugin-dir ./plugins/hvnn-proof-kit                # dùng thử bản đang sửa
node --test plugins/hvnn-proof-kit/tests/verify-gate.test.mjs
claude plugin validate ./plugins/hvnn-proof-kit
claude plugin eval ./plugins/hvnn-proof-kit --runs 1        # gọi mô hình thật, tính vào hạn mức
```

Eval chạy mỗi ca cả khi có và không có plugin. Phần nào không làm điểm khác đi thì nên bỏ.

## Nguồn

Ý tưởng khởi đầu từ [agent-kit](https://github.com/nhattamgithub1999/agent-kit) (MIT). Nội dung và code ở đây được viết lại.
