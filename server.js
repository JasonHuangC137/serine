const express = require('express');
const { Pool } = require('pg');
const app = express();
const port = 3000;

// --- 数据库连接配置 (从环境变量中读取，适配 Docker Compose 或 EC2 环境) ---
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.POSTGRES_USER || 'user',
  password: process.env.POSTGRES_PASSWORD || 'password',
  database: process.env.POSTGRES_DB || 'tododb',
  port: process.env.DB_PORT || 5432,
  // 增加连接池限制，避免过多连接
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// 随机任务列表
const randomTasks = [
    "学习 Docker Compose 的进阶用法",
    "配置 AWS EC2 安全组和 VPC",
    "查看 Express.js 的最新更新",
    "写一份简单的前端 README 文件",
    "备份所有的重要数据",
    "思考下一个项目的创意",
    "给同事发送友好的问候邮件"
];

// --- 中间件 ---
app.use(express.json());

// 允许 CORS 跨域请求（在本地或 EC2 上运行前端时需要）
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); // 实际生产环境应限制来源
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// --- 数据库初始化和连接测试 ---
async function initDb() {
  console.log('Attempting to connect to the database...');
  let client;
  try {
    client = await pool.connect();
    // 创建 tasks 表（如果不存在）
    await client.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        description VARCHAR(255) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Database connected and tasks table initialized successfully.');
  } catch (err) {
    console.error('Failed to initialize database. Retrying in 5 seconds...', err.message);
    // 如果连接失败，等待 5 秒后重试
    setTimeout(initDb, 5000);
    return;
  } finally {
    if (client) client.release();
  }
}

// --- API 路由 ---

// 1. 获取所有任务 (Read Task)
app.get('/api/tasks', async (req, res) => {
  try {
    // 按照创建时间降序排列
    const result = await pool.query('SELECT id, description FROM tasks ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching tasks:', err);
    res.status(500).json({ error: 'Failed to retrieve tasks.' });
  }
});

// 2. 添加任务 (Manual/Random Add Task)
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

// 3. 删除任务 (Delete Task)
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

// --- 启动服务器 ---
initDb().then(() => {
    app.listen(port, () => {
      console.log(`Express Todo Backend running on http://localhost:${port}`);
      console.log(`Database Host: ${process.env.DB_HOST || 'localhost'}`);
    });
});
