const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("./database");
db.all(
  "PRAGMA table_info(users)",
  [],
  (err, rows) => {
    console.log("USERS TABLE:");
    console.table(rows);
  }
);
require("./bot");

const app = express();

const PORT = Number(process.env.PORT) || 5000;
const SECRET = process.env.JWT_SECRET;
const telegramAuthCodes = {};
const axios = require("axios");

const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID;

if (!SECRET || !BOT_TOKEN || !ADMIN_CHAT_ID) {
  throw new Error("JWT_SECRET, BOT_TOKEN and ADMIN_CHAT_ID must be set in server/.env");
}

const ADMIN_TELEGRAM_IDS = new Set(
  String(process.env.ADMIN_TELEGRAM_IDS || ADMIN_CHAT_ID)
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
);

global.telegramAuthCodes = telegramAuthCodes;

const allowedOrigins = String(process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

function isDevelopmentOrigin(origin) {
  try {
    const url = new URL(origin);
    const isLocalHost = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    const isPrivateIp = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname);

    return url.protocol === "http:" && url.port === "5173" && (isLocalHost || isPrivateIp);
  } catch {
    return false;
  }
}

app.use(cors({
  origin(origin, callback) {
    const isAllowed = !origin || !allowedOrigins.length || allowedOrigins.includes(origin) || isDevelopmentOrigin(origin);
    callback(null, isAllowed);
  },
}));
app.use(express.json());

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at TEXT NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      last_login TEXT,
      last_seen_at TEXT,
      session_started_at TEXT,
      is_online INTEGER DEFAULT 0,
      telegram_id TEXT,
      telegram_username TEXT,
      telegram_first_name TEXT,
      telegram_last_name TEXT,
      telegram_photo_url TEXT,
      is_blocked INTEGER DEFAULT 0,
      block_reason TEXT,
      best_record INTEGER DEFAULT 0,
      registration_ip TEXT,
      registration_user_agent TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS habits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      start_date TEXT NOT NULL,
      relapse_count INTEGER DEFAULT 0,
      best_record INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS relapses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      habit_id INTEGER NOT NULL,
      relapse_date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      user_name TEXT NOT NULL,
      message TEXT NOT NULL,
      rating INTEGER,
      status TEXT NOT NULL DEFAULT 'new',
      admin_reply TEXT,
      replied_at TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
});

const feedbackColumns = {
  user_name: "TEXT",
  rating: "INTEGER",
  status: "TEXT NOT NULL DEFAULT 'new'",
  admin_reply: "TEXT",
  replied_at: "TEXT",
};

db.all("PRAGMA table_info(feedback)", [], (err, rows) => {
  if (err) {
    console.error("Не удалось проверить схему feedback:", err.message);
    return;
  }

  const existingColumns = new Set(rows.map((row) => row.name));

  Object.entries(feedbackColumns).forEach(([name, type]) => {
    if (!existingColumns.has(name)) {
      db.run(`ALTER TABLE feedback ADD COLUMN ${name} ${type}`, (alterErr) => {
        if (alterErr) {
          console.error(`Не удалось добавить колонку feedback.${name}:`, alterErr.message);
        }
      });
    }
  });
});

const userColumns = {
  ip_address: "TEXT",
  user_agent: "TEXT",
  last_login: "TEXT",
  last_seen_at: "TEXT",
  session_started_at: "TEXT",
  is_online: "INTEGER DEFAULT 0",
  telegram_id: "TEXT",
  telegram_username: "TEXT",
  telegram_first_name: "TEXT",
  telegram_last_name: "TEXT",
  telegram_photo_url: "TEXT",
  is_blocked: "INTEGER DEFAULT 0",
  block_reason: "TEXT",
  best_record: "INTEGER DEFAULT 0",
  registration_ip: "TEXT",
  registration_user_agent: "TEXT",
};

db.all("PRAGMA table_info(users)", [], (err, rows) => {
  if (err) {
    console.error("Не удалось проверить схему users:", err.message);
    return;
  }

  const existingColumns = new Set(rows.map((row) => row.name));

  Object.entries(userColumns).forEach(([name, type]) => {
    if (!existingColumns.has(name)) {
      db.run(`ALTER TABLE users ADD COLUMN ${name} ${type}`, (alterErr) => {
        if (alterErr) {
          console.error(`Не удалось добавить колонку ${name}:`, alterErr.message);
        }
      });
    }
  });
});

const habitColumns = {
  best_record: "INTEGER DEFAULT 0",
};

db.all("PRAGMA table_info(habits)", [], (err, rows) => {
  if (err) {
    console.error("Failed to inspect habits schema:", err.message);
    return;
  }

  const existingColumns = new Set(rows.map((row) => row.name));

  Object.entries(habitColumns).forEach(([name, type]) => {
    if (!existingColumns.has(name)) {
      db.run(`ALTER TABLE habits ADD COLUMN ${name} ${type}`, (alterErr) => {
        if (alterErr) {
          console.error(`Failed to add habits.${name}:`, alterErr.message);
        }
      });
    }
  });
});

function createToken(userId) {
  return jwt.sign({ id: userId }, SECRET, { expiresIn: "30d" });
}

function toInt(value) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function parseHabitStartDate(value) {
  const text = String(value || "").trim();
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  const today = new Date();
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());

  if (
    year < 1900 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    date.getTime() > todayUtc
  ) {
    return null;
  }

  return date;
}

function isAdminUser(user) {
  if (!user?.username) {
    return false;
  }

  const match = String(user.username).match(/^telegram_(\d+)$/);
  return Boolean(match && ADMIN_TELEGRAM_IDS.has(match[1]));
}

function getBearerToken(req) {
  const header = req.headers.authorization || "";
  const [type, token] = header.split(" ");
  return type === "Bearer" ? token : null;
}

function requireUser(req, res, next) {
  const token = getBearerToken(req);

  if (!token) {
    return res.status(401).json({ error: "Требуется авторизация" });
  }

  try {
    req.auth = jwt.verify(token, SECRET);
    db.get(
      "SELECT is_blocked, block_reason FROM users WHERE id = ?",
      [req.auth.id],
      (err, user) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }

        if (user?.is_blocked) {
          return res.status(403).json({
            error: user.block_reason || "Аккаунт заблокирован",
            block_reason: user.block_reason || "",
          });
        }

        next();
      }
    );
  } catch {
    return res.status(401).json({ error: "Сессия недействительна" });
  }
}

function ensureUserNotBlocked(userId, res, next) {
  db.get(
    "SELECT is_blocked, block_reason FROM users WHERE id = ?",
    [userId],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      if (user?.is_blocked) {
        return res.status(403).json({
          error: user.block_reason || "Аккаунт заблокирован",
          block_reason: user.block_reason || "",
        });
      }

      next();
    }
  );
}

function ensureHabitOwnerNotBlocked(habitId, res, next) {
  db.get(
    `
    SELECT users.is_blocked, users.block_reason
    FROM habits
    INNER JOIN users ON users.id = habits.user_id
    WHERE habits.id = ?
    `,
    [habitId],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      if (user?.is_blocked) {
        return res.status(403).json({
          error: user.block_reason || "Аккаунт заблокирован",
          block_reason: user.block_reason || "",
        });
      }

      next();
    }
  );
}

function getRequestInfo(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "")
    .split(",")[0]
    .trim();

  return {
    ipAddress: forwarded || req.socket.remoteAddress || "Неизвестно",
    userAgent: String(req.headers["user-agent"] || "Неизвестно"),
  };
}





async function notifyAdmin(
  text
) {
console.log("Пытаемся отправить в Telegram");
console.log("CHAT:", ADMIN_CHAT_ID);
  try {

    await axios.post(
      `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
      {
        chat_id:
          ADMIN_CHAT_ID,
        text,
      }
    );

  } catch (error) {

  console.log(
    "ОШИБКА TELEGRAM:"
  );

  console.log(
    error.response?.data ||
    error.message
  );

}

}

async function getTelegramPhotoUrl(telegramId) {
  const bot = global.telegramBot;

  if (!bot || !telegramId) {
    return "";
  }

  try {
    const photos = await bot.getUserProfilePhotos(telegramId, { limit: 1 });
    const sizes = photos.photos?.[0] || [];
    const photo = sizes[sizes.length - 1];

    if (!photo?.file_id) {
      return "";
    }

    return await bot.getFileLink(photo.file_id);
  } catch (error) {
    console.log("Telegram avatar error:", error.message);
    return "";
  }
}

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.post("/presence/heartbeat", requireUser, (req, res) => {
  const now = new Date().toISOString();

  db.run(
    `
    UPDATE users
    SET
      last_seen_at = ?,
      session_started_at = CASE
        WHEN COALESCE(is_online, 0) = 0 THEN ?
        ELSE COALESCE(session_started_at, ?)
      END,
      is_online = 1
    WHERE id = ?
    `,
    [now, now, now, req.auth.id],
    (err) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.json({ ok: true, lastSeenAt: now });
    }
  );
});

app.post("/presence/offline", requireUser, (req, res) => {
  const now = new Date().toISOString();

  db.run(
    "UPDATE users SET last_seen_at = ?, is_online = 0 WHERE id = ?",
    [now, req.auth.id],
    (err) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.json({ ok: true, lastSeenAt: now });
    }
  );
});

app.get("/telegram/avatar/:telegramId", async (req, res) => {
  const telegramId = String(req.params.telegramId || "").trim();

  if (!telegramId) {
    return res.status(404).end();
  }

  const photoUrl = await getTelegramPhotoUrl(telegramId);

  if (!photoUrl) {
    return res.status(404).end();
  }

  res.redirect(photoUrl);
});

app.post("/register", async (req, res) => {
  return res.status(410).json({
    error: "Регистрация доступна только через Telegram",
  });

  try {
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");

    if (!username || !password) {
      return res.status(400).json({ error: "Заполните все поля" });
    }

    if (password.length < 4) {
      return res.status(400).json({ error: "Пароль должен быть не короче 4 символов" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    db.run(
      `
      INSERT INTO users (username, password, created_at)
      VALUES (?, ?, ?)
      `,
      [username, hashedPassword, new Date().toISOString()],
      function (err) {
        if (err) {
          if (err.message.includes("UNIQUE")) {
            return res.status(400).json({ error: "Пользователь уже существует" });
          }

          return res.status(500).json({ error: err.message });
        }
notifyAdmin(
  `Новый пользователь\n\n` +
  `Ник: ${username}\n` +
  `ID: ${this.lastID}\n` +
  `Дата: ${new Date().toLocaleString("ru-RU")}`
);
        res.status(201).json({
          success: true,
          id: this.lastID,
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

app.post("/login", async (req, res) => {
  return res.status(410).json({
    error: "Вход доступен только через Telegram",
  });

  try {
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");

    if (!username || !password) {
      return res.status(400).json({ error: "Введите логин и пароль" });
    }

    db.get("SELECT * FROM users WHERE username = ?", [username], async (err, user) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      if (!user) {
        return res.status(400).json({ error: "Неверный логин или пароль" });
      }

      const valid = await bcrypt.compare(
  password,
  user.password
);

if (!valid) {
  return res.status(400).json({
    error: "Неверный логин или пароль"
  });
}

const ipAddress =
  req.headers["x-forwarded-for"] ||
  req.socket.remoteAddress ||
  "Неизвестно";

const userAgent =
  req.headers["user-agent"] ||
  "Неизвестно";

db.run(
  `
  UPDATE users
  SET
    ip_address = ?,
    user_agent = ?,
    last_login = ?
  WHERE id = ?
  `,
  [
    ipAddress,
    userAgent,
    new Date().toISOString(),
    user.id,
  ],
  (err) => {
    console.log("UPDATE USER");
    console.log(err);
  }
);

res.json({
  token: createToken(user.id),
  user: {
    id: user.id,
    username: user.username,
  },
});
    });
  } catch (error) {
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

app.get("/habits/:userId", (req, res) => {
  const userId = toInt(req.params.userId);

  if (!userId) {
    return res.status(400).json({ error: "Некорректный пользователь" });
  }

  ensureUserNotBlocked(userId, res, () => {
  db.all(
    `
    SELECT id, user_id, title, start_date, relapse_count, created_at
    FROM habits
    WHERE user_id = ?
    ORDER BY id DESC
    `,
    [userId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.json(rows);
    }
  );
  });
});

app.post("/habits", (req, res) => {
  const userId = toInt(req.body.user_id);
  const title = String(req.body.title || "").trim();
  const startDate = String(req.body.start_date || "").trim();
  const parsedStartDate = parseHabitStartDate(startDate);

  if (!userId || !title || !startDate) {
    return res.status(400).json({ error: "Укажите пользователя, название и дату старта" });
  }

  if (!parsedStartDate) {
    return res.status(400).json({ error: "Дата начала должна быть между 1900 годом и сегодняшним днём" });
  }

  ensureUserNotBlocked(userId, res, () => {
  db.run(
    `
    INSERT INTO habits (user_id, title, start_date, relapse_count, created_at)
    VALUES (?, ?, ?, 0, ?)
    `,
    [userId, title, startDate, new Date().toISOString()],
    function (err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.status(201).json({
        id: this.lastID,
        user_id: userId,
        title,
        start_date: startDate,
        relapse_count: 0,
        created_at: new Date().toISOString(),
      });
    }
  );
  });
});

app.delete("/habits/:id", (req, res) => {
  const id = toInt(req.params.id);

  if (!id) {
    return res.status(400).json({ error: "Некорректная привычка" });
  }

  ensureHabitOwnerNotBlocked(id, res, () => {
  db.serialize(() => {
    db.run("DELETE FROM relapses WHERE habit_id = ?", [id]);
    db.run("DELETE FROM habits WHERE id = ?", [id], function (err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.json({ success: true });
    });
  });
  });
});

app.put("/habits/:id/relapse", (req, res) => {
  const id = toInt(req.params.id);
  const today = new Date().toISOString();

  if (!id) {
    return res.status(400).json({ error: "Некорректная привычка" });
  }

  ensureHabitOwnerNotBlocked(id, res, () => {
  db.serialize(() => {
    db.run(
      `
      INSERT INTO relapses (habit_id, relapse_date, created_at)
      VALUES (?, ?, ?)
      `,
      [id, today, today],
      (insertErr) => {
        if (insertErr) {
          return res.status(500).json({ error: insertErr.message });
        }

        db.run(
          `
          UPDATE users
          SET best_record = MAX(
            COALESCE(best_record, 0),
            COALESCE((
              SELECT
                CASE
                  WHEN julianday(?) > julianday(start_date)
                  THEN CAST(julianday(?) - julianday(start_date) AS INTEGER)
                  ELSE 0
                END
              FROM habits
              WHERE id = ?
            ), 0)
          )
          WHERE id = (SELECT user_id FROM habits WHERE id = ?)
          `,
          [today, today, id, id],
          (userBestErr) => {
            if (userBestErr) {
              return res.status(500).json({ error: userBestErr.message });
            }

            db.run(
              `
              UPDATE habits
              SET
                best_record = MAX(
                  COALESCE(best_record, 0),
                  CASE
                    WHEN julianday(?) > julianday(start_date)
                    THEN CAST(julianday(?) - julianday(start_date) AS INTEGER)
                    ELSE 0
                  END
                ),
                start_date = ?,
                relapse_count = relapse_count + 1
              WHERE id = ?
              `,
              [today, today, today, id],
              function (updateErr) {
                if (updateErr) {
                  return res.status(500).json({ error: updateErr.message });
                }

                res.json({
                  success: true,
                  start_date: today,
                });
              }
            );
          }
        );
      }
    );
  });
  });
});

app.put("/habits/:id", (req, res) => {
  req.url = `/habits/${req.params.id}/relapse`;
  app._router.handle(req, res);
});

app.get("/history/:userId", (req, res) => {
  const userId = toInt(req.params.userId);

  if (!userId) {
    return res.status(400).json({ error: "Некорректный пользователь" });
  }

  ensureUserNotBlocked(userId, res, () => {
  db.all(
    `
    SELECT
      relapses.id,
      relapses.relapse_date,
      relapses.created_at,
      habits.title,
      habits.id as habit_id
    FROM relapses
    INNER JOIN habits ON relapses.habit_id = habits.id
    WHERE habits.user_id = ?
    ORDER BY relapses.relapse_date DESC
    `,
    [userId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.json(rows);
    }
  );
  });
});

app.get("/statistics/:userId", (req, res) => {

  const userId = toInt(req.params.userId);

  if (!userId) {
    return res.status(400).json({
      error: "Некорректный пользователь",
    });
  }

  ensureUserNotBlocked(userId, res, () => {
  db.get(
    "SELECT COALESCE(best_record, 0) AS best_record FROM users WHERE id = ?",
    [userId],
    (userErr, user) => {
      if (userErr) {
        return res.status(500).json({
          error: userErr.message,
        });
      }

      db.all(
        "SELECT * FROM habits WHERE user_id = ?",
        [userId],
        (err, habits) => {

          if (err) {
            return res.status(500).json({
              error: err.message,
            });
          }

          const now = Date.now();

          let bestRecord = Math.max(0, Number(user?.best_record) || 0);
          let currentRecord = 0;
          let totalDays = 0;
          let relapses = 0;

          habits.forEach((habit) => {
            const startDate = parseHabitStartDate(habit.start_date);
            const days = startDate
              ? Math.max(0, Math.floor((now - startDate.getTime()) / 86400000))
              : 0;

            totalDays += days;

            relapses +=
              habit.relapse_count || 0;

            const savedBestRecord = Math.max(0, Number(habit.best_record) || 0);
            const habitBestRecord = Math.max(savedBestRecord, days);

            if (habitBestRecord > bestRecord) {
              bestRecord = habitBestRecord;
            }

            if (days > currentRecord) {
              currentRecord = days;
            }

          });

          res.json({
            bestRecord,
            currentRecord,
            relapses,
            totalDays,
            activeHabits:
              habits.length,
          });

        }
      );
    }
  );
  });

});

app.get("/profile/:userId", requireUser, (req, res) => {
  const userId = toInt(req.params.userId);

  if (!userId || Number(req.auth.id) !== userId) {
    return res.status(403).json({ error: "Доступ запрещён" });
  }

  db.get(
    `
    SELECT
      id,
      username,
      created_at,
      last_login,
      telegram_id,
      telegram_username,
      telegram_first_name,
      telegram_last_name,
      telegram_photo_url
    FROM users
    WHERE id = ?
    `,
    [userId],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }

      db.get(
        `
        SELECT
          COUNT(*) AS habits_count,
          COALESCE(SUM(relapse_count), 0) AS relapses_count
        FROM habits
        WHERE user_id = ?
        `,
        [userId],
        (statsErr, stats) => {
          if (statsErr) {
            return res.status(500).json({ error: statsErr.message });
          }

          res.json({ ...user, ...stats });
        }
      );
    }
  );
});

app.post("/feedback", requireUser, (req, res) => {
  const message = String(req.body.message || "").trim();
  const ratingValue = req.body.rating === null || req.body.rating === undefined || req.body.rating === ""
    ? null
    : Number(req.body.rating);

  if (message.length < 3) {
    return res.status(400).json({ error: "Напишите комментарий не короче 3 символов" });
  }

  if (message.length > 2000) {
    return res.status(400).json({ error: "Комментарий не должен превышать 2000 символов" });
  }

  if (ratingValue !== null && (!Number.isInteger(ratingValue) || ratingValue < 1 || ratingValue > 5)) {
    return res.status(400).json({ error: "Оценка должна быть от 1 до 5" });
  }

  const createdAt = new Date().toISOString();

  db.get(
    `
    SELECT username, telegram_username, telegram_first_name, telegram_last_name
    FROM users
    WHERE id = ?
    `,
    [req.auth.id],
    (userErr, user) => {
      if (userErr) {
        return res.status(500).json({ error: userErr.message });
      }

      if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }

      const fullName = [user.telegram_first_name, user.telegram_last_name].filter(Boolean).join(" ");
      const userName = fullName || user.telegram_username || user.username || `Пользователь #${req.auth.id}`;

      db.run(
        `
        INSERT INTO feedback (user_id, user_name, message, rating, status, created_at)
        VALUES (?, ?, ?, ?, 'new', ?)
        `,
        [req.auth.id, userName, message, ratingValue, createdAt],
        function (err) {
          if (err) {
            return res.status(500).json({ error: err.message });
          }

          notifyAdmin(
            `Новый отзыв\n\nПользователь: ${userName}\nID: ${req.auth.id}\n` +
            `Оценка: ${ratingValue || "не указана"}\n\n${message}\n\n` +
            `Дата: ${new Date(createdAt).toLocaleString("ru-RU")}`
          );

          res.status(201).json({
            id: this.lastID,
            userId: Number(req.auth.id),
            userName,
            message,
            rating: ratingValue,
            status: "new",
            createdAt,
          });
        }
      );
    }
  );
});

app.get("/feedback/mine", requireUser, (req, res) => {
  db.all(
    `
    SELECT
      id,
      user_id,
      user_name,
      message,
      rating,
      COALESCE(status, 'new') AS status,
      admin_reply,
      replied_at,
      created_at
    FROM feedback
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
    `,
    [req.auth.id],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.json(rows.map((row) => ({
        id: row.id,
        userId: row.user_id,
        userName: row.user_name,
        message: row.message,
        rating: row.rating,
        status: row.status,
        adminReply: row.admin_reply || "",
        repliedAt: row.replied_at,
        createdAt: row.created_at,
      })));
    }
  );
});

app.get("/telegram/code", (req, res) => {
  const code = Math.floor(100000 + Math.random() * 900000).toString();

  telegramAuthCodes[code] = {
    verified: false,
    createdAt: Date.now(),
  };

  res.json({ code });
});

app.get("/telegram/check/:code", (req, res) => {
  const auth = telegramAuthCodes[req.params.code];

  res.json({
    verified: auth?.verified || false,
  });
});

app.post("/telegram/login", async (req, res) => {
  try {
    const code = String(req.body.code || "").trim();
    const auth = telegramAuthCodes[code];

    if (!auth || !auth.verified) {
      return res.status(400).json({ error: "Telegram не подтвержден" });
    }

    const telegramUser = auth.telegramUser;

    if (!telegramUser?.id) {
      return res.status(400).json({ error: "Telegram не подтвержден" });
    }

    const username = `telegram_${telegramUser.id}`;
    const now = new Date().toISOString();
    const { ipAddress, userAgent } = getRequestInfo(req);

    db.get("SELECT * FROM users WHERE username = ?", [username], async (err, user) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      if (user) {
        if (user.is_blocked) {
          return res.status(403).json({
            error: user.block_reason || "Аккаунт заблокирован",
            block_reason: user.block_reason || "",
          });
        }

        db.run(
          `
          UPDATE users
          SET
            ip_address = ?,
            user_agent = ?,
            last_login = ?,
            last_seen_at = ?,
            session_started_at = ?,
            is_online = 1,
            telegram_id = ?,
            telegram_username = ?,
            telegram_first_name = ?,
            telegram_last_name = ?,
            telegram_photo_url = ?
          WHERE id = ?
          `,
          [
            ipAddress,
            userAgent,
            now,
            now,
            now,
            String(telegramUser.id),
            telegramUser.username || "",
            telegramUser.firstName || "",
            telegramUser.lastName || "",
            telegramUser.photoUrl || "",
            user.id,
          ],
          (updateErr) => {
            if (updateErr) {
              return res.status(500).json({ error: updateErr.message });
            }

            res.json({
              token: createToken(user.id),
              isAdmin: isAdminUser(user),
              user: {
                id: user.id,
                username: user.username,
              },
            });
          }
        );

        return;
      }

      const password = await bcrypt.hash(`telegram:${telegramUser.id}`, 10);

      db.run(
        `
        INSERT INTO users (
          username,
          password,
          created_at,
          ip_address,
          user_agent,
          last_login,
          last_seen_at,
          session_started_at,
          is_online,
          telegram_id,
          telegram_username,
          telegram_first_name,
          telegram_last_name,
          telegram_photo_url,
          registration_ip,
          registration_user_agent
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          username,
          password,
          now,
          ipAddress,
          userAgent,
          now,
          now,
          now,
          String(telegramUser.id),
          telegramUser.username || "",
          telegramUser.firstName || "",
          telegramUser.lastName || "",
          telegramUser.photoUrl || "",
          ipAddress,
          userAgent,
        ],
        function (insertErr) {
          if (insertErr) {
            return res.status(500).json({ error: insertErr.message });
          }

          notifyAdmin(
            `Новый пользователь Telegram\n\n` +
            `Имя: ${[telegramUser.firstName, telegramUser.lastName].filter(Boolean).join(" ") || "Не указано"}\n` +
            `Ник: ${telegramUser.username ? `@${telegramUser.username}` : "Не указан"}\n` +
            `Telegram ID: ${telegramUser.id}\n` +
            `IP: ${ipAddress}\n` +
            `Дата: ${new Date(now).toLocaleString("ru-RU")}`
          );

          res.json({
            token: createToken(this.lastID),
            isAdmin: isAdminUser({
              username,
            }),
            user: {
              id: this.lastID,
              username,
            },
          });
        }
      );
    });
  } catch (error) {
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

setInterval(() => {
  const tenMinutesAgo = Date.now() - 10 * 60 * 1000;

  Object.entries(telegramAuthCodes).forEach(([code, auth]) => {
    if (auth.createdAt < tenMinutesAgo) {
      delete telegramAuthCodes[code];
    }
  });
}, 60 * 1000);
function checkAdmin(req, res, next) {
  const userId = Number(req.headers["user-id"]);

  if (userId !== 13) {
    return res.status(403).json({
      error: "Доступ запрещён",
    });
  }

  next();
}

function checkAdminTelegram(req, res, next) {
  const token = getBearerToken(req);

  if (!token) {
    return res.status(403).json({
      error: "Доступ запрещен",
    });
  }

  try {
    const payload = jwt.verify(token, SECRET);

    db.get(
      "SELECT id, username FROM users WHERE id = ?",
      [payload.id],
      (err, user) => {
        if (err || !isAdminUser(user)) {
          return res.status(403).json({
            error: "Доступ запрещен",
          });
        }

        req.user = user;
        next();
      }
    );
  } catch {
    return res.status(403).json({
      error: "Доступ запрещен",
    });
  }
}

app.get("/admin/feedback", checkAdminTelegram, (req, res) => {
  db.all(
    `
    SELECT
      feedback.id,
      feedback.user_id,
      COALESCE(
        NULLIF(feedback.user_name, ''),
        NULLIF(TRIM(COALESCE(users.telegram_first_name, '') || ' ' || COALESCE(users.telegram_last_name, '')), ''),
        NULLIF(users.telegram_username, ''),
        users.username,
        'Пользователь #' || feedback.user_id
      ) AS user_name,
      feedback.message,
      feedback.rating,
      COALESCE(feedback.status, 'new') AS status,
      feedback.admin_reply,
      feedback.replied_at,
      feedback.created_at
    FROM feedback
    LEFT JOIN users ON users.id = feedback.user_id
    ORDER BY feedback.created_at DESC, feedback.id DESC
    `,
    [],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.json(rows.map((row) => ({
        id: row.id,
        userId: row.user_id,
        userName: row.user_name,
        message: row.message,
        rating: row.rating,
        status: row.status,
        adminReply: row.admin_reply || "",
        repliedAt: row.replied_at,
        createdAt: row.created_at,
      })));
    }
  );
});

app.patch("/admin/feedback/:id/status", checkAdminTelegram, (req, res) => {
  const feedbackId = toInt(req.params.id);
  const status = String(req.body.status || "").trim();
  const allowedStatuses = new Set(["new", "read", "archived"]);

  if (!feedbackId) {
    return res.status(400).json({ error: "Некорректный отзыв" });
  }

  if (!allowedStatuses.has(status)) {
    return res.status(400).json({ error: "Некорректный статус отзыва" });
  }

  db.run(
    "UPDATE feedback SET status = ? WHERE id = ?",
    [status, feedbackId],
    function (err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      if (!this.changes) {
        return res.status(404).json({ error: "Отзыв не найден" });
      }

      res.json({ success: true, id: feedbackId, status });
    }
  );
});

app.post("/admin/feedback/:id/reply", checkAdminTelegram, (req, res) => {
  const feedbackId = toInt(req.params.id);
  const reply = String(req.body.reply || "").trim();

  if (!feedbackId) {
    return res.status(400).json({ error: "Некорректный отзыв" });
  }

  if (reply.length < 2) {
    return res.status(400).json({ error: "Ответ должен содержать минимум 2 символа" });
  }

  if (reply.length > 2000) {
    return res.status(400).json({ error: "Ответ не должен превышать 2000 символов" });
  }

  const repliedAt = new Date().toISOString();

  db.run(
    `
    UPDATE feedback
    SET admin_reply = ?, replied_at = ?, status = 'read'
    WHERE id = ?
    `,
    [reply, repliedAt, feedbackId],
    function (err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      if (!this.changes) {
        return res.status(404).json({ error: "Отзыв не найден" });
      }

      res.json({
        success: true,
        id: feedbackId,
        status: "read",
        adminReply: reply,
        repliedAt,
      });
    }
  );
});

app.get("/admin/presence", checkAdminTelegram, (req, res) => {
  db.all(
    `
    SELECT
      id,
      username,
      telegram_id,
      telegram_username,
      telegram_first_name,
      telegram_last_name,
      telegram_photo_url,
      ip_address,
      last_login,
      last_seen_at,
      session_started_at,
      is_online
    FROM users
    ORDER BY last_seen_at DESC, last_login DESC, id DESC
    `,
    [],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      const onlineThreshold = Date.now() - 45 * 1000;
      const users = rows.map((user) => ({
        ...user,
        is_online: Boolean(
          user.is_online &&
          user.last_seen_at &&
          new Date(user.last_seen_at).getTime() >= onlineThreshold
        ),
      }));

      res.json({
        checked_at: new Date().toISOString(),
        online_count: users.filter((user) => user.is_online).length,
        users,
      });
    }
  );
});

app.get(
  "/admin/users",checkAdminTelegram,
  (req, res) => {

    db.all(
      `
      SELECT
        id,
        username,
        created_at,
        ip_address,
        last_login,
        last_seen_at,
        session_started_at,
        is_online,
        telegram_id,
        telegram_username,
        telegram_first_name,
        telegram_last_name,
        telegram_photo_url,
        is_blocked,
        block_reason,
        (
          SELECT COUNT(*)
          FROM habits
          WHERE habits.user_id = users.id
        ) AS habits_count
      FROM users
      ORDER BY id DESC
      `,
      [],
      (err, rows) => {

        if (err) {

          return res
            .status(500)
            .json({
              error:
                err.message,
            });
        }

        res.json(rows);

      }
    );

  }
);
app.get(
  "/admin/user/:id",checkAdminTelegram,
  (req, res) => {

    const userId =
      req.params.id;

    db.get(
      `
      SELECT *
      FROM users
      WHERE id = ?
      `,
      [userId],
      (err, user) => {

        if (err) {
          return res
            .status(500)
            .json({
              error:
                err.message,
            });
        }

        if (!user) {
          return res.status(404).json({
            error: "Пользователь не найден",
          });
        }

        db.all(
          `
          SELECT *
          FROM habits
          WHERE user_id = ?
          `,
          [userId],
          (err, habits) => {

            if (err) {
              return res
                .status(500)
                .json({
                  error:
                    err.message,
                });
            }

            res.json({
              user,
              habits,
            });

          }
        );

      }
    );

  }
);

app.delete(
  "/admin/user/:id",
  checkAdminTelegram,
  (req, res) => {
    const userId = toInt(req.params.id);

    if (!userId) {
      return res.status(400).json({ error: "Некорректный пользователь" });
    }

    if (userId === Number(req.user.id)) {
      return res.status(400).json({ error: "Нельзя удалить свой аккаунт" });
    }

    db.get(
      "SELECT id, username FROM users WHERE id = ?",
      [userId],
      (selectErr, user) => {
        if (selectErr) {
          return res.status(500).json({ error: selectErr.message });
        }

        if (!user) {
          return res.status(404).json({ error: "Пользователь не найден" });
        }

        if (isAdminUser(user)) {
          return res.status(400).json({ error: "Нельзя удалить администратора" });
        }

        db.serialize(() => {
          db.run(
            `
            DELETE FROM relapses
            WHERE habit_id IN (
              SELECT id
              FROM habits
              WHERE user_id = ?
            )
            `,
            [userId]
          );

          db.run(
            "DELETE FROM habits WHERE user_id = ?",
            [userId]
          );

          db.run(
            `
            DELETE FROM users
            WHERE id = ?
            `,
            [userId],
            (err) => {

            if (err) {
              return res.status(500)
                .json({
                  error:
                  err.message
                });
            }

            res.json({
              success: true,
            });

          }
          );
        });
      }
    );

  }
);

app.patch(
  "/admin/user/:id/block",
  checkAdminTelegram,
  (req, res) => {
    const userId = toInt(req.params.id);
    const blocked = Boolean(req.body.blocked);
    const reason = String(req.body.reason || "").trim();

    if (!userId) {
      return res.status(400).json({ error: "Некорректный пользователь" });
    }

    if (userId === Number(req.user.id)) {
      return res.status(400).json({ error: "Нельзя заблокировать свой аккаунт" });
    }

    db.get(
      "SELECT id, username FROM users WHERE id = ?",
      [userId],
      (selectErr, user) => {
        if (selectErr) {
          return res.status(500).json({ error: selectErr.message });
        }

        if (!user) {
          return res.status(404).json({ error: "Пользователь не найден" });
        }

        if (isAdminUser(user)) {
          return res.status(400).json({ error: "Нельзя блокировать администратора" });
        }

        db.run(
          "UPDATE users SET is_blocked = ?, block_reason = ? WHERE id = ?",
          [blocked ? 1 : 0, blocked ? reason : "", userId],
          (updateErr) => {
            if (updateErr) {
              return res.status(500).json({ error: updateErr.message });
            }

            res.json({
              success: true,
              is_blocked: blocked ? 1 : 0,
              block_reason: blocked ? reason : "",
            });
          }
        );
      }
    );
  }
);

const clientDistPath = path.join(__dirname, "../client/dist");

if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get(/.*/, (req, res) => {
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server started on ${PORT}`);
});
