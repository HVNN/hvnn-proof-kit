# Bật kiểm tự động cho một dự án

Hook `Stop` của hvnn-proof-kit đọc `.claude/verify.json` ở gốc repo git. Có file thì hook chạy, xoá file là tắt.

1. Tìm lệnh như trong SKILL.md và chạy thử từng lệnh một lần. Chỉ khai lệnh đã đạt trên code hiện tại, nếu không Claude sẽ bị giữ lại vì lỗi có sẵn.
2. Chọn lệnh nhanh, lý tưởng là dưới một phút: build, kiểm kiểu, unit test. Để test end-to-end và test cần cơ sở dữ liệu cho CI.
3. Cho người dùng xem nội dung rồi ghi file.

```json
{
  "checks": [
    {
      "name": "API build",
      "command": "dotnet build Api.sln --nologo -v q",
      "paths": ["**/*.{cs,csproj,props,targets,razor}"]
    },
    {
      "name": "Web kiểm kiểu",
      "command": "npx tsc -b --noEmit",
      "cwd": "web",
      "paths": ["web/**/*.{ts,tsx}", "web/package.json"],
      "timeoutSeconds": 120
    }
  ]
}
```

| Trường | Ý nghĩa |
| --- | --- |
| `command` | Bắt buộc. Chạy qua shell mặc định: `cmd.exe` trên Windows, `sh` trên macOS và Linux |
| `name` | Tên hiện trong thông báo |
| `cwd` | Thư mục chạy, tính từ gốc repo |
| `paths` | Chỉ chạy khi có file khớp bị đổi, tính từ gốc repo. Bỏ trống là chạy khi có bất kỳ file nào đổi |
| `timeoutSeconds` | Mặc định 300. Tổng mọi lệnh tối đa 14 phút |

Hành vi: các lệnh chạy theo thứ tự và dừng ở lệnh hỏng đầu tiên. Khi hỏng, Claude nhận output và sửa tiếp, tối đa ba lần mỗi lượt. Sau đó người dùng thấy cảnh báo là code chưa đạt.

File này chứa lệnh sẽ tự chạy trên máy, nên soát nó như soát một script trước khi dùng repo của người khác.
