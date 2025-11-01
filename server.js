const express = require('express');
const { Pool } = require('pg');
const path = require('path');
const app = express();
const port = 3000;

// --- 数据库连接配置 ---
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.POSTGRES_USER || 'user',
  password: process.env.POSTGRES_PASSWORD || 'password',
  database: process.env.POSTGRES_DB || 'tododb',
  port: process.env.DB_PORT || 5432,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// 随机任务列表
const randomTasks = [
    "學習 Docker Compose 的進階用法",
    "配置 AWS EC2 安全組和 VPC",
    "查看 Express.js 的最新更新",
    "寫一份簡單的前端 README 文件",
    "備份所有的重要數據",
    "思考下一個項目的創意",
    "給同事發送友好的問候郵件"
];

// --- 中間件 ---
app.use(express.json());

// 允許 CORS 跨域請求
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); 
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// --- **新增：處理 OPTIONS 預檢請求** ---
// 確保所有路由在預檢時能返回 200 OK 狀態，讓瀏覽器允許發送真正的請求
app.options('*', (req, res) => {
    res.sendStatus(200);
});
// ------------------------------------------

// --- API 路由：提供靜態 HTML 文件 (要求二) ---
// 當用戶訪問根路徑 '/' 時，返回 index.html
app.get('/', (req, res) => {
  // path.join(__dirname, 'index.html') 指向容器 /app 目录下的 index.html
  res.sendFile(path.join(__dirname, 'index.html')); 
});


// --- 數據庫初始化和連接測試 (要求一：移除內部重試邏輯) ---
// 此函數只運行一次，因為 Docker Compose 已經確保 DB 是 healthy 的
async function initDb() {
  console.log('Attempting to connect to the database...');
  let client;
  try {
    client = await pool.connect();
    // 創建 tasks 表（如果不存在）
    await client.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        description VARCHAR(255) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Database connected and tasks table initialized successfully.');
  } catch (err) {
    // 如果連接失敗 (此時極少發生，除非配置錯誤)，則直接拋出錯誤，讓容器退出。
    // Docker Compose 的 restart 策略會處理後續重試。
    console.error('FATAL: Database connection failed after waiting for health check.', err.message);
    process.exit(1); // 讓容器退出，等待 Docker Compose 重啟
    return;
  } finally {
    if (client) client.release();
  }
}

// --- API 路由 ---

// 1. 獲取所有任務 (Read Task)
app.get('/api/tasks', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, description FROM tasks ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching tasks:', err);
    res.status(500).json({ error: 'Failed to retrieve tasks.' });
  }
});

// 2. 添加任務 (Manual/Random Add Task)
app.post('/api/tasks', async (req, res) => {
  let { description, isRandom } = req.body;
  
  if (isRandom) {
    description = randomTasks[Math.floor(Math.random() * randomTasks.length)];
  }

  if (!description) {
    return res.status(400).json({ error: 'Task description is required.' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO tasks (description) VALUES ($1) RETURNING id, description',
      [description]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error adding task:', err);
    res.status(500).json({ error: 'Failed to add task.' });
  }
});

// 3. 刪除任務 (Delete Task)
app.delete('/api/tasks/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM tasks WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    res.status(200).json({ id: parseInt(id), message: 'Task deleted successfully.' });
  } catch (err) {
    console.error('Error deleting task:', err);
    res.status(500).json({ error: 'Failed to delete task.' });
  }
});

// --- 啟動服務器 ---
// 在 Docker Compose 確保 DB 健康後，再執行初始化和啟動 Express
initDb().then(() => {
    app.listen(port, () => {
      console.log(`Express Todo Backend running on http://localhost:${port}`);
      console.log(`Database Host: ${process.env.DB_HOST || 'localhost'}`);
    });
});
