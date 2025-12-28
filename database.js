const sqlite3 = require('sqlite3').verbose();
const { Pool } = require('pg');
const path = require('path');

class Database {
  constructor() {
    this.dbType = process.env.DB_TYPE || 'sqlite';
    this.db = null;
    this.pool = null;
  }

  async connect() {
    if (this.dbType === 'sqlite') {
      return this.connectSQLite();
    } else if (this.dbType === 'postgres') {
      return this.connectPostgreSQL();
    }
    throw new Error(`Unsupported database type: ${this.dbType}`);
  }

  connectSQLite() {
    return new Promise((resolve, reject) => {
      const dbPath = process.env.SQLITE_PATH || path.join(__dirname, 'data', 'todo.db');
      
      // 確保 data 目錄存在
      const fs = require('fs');
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      this.db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          console.error('SQLite connection error:', err);
          reject(err);
        } else {
          console.log('Connected to SQLite database');
          this.initSQLiteTables().then(resolve).catch(reject);
        }
      });
    });
  }

  async connectPostgreSQL() {
    this.pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.POSTGRES_USER || 'user',
      password: process.env.POSTGRES_PASSWORD || 'password',
      database: process.env.POSTGRES_DB || 'tododb',
      port: process.env.DB_PORT || 5432,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    const client = await this.pool.connect();
    await this.initPostgresTables(client);
    client.release();
    console.log('Connected to PostgreSQL database');
  }

  async initSQLiteTables() {
    return new Promise((resolve, reject) => {
      const createTableSQL = `
        CREATE TABLE IF NOT EXISTS tasks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          description TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `;
      
      this.db.run(createTableSQL, (err) => {
        if (err) {
          reject(err);
        } else {
          console.log('SQLite tasks table initialized');
          resolve();
        }
      });
    });
  }

  async initPostgresTables(client) {
    await client.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        description VARCHAR(255) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('PostgreSQL tasks table initialized');
  }

  async getAllTasks() {
    if (this.dbType === 'sqlite') {
      return new Promise((resolve, reject) => {
        this.db.all('SELECT id, description FROM tasks ORDER BY created_at DESC', (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        });
      });
    } else {
      const result = await this.pool.query('SELECT id, description FROM tasks ORDER BY created_at DESC');
      return result.rows;
    }
  }

  async addTask(description) {
    if (this.dbType === 'sqlite') {
      return new Promise((resolve, reject) => {
        this.db.run('INSERT INTO tasks (description) VALUES (?)', [description], function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ id: this.lastID, description });
          }
        });
      });
    } else {
      const result = await this.pool.query(
        'INSERT INTO tasks (description) VALUES ($1) RETURNING id, description',
        [description]
      );
      return result.rows[0];
    }
  }

  async deleteTask(id) {
    if (this.dbType === 'sqlite') {
      return new Promise((resolve, reject) => {
        this.db.run('DELETE FROM tasks WHERE id = ?', [id], function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ changes: this.changes, id: parseInt(id) });
          }
        });
      });
    } else {
      const result = await this.pool.query('DELETE FROM tasks WHERE id = $1 RETURNING id', [id]);
      return { changes: result.rowCount, id: parseInt(id) };
    }
  }

  close() {
    if (this.db) {
      this.db.close();
    }
    if (this.pool) {
      this.pool.end();
    }
  }
}

module.exports = Database;