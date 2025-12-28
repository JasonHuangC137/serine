#!/bin/bash

# EC2 部署腳本
echo "🚀 開始部署 Todo App 到 EC2..."

# 更新系統
sudo yum update -y

# 安裝 Docker
if ! command -v docker &> /dev/null; then
    echo "安裝 Docker..."
    sudo yum install -y docker
    sudo systemctl start docker
    sudo systemctl enable docker
    sudo usermod -a -G docker ec2-user
fi

# 安裝 Docker Compose
if ! command -v docker-compose &> /dev/null; then
    echo "安裝 Docker Compose..."
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
fi

# 創建應用目錄
mkdir -p ~/todo-app
cd ~/todo-app

# 複製環境變數文件
cp .env.example .env

# 創建 data 目錄
mkdir -p data

# 使用 SQLite 版本啟動
echo "使用 SQLite 啟動應用..."
docker-compose -f docker-compose.sqlite.yaml up -d

echo "✅ 部署完成！"
echo "🌐 應用已在 http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4) 運行"
echo "📊 查看日誌: docker-compose -f docker-compose.sqlite.yaml logs -f"