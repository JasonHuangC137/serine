const express = require('express');
const Database = require('./database');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;

// 初始化數據庫
const database = new Database();

// 隨機任務列表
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

// 處理 OPTIONS 預檢請求
app.options('*', (req, res) => {
    res.sendStatus(200);
});

// --- API 路由：提供靜態 HTML 文件 ---
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html')); 
});

// --- 數據庫初始化 ---
async function initDb() {
  console.log(`Initializing ${database.dbType} database...`);
  try {
    await database.connect();
    console.log('Database connected and initialized successfully.');
  } catch (err) {
    console.error('FATAL: Database connection failed.', err.message);
    process.exit(1);
  }
}

// --- API 路由 ---

// 1. 獲取所有任務
app.get('/api/tasks', async (req, res) => {
  try {
    const tasks = await database.getAllTasks();
    res.json(tasks);
  } catch (err) {
    console.error('Error fetching tasks:', err);
    res.status(500).json({ error: 'Failed to retrieve tasks.' });
  }
});

// 2. 添加任務
app.post('/api/tasks', async (req, res) => {
  let { description, isRandom } = req.body;
  
  if (isRandom) {
    description = randomTasks[Math.floor(Math.random() * randomTasks.length)];
  }

  if (!description) {
    return res.status(400).json({ error: 'Task description is required.' });
  }

  try {
    const newTask = await database.addTask(description);
    res.status(201).json(newTask);
  } catch (err) {
    console.error('Error adding task:', err);
    res.status(500).json({ error: 'Failed to add task.' });
  }
});

// 3. 刪除任務
app.delete('/api/tasks/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await database.deleteTask(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    res.status(200).json({ id: result.id, message: 'Task deleted successfully.' });
  } catch (err) {
    console.error('Error deleting task:', err);
    res.status(500).json({ error: 'Failed to delete task.' });
  }
});

// 優雅關閉
process.on('SIGINT', () => {
  console.log('Shutting down gracefully...');
  database.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('Shutting down gracefully...');
  database.close();
  process.exit(0);
});

// --- 啟動服務器 ---
initDb().then(() => {
    app.listen(port, '0.0.0.0', () => {
      console.log(`Express Todo Backend running on http://0.0.0.0:${port}`);
      console.log(`Database Type: ${database.dbType}`);
    });
});
