FROM node:18-alpine

WORKDIR /app

# 複製 package.json 和 package-lock.json (如果存在)
COPY package*.json ./

# 安裝依賴
RUN npm install --production

# 複製應用程式代碼
COPY . .

# 創建 data 目錄用於 SQLite
RUN mkdir -p data

# 暴露端口
EXPOSE 3000

# 啟動應用程式
CMD ["npm", "start"]