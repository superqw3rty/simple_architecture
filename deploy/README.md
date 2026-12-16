# Деплой API на Oracle Cloud (Always Free)

Фронт живёт на GitHub Pages, API — на одной виртуальной машине Oracle Cloud. Схема:

```
браузер ──HTTPS──▶ Caddy (80/443) ──▶ node server/main.ts (localhost:3001)
GitHub Pages ──▶ запросы на https://<API_HOST>/api  (VITE_API_URL при сборке)
```

Хранилище избранного и кеш — в памяти процесса, поэтому нужна машина с постоянно живущим процессом. После перезапуска сервиса избранное сбрасывается (D-58, D-69).

Что делает репозиторий, а что — вы руками:

| Файл | Зачем |
|---|---|
| `Caddyfile` | reverse proxy с HTTPS: `https://<API_HOST>` → `localhost:3001` |
| `tv-shows-api.service` | systemd-сервис: запуск, автоперезапуск, переменные из `/etc/tv-shows-api.env` |
| `update.sh` | то, что выполняется на VM при деплое: `git reset`, `pnpm install --prod`, перезапуск, проверка `/api/health` |
| `.github/workflows/pages.yml` | job `deploy-api` запускает `update.sh` по SSH после зелёного `check` на `main` |

## 1. VM

1. Создайте инстанс: Ubuntu, форма Ampere A1 (`VM.Standard.A1.Flex`); если пишет «Out of capacity» — AMD micro. Добавьте свой публичный SSH-ключ.
2. **Порты 80 и 443 открываются в двух местах.**
   - Security List вашей сети (VCN): Ingress Rules, источник `0.0.0.0/0`, TCP, порты 80 и 443.
   - `iptables` на самой машине (образы Ubuntu от Oracle режут всё, кроме 22). Правила должны стоять **выше** строки `REJECT`, а её номер зависит от образа (бывает 5, бывает 6). Посмотрите номер и подставьте вместо `N`:
     ```sh
     sudo iptables -L INPUT -n --line-numbers   # номер строки REJECT = N
     sudo iptables -I INPUT N -m state --state NEW -p tcp --dport 80 -j ACCEPT
     sudo iptables -I INPUT N -m state --state NEW -p tcp --dport 443 -j ACCEPT
     sudo netfilter-persistent save
     ```
3. Порт 3001 наружу **не открываем**: к нему ходит только Caddy на этой же машине.

## 2. Имя хоста

Нужен домен: HTTPS обязателен, браузер не пустит запрос со страницы на `github.io` на `http://`. Без своего домена подойдёт `sslip.io`, он отдаёт адрес из имени:
`api.203-0-113-10.sslip.io` → `203.0.113.10` (точки в IP заменены дефисами). Это и есть `API_HOST` ниже.

## 3. Программы

```sh
# Node 24 и git
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs git curl

# pnpm нужной версии берётся из поля packageManager в package.json
sudo corepack enable

# Caddy: https://caddyserver.com/docs/install#debian-ubuntu-raspbian
sudo apt-get install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt-get update && sudo apt-get install -y caddy
```

## 4. Пользователи и код

```sh
# от этого пользователя работает сервис
sudo useradd --system --create-home --shell /usr/sbin/nologin tvshows

# от этого входит GitHub Actions
sudo adduser --disabled-password --gecos "" deploy

sudo mkdir -p /opt/tv-shows && sudo chown deploy:deploy /opt/tv-shows
sudo -u deploy git clone --depth 1 https://github.com/<user>/<repo>.git /opt/tv-shows
cd /opt/tv-shows && sudo -u deploy pnpm install --prod --frozen-lockfile
```

Сервис работает от `tvshows` и только читает `/opt/tv-shows`; права на чтение есть у всех по умолчанию. Если репозиторий приватный, подключите deploy key для `git fetch`.

## 5. Сервис и переменные

```sh
sudo tee /etc/tv-shows-api.env > /dev/null <<'ENV'
PORT=3001
CORS_ORIGIN=https://<user>.github.io
ENV
sudo cp /opt/tv-shows/deploy/tv-shows-api.service /etc/systemd/system/
sudo systemctl daemon-reload
```

Секрет подписи токенов (D-93) добавляется в тот же файл: он создаётся на самой VM и нигде больше не хранится. Повторный запуск второй строки ничего не меняет.

```sh
sudo chmod 600 /etc/tv-shows-api.env
sudo grep -q '^JWT_SECRET=' /etc/tv-shows-api.env || echo "JWT_SECRET=$(openssl rand -base64 48)" | sudo tee -a /etc/tv-shows-api.env > /dev/null
```

```sh
sudo cp /opt/tv-shows/deploy/tv-shows-api.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now tv-shows-api
curl http://localhost:3001/api/health      # {"ok":true}
```

`CORS_ORIGIN` — только origin (схема и хост, **без пути и без слэша на конце**): превью PR и сайт лежат на одном `https://<user>.github.io`. Вторая страница с другого origin получит ошибку CORS.

Без `JWT_SECRET` сервер тоже запустится, но со случайным секретом: каждый перезапуск (и каждый деплой) разлогинит всех. Смена секрета делает то же самое.

**VM уже настроена** (файл и сервис есть): выполните только блок с секретом, затем `sudo systemctl restart tv-shows-api`. В `sudo journalctl -u tv-shows-api -n 30 --no-pager` после перезапуска не должно быть строки `JWT_SECRET is not set`. Сделайте это **до** мержа в `main`, тогда деплой сразу поднимется с постоянным секретом.

## 6. Caddy

```sh
sudo sed 's/API_HOST/api.203-0-113-10.sslip.io/' /opt/tv-shows/deploy/Caddyfile | sudo tee /etc/caddy/Caddyfile
sudo systemctl reload caddy
curl https://api.203-0-113-10.sslip.io/api/health
```

Сертификат Caddy выпустит сам при первом запросе (нужны открытые 80 и 443).

## 7. Доступ для деплоя

1. На своём компьютере: `ssh-keygen -t ed25519 -f deploy_key -N ""`. Публичную часть `deploy_key.pub` положите в `/home/deploy/.ssh/authorized_keys` на VM.
2. `deploy` может перезапускать сервис без пароля, и только его:
   ```sh
   echo 'deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart tv-shows-api, /usr/bin/journalctl -u tv-shows-api -n 30 --no-pager' | sudo tee /etc/sudoers.d/tv-shows-deploy
   sudo chmod 440 /etc/sudoers.d/tv-shows-deploy
   ```
3. Отпечаток хоста для GitHub: `ssh-keyscan -t ed25519 <IP или API_HOST>`.

## 8. GitHub: Settings → Secrets and variables → Actions

| Где | Имя | Значение |
|---|---|---|
| Secrets | `SSH_HOST` | IP или имя VM |
| Secrets | `SSH_USER` | `deploy` |
| Secrets | `SSH_KEY` | содержимое `deploy_key` (приватный) |
| Secrets | `SSH_KNOWN_HOSTS` | вывод `ssh-keyscan` из п. 7 |
| Variables | `VITE_API_URL` | `https://<API_HOST>` — **без `/api` и без слэша на конце** |

Приватный ключ вставляется один раз в secret, потом файл `deploy_key` с компьютера лучше удалить.

## 9. Как это работает дальше

Push в `main` → `check` → два job параллельно: `deploy` (Pages) и `deploy-api` (SSH, `update.sh`). Сборка фронта берёт `VITE_API_URL` из переменной и зашивает его в бандл; превью PR собирается с тем же адресом и ходит в тот же API.

## Проверка после деплоя

```sh
curl -i https://<API_HOST>/api/shows?q=murder
```

Ответ — JSON и валидный сертификат. Затем откройте сайт на Pages: в консоли браузера нет ошибок CORS и mixed content. Гостя звезда ведёт на вход; после входа по email она ставится, счётчик растёт, «Log out» возвращает гостя.

## Если что-то не так

| Симптом | Причина |
|---|---|
| `curl` на 443 висит | не открыт порт в Security List или в `iptables` (п. 1) |
| сертификат не выпускается | не открыт 80 или имя не указывает на IP |
| в консоли страницы CORS error | в `CORS_ORIGIN` путь, слэш или другой origin (п. 5) |
| запросы со страницы уходят на `github.io/api…` | не задана переменная `VITE_API_URL` (п. 8), пересоберите |
| `deploy-api` падает на `sudo` | нет правила из п. 7 |
| избранное пропало | сервис перезапускался: хранилище в памяти |
| после деплоя все разлогинены | в `/etc/tv-shows-api.env` нет `JWT_SECRET` (п. 5) |

Oracle может остановить Always Free-машину, если она неделю простаивает (мало нагрузки по CPU, сети и памяти).
