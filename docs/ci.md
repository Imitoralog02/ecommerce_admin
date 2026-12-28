# Admin CI

Workflow `.github/workflows/ci.yml` chạy trên GitHub khi push, pull request hoặc
workflow_dispatch. Repo admin độc lập với backend; commit/push file vào đúng
ecommerce_admin. Workflow dùng Ubuntu24.04/Node24, action ghim SHA, contents:read,
không giữ checkout credentials, không deploy và không dùng secret/tài khoản thật.

Trên checkout mới:

```powershell
npm ci --no-audit --no-fund
node tools/ci.mjs
```

Nếu Vite đang chạy trên checkout đó, chạy npm ci trên một bản sao/checkout riêng
để không thay node_modules của server hiện tại. Nếu dependency đã cài, runner CI
không reinstall mà chỉ chạy các kiểm tra và xuất file riêng.

Pipeline thực hiện:

- ESLint và TypeScript cho app, test, config CI.
- Vitest qua config CI riêng: allowOnly=false, passWithNoTests=false,
  JSON/JUnit report; guard từ chối skip/todo/fail hoặc báo cáo thiếu assertion.
- Build staging và production vào `.ci-dist/`, báo cáo ở `.ci-reports/`.

CI config dùng envDir=false và API `/api/v1`, không đọc dotenv local/proxy dev.
Setup test mock fetch và dùng jsdom storage riêng; không login hoặc gửi request
nghiệp vụ vào Gateway. Giữ nguyên package.json/lock, Vite dev config, source phiên
và browser session. Npm ci dùng lockfile để cài dependency; xem
[hướng dẫn npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci).

Báo cáo được upload kể cả khi test thất bại; static build chỉ upload khi pipeline
đạt. Artifact giữ7 ngày. Không upload `.env`, node_modules hoặc dump/token thật.
Các lượt cũ cùng branch/PR bị hủy để giảm kết quả lỗi thời. Nếu muốn chặn merge,
owner có thể đặt job thành required check sau run đầu; workflow không tự sửa
branch protection. Không dùng pull_request_target để chạy code PR với quyền cao.

Nghiệm thu local trong bản sao không có dotenv: npm ci218 package,138 test/17
file không skip/fail,3 Node report-guard tests, ESLint/TS và2 build đều đạt.
Workflow qua actionlint1.7.12. Chunk chính hơn500kB là warning đã có; không đổi
layout/logic ứng dụng để che warning trong công việc CI này. Workflow đã được push và hosted run đầu tiên đạt trên GitHub (xem bên dưới).

Backend có workflow riêng với PostgreSQL/Redis và database UUID trên container
riêng. CI admin không cần kết nối backend đang chạy. Device smoke/checkout thật,
staging HTTPS và triển khai là các bước khác, không được suy ra từ unit tests.

## Hosted run đã xác nhận

Commit `5c50ac8` đã push lên main và [Admin CI run52295759543](https://github.com/Imitoralog02/ecommerce_admin/actions/runs/52295759543)
đạt success. Job logs xác nhận138 tests/17 files,0skip/fail, ESLint/TS,
staging+production builds và upload artifacts. Backend CI tương ứng cũng đạt.
Không có lỗi chức năng cần sửa sau push. Link ghi nhận run đầu; xem tab Actions
để biết trạng thái commit hiện tại. Commit/push không thay runtime/phiên local.