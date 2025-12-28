# Todo App - SQLite to RDS Migration

這是一個可以在 EC2 上直接運行的 Todo 應用，支援 SQLite 和 PostgreSQL RDS 之間的無縫切換。

## 快速部署到 EC2

### 1. 使用 SQLite (預設)
```bash
# 上傳代碼到 EC2
scp -r . ec2-user@your-ec2-ip:~/todo-app

# SSH 到 EC2
ssh ec2-user@your-ec2-ip

# 執行部署腳本
cd ~/todo-app
chmod +x deploy-ec2.sh
./deploy-ec2.sh
```

### 2. 手動部署
```bash
# 安裝 Docker 和 Docker Compose
sudo yum update -y
sudo yum install -y docker
sudo systemctl start docker
sudo systemctl enable docker

# 啟動應用 (SQLite 版本)
docker-compose -f docker-compose.sqlite.yaml up -d
```

## 切換到 AWS RDS

### 1. 創建 RDS 實例
```bash
# 在 AWS Console 創建 PostgreSQL RDS 實例
# 記錄: endpoint, username, password, database name
```

### 2. 設置環境變數並切換
```bash
# 設置 RDS 連接資訊
export RDS_ENDPOINT=your-rds-endpoint.region.rds.amazonaws.com
export RDS_USERNAME=your-username
export RDS_PASSWORD=your-password
export RDS_DATABASE=tododb

# 執行切換腳本
chmod +x switch-to-rds.sh
./switch-to-rds.sh
```

### 3. 手動切換
```bash
# 停止 SQLite 版本
docker-compose -f docker-compose.sqlite.yaml down

# 啟動 RDS 版本
docker-compose -f docker-compose.rds.yaml up -d
```

## 架構特點

- **雙數據庫支援**: 同一套代碼支援 SQLite 和 PostgreSQL
- **環境變數控制**: 通過 `DB_TYPE` 切換數據庫類型
- **數據持久化**: SQLite 文件保存在 `./data` 目錄
- **零停機切換**: 可以在 SQLite 和 RDS 之間快速切換

## 環境變數

```bash
# SQLite 模式 (預設)
DB_TYPE=sqlite
SQLITE_PATH=./data/todo.db

# PostgreSQL/RDS 模式
DB_TYPE=postgres
DB_HOST=your-rds-endpoint
POSTGRES_USER=username
POSTGRES_PASSWORD=password
POSTGRES_DB=tododb
```

## 常用命令

```bash
# 查看日誌
docker-compose -f docker-compose.sqlite.yaml logs -f
docker-compose -f docker-compose.rds.yaml logs -f

# 重啟服務
docker-compose -f docker-compose.sqlite.yaml restart
docker-compose -f docker-compose.rds.yaml restart

# 停止服務
docker-compose -f docker-compose.sqlite.yaml down
docker-compose -f docker-compose.rds.yaml down
```
