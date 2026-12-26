# hvnn-proof-kit

Plugin cho Claude Code, giúp câu "xong rồi" của Claude luôn đi kèm bằng chứng. Khi bạn bật kiểm tự động cho một dự án, lệnh build hoặc test sẽ chạy mỗi lần Claude sửa code; nếu hỏng, Claude được giao sửa tiếp thay vì báo xong.

Hiện có hướng dẫn riêng cho **C#/.NET, React và Angular**. Ngôn ngữ khác vẫn dùng được, và [thêm hướng dẫn](#thêm-ngôn-ngữ) chỉ cần một file.

- [Cài đặt](#cài-đặt)
- [Bắt đầu trong 5 phút](#bắt-đầu-trong-5-phút)
- [Làm được những gì](#làm-được-những-gì)
- [Hoạt động ra sao](#hoạt-động-ra-sao)
- [Cấu hình verify.json](#cấu-hình-verifyjson)
- [Cập nhật, tắt, gỡ](#cập-nhật-tắt-gỡ)
- [Lỗi thường gặp](#lỗi-thường-gặp)
- [Giới hạn cần biết](#giới-hạn-cần-biết)
- [Phát triển](#phát-triển)

## Cài đặt

### Cách 1: Claude Code (khuyên dùng)

Cần có [Claude Code](https://code.claude.com/docs/en/setup), `git` và Node.js 18 trở lên. Chạy trong terminal:

```bash
claude plugin marketplace add HVNN/hvnn-proof-kit   # đăng ký nguồn plugin, chỉ làm một lần
claude plugin install hvnn-proof-kit@hvnn           # cài plugin
claude plugin list                                  # phải thấy trạng thái enabled
```

`hvnn-proof-kit` là tên plugin, `hvnn` là tên marketplace, tức danh mục plugin trong repo này.

Đang mở sẵn Claude Code thì gõ các lệnh tương ứng ngay trong phiên:

```text
/plugin marketplace add HVNN/hvnn-proof-kit
/plugin install hvnn-proof-kit@hvnn
/reload-plugins
```

### Cách 2: tài khoản claude.ai

1. Mở [trang Plugins](https://claude.ai/customize/plugins).
2. Chọn **Add**, rồi **Add marketplace**, nhập `HVNN/hvnn-proof-kit`.
3. Chọn plugin `hvnn-proof-kit` và bấm **Add**.

Plugin cài theo cách này cũng tự xuất hiện trong Claude Code ở lần mở sau, với tên `hvnn-proof-kit@synced`, nếu bạn đăng nhập bằng cùng tài khoản. Chỉ nên chọn một trong hai cách, để không có hai bản cùng lúc trên một máy.

Trong chat trên claude.ai, thường chỉ các skill được nạp; agent và hook cần Claude Code hoặc Cowork ([bảng hỗ trợ](https://claude.com/docs/plugins/platform-support)). Plugin này mới nhắm tới Claude Code và chưa được thử ở nơi khác.

### Có trong thư mục plugin của Anthropic không?

Chưa. Đăng lên [thư mục công khai](https://claude.ai/directory) là để người khác tìm thấy plugin; bạn không cần làm vậy để tự dùng. Muốn đăng thì cần gói claude.ai trả phí và gửi qua [cổng nhà phát triển](https://claude.ai/directory/manage), theo [hướng dẫn của Anthropic](https://claude.com/docs/plugins/submit).

### Nên làm thêm: nguyên tắc chung

Plugin không tự nạp được `CLAUDE.md`. Hãy chép nội dung [templates/CLAUDE.md](templates/CLAUDE.md) vào file cá nhân của bạn để Claude theo ở mọi dự án:

- Windows: `%USERPROFILE%\.claude\CLAUDE.md`
- macOS, Linux: `~/.claude/CLAUDE.md`

File mẫu có sẵn chỗ ghi từ viết tắt nội bộ. Điền ở máy bạn, đừng điền vào repo này, vì repo đang công khai.

## Bắt đầu trong 5 phút

1. Mở Claude Code trong một dự án dùng git.
2. Nói: **"Bật kiểm tự động cho dự án này."**
3. Claude tìm lệnh build và test, chạy thử, rồi cho bạn xem nội dung `.claude/verify.json` trước khi ghi.
4. Mở phiên mới và làm việc như bình thường.

Từ đó, khi Claude sửa code và lệnh kiểm đạt, bạn thấy dòng như `hvnn-proof-kit: đạt "API build".`

## Làm được những gì

| Thành phần | Làm gì | Khi nào chạy |
| --- | --- | --- |
| Hook kiểm tự động | Chạy lệnh trong `.claude/verify.json`; hỏng thì đưa lỗi cho Claude sửa | Tự động, khi có file liên quan thay đổi |
| Skill `verify-loop` | Tìm đúng lệnh build, kiểm kiểu, lint, test; chạy, sửa, chạy lại, báo bằng output thật | Claude tự dùng, hoặc gõ `/hvnn-proof-kit:verify-loop` |
| Skill `review-lessons` | Rà lại những gì Claude tự ghi nhớ về dự án: giữ, sửa, xoá | Chỉ khi gõ `/hvnn-proof-kit:review-lessons` |
| Agent `reviewer` | Đọc thay đổi bằng ngữ cảnh mới, đối chiếu yêu cầu gốc, chỉ báo lỗi thật. Dùng Opus | Claude tự gọi cho thay đổi lớn, hoặc bạn yêu cầu |
| Agent `builder` | Làm phần việc đã rõ phạm vi, dừng lại hỏi khi đụng API, schema, xác thực. Dùng Sonnet | Khi có nhiều phần việc độc lập, hoặc bạn yêu cầu |

Ví dụ câu lệnh:

```text
Kiểm tra lại xem build và test có ổn không
Nhờ reviewer soát thay đổi trên nhánh này. Yêu cầu gốc là: ...
Giao builder thêm phân trang cho API /orders, xong khi test OrdersController đạt
```

`verify-loop` có ghi sẵn các bẫy khiến lệnh báo đạt mà thật ra chưa kiểm, chẳng hạn:

- **.NET:** bộ lọc test không trúng test nào vẫn có thể báo thành công; cú pháp `dotnet test` khác đi khi dùng Microsoft.Testing.Platform.
- **React:** `vite build` không kiểm kiểu TypeScript; `tsc --noEmit` không kiểm file nào nếu `tsconfig.json` chỉ chứa `references`.
- **Angular:** `ng test` theo dõi file và không tự thoát; `tsc` không thấy lỗi trong template HTML.

## Hoạt động ra sao

### Hook kiểm tự động

```mermaid
flowchart TD
    A[Mở phiên: ghi lại trạng thái các file] --> B[Claude làm việc]
    B --> C{Claude định kết thúc lượt.<br/>File liên quan có đổi?}
    C -- Không --> D[Kết thúc bình thường]
    C -- Có --> E[Chạy từng lệnh trong verify.json]
    E -- Đạt hết --> F[Báo lệnh nào đã đạt]
    E -- Có lệnh hỏng --> G{Đã giao sửa 3 lần<br/>trong lượt này?}
    G -- Chưa --> H[Đưa lỗi cho Claude sửa tiếp]
    H --> B
    G -- Rồi --> I[Cảnh báo bạn: code chưa đạt]
```

- **Dự án không có `.claude/verify.json` thì hook không làm gì.**
- Hỏi đáp mà không đổi file thì không phải chờ build.
- File đã sửa dở từ trước khi mở phiên không bị tính là thay đổi mới.
- Nếu Claude giải thích rằng lỗi nằm ngoài phạm vi rồi dừng, hook không hỏi lại cho đến khi code đổi.
- Hook tự gặp trục trặc thì chỉ hiện cảnh báo, không giữ Claude lại.

Hook là một file Node.js, không gọi mô hình và không gửi dữ liệu đi đâu. Nó chỉ chạy các lệnh bạn khai.

### Skill và agent

Claude luôn thấy phần mô tả ngắn của skill và agent, khoảng 260 token mỗi phiên theo ước tính của `claude plugin details`. Nội dung đầy đủ chỉ được nạp khi dùng đến, và hướng dẫn .NET, React, Angular nằm ở file riêng, nên Claude chỉ cần đọc phần hợp với dự án.

Agent chạy trong ngữ cảnh riêng. `reviewer` không thấy cuộc trò chuyện, nên hãy đưa kèm yêu cầu gốc.

### Cấu trúc repo

```text
.claude-plugin/marketplace.json    # danh mục để Claude Code tìm thấy plugin
templates/CLAUDE.md                # mẫu nguyên tắc chung, bạn tự chép về máy
plugins/hvnn-proof-kit/
├── .claude-plugin/plugin.json     # tên và mô tả plugin
├── hooks/hooks.json               # đăng ký hook với Claude Code
├── scripts/verify-gate.mjs        # code của hook
├── skills/
│   ├── verify-loop/               # kèm references/stacks/ cho từng công nghệ
│   └── review-lessons/
├── agents/                        # reviewer.md, builder.md
├── tests/                         # test cho hook
└── evals/                         # so Claude khi có và không có plugin
```

## Cấu hình verify.json

Claude viết file này giúp bạn, nhưng bạn có thể tự sửa. Đặt ở `.claude/verify.json` tại gốc repo git:

```json
{
  "checks": [
    {
      "name": "API build",
      "command": "dotnet build Api.sln --nologo -v q",
      "paths": ["**/*.{cs,csproj}"]
    },
    {
      "name": "Web test",
      "command": "npx ng test --no-watch --no-progress",
      "cwd": "web",
      "paths": ["web/src/**"],
      "timeoutSeconds": 120
    }
  ]
}
```

| Trường | Ý nghĩa |
| --- | --- |
| `command` | Bắt buộc. Lệnh cần chạy, đạt khi exit code bằng 0 |
| `name` | Tên hiện trong thông báo |
| `cwd` | Thư mục chạy lệnh, tính từ gốc repo |
| `paths` | Chỉ chạy khi file khớp bị đổi, tính từ gốc repo. Bỏ trống là file nào đổi cũng chạy |
| `timeoutSeconds` | Mặc định 300 |

Nên khai lệnh nhanh, lý tưởng là dưới một phút, và chỉ khai lệnh đang đạt. Để test end-to-end cho CI. Commit file này nếu muốn cả nhóm dùng chung.

## Cập nhật, tắt, gỡ

```bash
# Cập nhật
claude plugin marketplace update hvnn
claude plugin update hvnn-proof-kit@hvnn

# Tắt tạm và bật lại
claude plugin disable hvnn-proof-kit@hvnn
claude plugin enable hvnn-proof-kit@hvnn

# Gỡ hẳn
claude plugin uninstall hvnn-proof-kit@hvnn
claude plugin marketplace remove hvnn
```

Muốn tự cập nhật: gõ `/plugin`, vào tab **Marketplaces**, chọn `hvnn` rồi bật auto-update. Mỗi commit trên nhánh `main` là một bản mới.

Chỉ muốn tắt kiểm tự động ở một dự án thì xoá `.claude/verify.json` của dự án đó.

## Lỗi thường gặp

| Hiện tượng | Cách xử lý |
| --- | --- |
| `marketplace add` báo lỗi SSH | Dùng địa chỉ đầy đủ: `claude plugin marketplace add https://github.com/HVNN/hvnn-proof-kit.git` |
| Cài rồi mà không thấy lệnh `/hvnn-proof-kit:...` | Gõ `/reload-plugins` hoặc mở phiên mới |
| Hook không chạy | Kiểm `node --version`; dự án phải là repo git và có `.claude/verify.json` ở gốc; file bị đổi phải khớp `paths` |
| Báo `không chạy được lệnh kiểm` | `.claude/verify.json` sai cú pháp hoặc thiếu trường; phần sau dấu hai chấm nói rõ lỗi |
| Build .NET lỗi file bị khoá (MSB3021, MSB3027) | Tắt ứng dụng đang chạy rồi thử lại |

## Giới hạn cần biết

- **Chưa thử đủ.** Hook có 14 test và việc cài đã được thử trên Linux. Windows, dự án .NET, React, Angular thật và bộ eval thì chưa được chạy.
- **Đạt lệnh kiểm không có nghĩa là đúng yêu cầu.** Hook chỉ biết điều mà lệnh của bạn kiểm được.
- **`reviewer` chỉ đọc theo lời dặn.** Nó có Bash để xem diff và chạy test, nên đây không phải rào chặn kỹ thuật.
- **`verify.json` chứa lệnh sẽ tự chạy trên máy.** Đọc file này trước khi dùng Claude Code trong repo của người khác.

## Phát triển

```bash
claude --plugin-dir ./plugins/hvnn-proof-kit                     # dùng thử bản đang sửa
node --test plugins/hvnn-proof-kit/tests/verify-gate.test.mjs    # test hook
claude plugin validate ./plugins/hvnn-proof-kit                  # kiểm cấu trúc
claude plugin eval ./plugins/hvnn-proof-kit --runs 1             # gọi mô hình thật, tính vào hạn mức
```

`validate` sẽ cảnh báo thiếu `version`. Đây là chủ ý: không khai thì mỗi commit được tính là một bản mới.

### Thêm ngôn ngữ

1. Tạo `plugins/hvnn-proof-kit/skills/verify-loop/references/stacks/<tên>.md`, gồm lệnh thường dùng và các bẫy khiến lệnh báo đạt nhầm.
2. Thêm một dòng trỏ tới file đó trong [verify-loop/SKILL.md](plugins/hvnn-proof-kit/skills/verify-loop/SKILL.md).

Hook không cần sửa.

## Nguồn và giấy phép

Ý tưởng khởi đầu từ [agent-kit](https://github.com/nhattamgithub1999/agent-kit); nội dung và code ở đây được viết lại. Giấy phép [MIT](LICENSE).
