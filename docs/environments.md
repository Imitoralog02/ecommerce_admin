# API URL theo môi trường admin

Các default public đã version hóa: `.env.development`, `.env.staging`,
`.env.production`. Giá trị riêng override trong `.env.<mode>.local` (Git ignore)
hoặc biến môi trường CI; biến đã có trong process ưu tiên hơn file. Không đặt
password/JWT secret/Android signing key trong VITE_* vì chúng được bundle vào
JavaScript client. API_PROXY_TARGET không có prefix VITE_ và chỉ dùng ở Vite.
Phiên và hàng đợi logout staging/production có key sessionStorage riêng theo
mode; tên key dev giữ nguyên để không mất phiên local đang dùng. Nên triển khai
mỗi môi trường ở origin/hostname riêng và không dùng dữ liệu production làm QA.

| Lệnh | Mode | Mặc định |
| --- | --- | --- |
| npm run dev | development | /api/v1 qua Vite proxy localhost8080 |
| npm run build:dev | development | dùng cho kiểm tra local HTTP |
| npm run build:staging | staging | /api/v1 cùng origin, webserver HTTPS phải proxy đến staging Gateway |
| npm run build:production hoặc npm run build | production | /api/v1 cùng origin, webserver HTTPS phải proxy đến production Gateway |

Ví dụ `.env.staging.local` nếu API nằm ở host riêng (thay bằng URL thật):

```dotenv
VITE_API_BASE_URL=https://staging-api.your-domain.tld/api/v1
```

Dev dùng backend local khác cổng: `.env.development.local`:

```dotenv
VITE_API_BASE_URL=/api/v1
API_PROXY_TARGET=http://localhost:8080
```

`loadEnv` đọc đúng mode cho proxy. Sau thay env, restart Vite/build lại. Vite
proxy chỉ hoạt động khi chạy dev server; file dist không mang theo một Gateway.
Giữ `/api/v1` cùng origin khi deploy sẽ cần cấu hình reverse proxy thực tế, ví dụ
nginx trong HTTPS server block sau khi đã có domain/certificate:

```nginx
location /api/v1/ {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
}
location / {
    try_files $uri $uri/ /index.html;
}
```

Đây là snippet cho deployment riêng, không bật/chỉnh server trên máy hiện tại.
Nếu API khác origin cần cấu hình CORS phía backend phù hợp. Staging và
production phải trỏ hạ tầng/DB riêng, không chỉ đổi tên mode trước DB chính.

Build/runtime từ chối URL API HTTP/localhost/emulator trong staging/production,
sai `/api/v1`, user:password, query hoặc fragment. Trang admin staging/production
cũng phải phục vụ bằng HTTPS. Muốn preview local HTTP dùng build:dev, không bỏ
guard production. Guard không tự cấp TLS, chứng minh DNS/API đang sống hay
thay thế cấu hình webserver. Kiểm tra sau deploy bằng endpoint health/public và
tài khoản QA của đúng môi trường trước dùng tài khoản nghiệp vụ.

Theo [Vite Env Variables and Modes](https://vite.dev/guide/env-and-mode).
