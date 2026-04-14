# GCP VM 배포 가이드

## 1. VM에 접속 후 패키지 설치

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y postgresql postgresql-contrib nodejs npm git
```

## 2. PostgreSQL 설정

```bash
sudo -u postgres psql
```

```sql
CREATE DATABASE fortunedb;
CREATE USER fortuneuser WITH PASSWORD 'your_strong_password';
GRANT ALL PRIVILEGES ON DATABASE fortunedb TO fortuneuser;
\q
```

```bash
# 스키마 적용
psql -U fortuneuser -d fortunedb -h localhost -f /path/to/db/schema.sql
```

## 3. 백엔드 설정

```bash
cd backend
npm install
cp .env.example .env
nano .env   # DB 정보 입력
```

## 4. PM2로 백엔드 상시 실행

```bash
sudo npm install -g pm2
pm2 start server.js --name fortune-api
pm2 save
pm2 startup   # 부팅 시 자동 시작
```

## 5. Nginx 설정 (프론트엔드 서빙 + 리버스 프록시)

```bash
sudo apt install -y nginx
sudo nano /etc/nginx/sites-available/fortune
```

```nginx
server {
    listen 80;
    server_name YOUR_VM_IP;

    # 프론트엔드 정적 파일
    root /var/www/fortune;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # 백엔드 API 프록시
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/fortune /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# 프론트엔드 파일 복사
sudo mkdir -p /var/www/fortune
sudo cp frontend/index.html /var/www/fortune/
```

## 6. GCP 방화벽 규칙 확인

GCP Console → VPC 네트워크 → 방화벽 규칙에서 포트 **80** 허용 확인

## 7. 프론트엔드 API URL 수정

`frontend/index.html`의 `BACKEND_URL` 을 Nginx 사용 시 상대경로로 변경:

```js
// Nginx 리버스 프록시 사용 시 (권장)
const BACKEND_URL = '';   // 빈 문자열 → 같은 도메인의 /api/ 로 요청

// 또는 VM IP 직접 사용 시
const BACKEND_URL = 'http://YOUR_GCP_VM_IP:3000';
```
