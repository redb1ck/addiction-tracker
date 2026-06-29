const sqlite3 = require("sqlite3").verbose();
const fs = require("fs");
const path = require("path");

const dbPath = path.resolve(
  __dirname,
  process.env.DATABASE_PATH || "../database/tracker.db"
);

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.log("Ошибка подключения к SQLite:", err.message);
    return;
  }

  console.log("SQLite подключен");
  console.log(dbPath);
});

module.exports = db;
