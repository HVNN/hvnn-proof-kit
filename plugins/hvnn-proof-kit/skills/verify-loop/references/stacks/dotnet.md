# C#/.NET

Lệnh thường dùng, chạy ở thư mục có `*.sln` hoặc `*.slnx`:

- Build: `dotnet build --nologo -v q`
- Test: `dotnet test --nologo`, thêm `--no-build` nếu vừa build cùng cấu hình
- Định dạng: `dotnet format --verify-no-changes`, chỉ khi dự án đã dùng `dotnet format`

Bẫy:

- **Hai bộ chạy test.** Từ .NET 10, `global.json` có `"test": { "runner": "Microsoft.Testing.Platform" }` thì `dotnet test` dùng cú pháp khác: chỉ định dự án bằng `--project` hoặc `--solution`, và bộ lọc tuỳ framework test. Không có mục này thì là VSTest, dùng `--filter "FullyQualifiedName~Ten"`. Xem `global.json` trước khi thêm tham số.
- **Lọc không trúng test nào.** VSTest có thể vẫn trả exit code 0. Đọc số test đã chạy.
- **`--no-build` sau khi sửa code** sẽ test bản cũ. Chỉ dùng khi vừa build xong.
- **Nhiều `TargetFrameworks`.** Test chạy từng framework; một dòng "Passed!" chưa phải là tất cả.
- **Migration EF Core.** Đổi entity thì kiểm có thiếu migration không bằng `dotnet ef migrations has-pending-model-changes` (EF Core 8 trở lên). Không tự chạy `dotnet ef database update` khi chưa biết chuỗi kết nối trỏ tới đâu.
- **File bị khoá trên Windows.** Lỗi MSB3021 hoặc MSB3027 thường do ứng dụng đang chạy giữ DLL, không phải do code. Báo người dùng tắt ứng dụng thay vì sửa dự án.
