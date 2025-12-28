#!/bin/bash

# 切換到 RDS 的腳本
echo "🔄 切換到 AWS RDS..."

# 檢查環境變數
if [ -z "$RDS_ENDPOINT" ] || [ -z "$RDS_USERNAME" ] || [ -z "$RDS_PASSWORD" ]; then
    echo "❌ 請先設置 RDS 環境變數："
    echo "export RDS_ENDPOINT=your-rds-endpoint.region.rds.amazonaws.com"
    echo "export RDS_USERNAME=your-username"
    echo "export RDS_PASSWORD=your-password"
    echo "export RDS_DATABASE=tododb"
    exit 1
fi

# 停止 SQLite 版本
echo "停止 SQLite 版本..."
docker-compose -f docker-compose.sqlite.yaml down

# 啟動 RDS 版本
echo "啟動 RDS 版本..."
docker-compose -f docker-compose.rds.yaml up -d

echo "✅ 已切換到 RDS！"
echo "📊 查看日誌: docker-compose -f docker-compose.rds.yaml logs -f"