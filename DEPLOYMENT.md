# Развёртывание redb1ck.ru на Docker

Сервер: `85.235.205.10`  
Домен: `redb1ck.ru`

Compose запускает два контейнера:

- `app` — Node.js API, Telegram-бот и собранный React-клиент;
- `caddy` — принимает запросы на портах 80/443 и автоматически настраивает HTTPS.

SQLite хранится на сервере в `database/tracker.db`, вне контейнера. Пересборка приложения базу не удаляет.

## 1. Настройте DNS

В панели регистратора домена создайте запись:

| Тип | Имя | Значение |
| --- | --- | --- |
| A | `@` | `85.235.205.10` |

Удалите конфликтующие записи `A` и `AAAA` для корневого домена. Распространение DNS может занять от нескольких минут до суток.

Проверка с компьютера:

```bash
nslookup redb1ck.ru
```

В ответе должен появиться `85.235.205.10`. До этого шага Caddy не сможет получить HTTPS-сертификат.

## 2. Подключитесь к серверу

Замените `root`, если провайдер выдал другое имя пользователя:

```bash
ssh root@85.235.205.10
```

Все следующие команды выполняются на сервере.

## 3. Установите Docker на Ubuntu/Debian

```bash
apt update
apt install -y ca-certificates curl
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" > /etc/apt/sources.list.d/docker.list
apt update
apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable --now docker
docker --version
docker compose version
```

Если сервер работает не на Ubuntu, используйте официальную инструкцию Docker для его дистрибутива.

## 4. Загрузите готовый образ и конфигурацию

На своём компьютере откройте PowerShell в корне проекта и сначала создайте папки на сервере:

```powershell
ssh root@85.235.205.10 "mkdir -p /opt/addiction-tracker/server /opt/addiction-tracker/database"
```

Загрузите готовый образ и файлы запуска:

```powershell
scp .\addiction-tracker-image.tar root@85.235.205.10:/opt/addiction-tracker/
scp .\addiction-tracker-image.tar.sha256.txt root@85.235.205.10:/opt/addiction-tracker/
scp .\docker-compose.yml root@85.235.205.10:/opt/addiction-tracker/
scp .\Caddyfile root@85.235.205.10:/opt/addiction-tracker/
scp .\server\.env.example root@85.235.205.10:/opt/addiction-tracker/server/
scp .\database\tracker.db root@85.235.205.10:/opt/addiction-tracker/database/
```

Исходный код, `node_modules`, `Dockerfile` и папка `client` на сервере не нужны.

Вернитесь в SSH-сессию сервера:

```bash
cd /opt/addiction-tracker
sha256sum -c addiction-tracker-image.tar.sha256.txt
```

Проверка должна вывести `addiction-tracker-image.tar: OK`.

## 5. Создайте настройки приложения

```bash
cp server/.env.example server/.env
nano server/.env
```

Содержимое должно выглядеть так, но значения справа нужно заменить настоящими:

```dotenv
PORT=5000
JWT_SECRET=СЛУЧАЙНАЯ_СЕКРЕТНАЯ_СТРОКА
BOT_TOKEN=ТОКЕН_ИЗ_BOTFATHER
ADMIN_CHAT_ID=ВАШ_TELEGRAM_ID
ADMIN_TELEGRAM_IDS=ВАШ_TELEGRAM_ID
CORS_ORIGIN=https://redb1ck.ru
DATABASE_PATH=/app/database/tracker.db
```

Сгенерировать безопасный `JWT_SECRET`:

```bash
openssl rand -hex 32
```

Сохранение в `nano`: `Ctrl+O`, `Enter`, затем `Ctrl+X`.

## 6. Откройте firewall

Если используется UFW:

```bash
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw enable
ufw status
```

Также разрешите TCP 80/443 и UDP 443 в firewall панели хостинг-провайдера, если он там есть. Порт 5000 открывать не нужно.

## 7. Импортируйте и запустите образ

```bash
cd /opt/addiction-tracker
sha256sum -c addiction-tracker-image.tar.sha256.txt
docker load -i addiction-tracker-image.tar
docker compose pull caddy
docker compose up -d --no-build
docker compose ps
```

`docker load` должен показать образ `addiction-tracker:latest`. Исходники и npm на VPS не используются. Первый запуск Caddy может занять несколько минут, пока выпускается HTTPS-сертификат. Посмотреть журнал:

```bash
docker compose logs -f
```

Выйти из просмотра журнала можно клавишами `Ctrl+C`; контейнеры продолжат работать.

Проверка приложения внутри Docker-сети:

```bash
docker compose exec app node -e "fetch('http://127.0.0.1:5000/health').then(r=>r.text()).then(console.log)"
```

Ожидаемый ответ: `{"ok":true}`. После обновления DNS откройте `https://redb1ck.ru`.

## 8. Обновление сайта

После сборки новой версии локально загрузите новый `addiction-tracker-image.tar`, затем выполните на сервере:

```bash
cd /opt/addiction-tracker
cp database/tracker.db database/tracker.db.backup
docker load -i addiction-tracker-image.tar
docker compose up -d --no-build --force-recreate app
docker image prune -f
```

## Полезные команды

```bash
# Состояние контейнеров
docker compose ps

# Последние 100 строк журнала
docker compose logs --tail=100

# Перезапуск
docker compose restart

# Остановка
docker compose down

# Запуск после остановки
docker compose up -d
```

Не запускайте несколько экземпляров `app`: Telegram polling допускает только один активный экземпляр бота с этим токеном. Не отправляйте и не публикуйте `server/.env`.
