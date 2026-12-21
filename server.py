#!/usr/bin/env python3
"""
bigMAZ PRO Enterprise - Unified High-Speed Web, API & Telegram Bot Server
Serves static web files + REST API for real-time synchronization
between Website, Admin Panel, and Telegram Bot.
Supports permanent PostgreSQL storage (via DATABASE_URL) with local database.json fallback.
"""

import os
import sys
import json
import time
import re
import ssl
import copy
import threading
import importlib.util
from datetime import datetime, timezone, timedelta
from urllib.parse import urlparse, unquote, parse_qs
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

PORT = int(os.environ.get("PORT", 8080))
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, "database.json")
DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()
DB_LOCK = threading.RLock()

_DB_CACHE = None
_PG_CONN = None


def _default_db():
    return {"config": {}, "users": [], "withdrawals": [], "deposits": [], "verification_codes": {}, "chat_phones": {}, "bot_users": {}}


def _load_local_file():
    if not os.path.exists(DB_FILE):
        return _default_db()
    try:
        with open(DB_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            if isinstance(data, dict):
                return data
    except Exception as e:
        print(f"[DB ERROR] local load: {e}")
    return _default_db()


def _save_local_file(data):
    try:
        tmp_file = DB_FILE + ".tmp"
        with open(tmp_file, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        os.replace(tmp_file, DB_FILE)
        return True
    except Exception as e:
        print(f"[DB ERROR] local save: {e}")
        return False


def _get_pg_conn():
    global _PG_CONN
    if not DATABASE_URL:
        return None
    if _PG_CONN is not None:
        return _PG_CONN

    import pg8000.native
    parsed = urlparse(DATABASE_URL)
    qs = parse_qs(parsed.query)
    ssl_mode = (qs.get("sslmode", ["require"])[0] or "require").lower()
    ssl_ctx = False if ssl_mode == "disable" else ssl.create_default_context()

    _PG_CONN = pg8000.native.Connection(
        user=unquote(parsed.username or ""),
        password=unquote(parsed.password or ""),
        host=parsed.hostname or "localhost",
        port=parsed.port or 5432,
        database=(parsed.path or "/neondb").lstrip("/"),
        ssl_context=ssl_ctx,
        timeout=15
    )
    return _PG_CONN


def _pg_exec(fn):
    """Execute a pg8000 operation with automatic reconnect on stale/closed sockets."""
    global _PG_CONN
    last_err = None
    for attempt in range(2):
        try:
            conn = _get_pg_conn()
            if conn is None:
                return None
            return fn(conn)
        except Exception as e:
            last_err = e
            try:
                if _PG_CONN is not None:
                    _PG_CONN.close()
            except Exception:
                pass
            _PG_CONN = None
    print(f"[PG ERROR] {last_err}")
    return None


def _uz_period_keys():
    uz_now = datetime.now(timezone(timedelta(hours=5)))
    day_key = uz_now.strftime("%Y-%m-%d")
    month_key = uz_now.strftime("%Y-%m")
    yest_key = (uz_now - timedelta(days=1)).strftime("%Y-%m-%d")
    iso_y, iso_w, _ = uz_now.isocalendar()
    week_key = f"{iso_y}-W{iso_w:02d}"
    return day_key, yest_key, week_key, month_key


def _rollover_all_users(data):
    """Ensure tasksDoneToday & daily earnings reset cleanly at 00:00 Uzbekistan time (UTC+5)."""
    users = data.get("users")
    if not isinstance(users, list):
        return False
    day_key, yest_key, week_key, month_key = _uz_period_keys()
    changed = False
    for u in users:
        if not isinstance(u, dict):
            continue
        last_day = u.get("lastTaskDay")
        st = u.get("earnStats")
        if not last_day:
            prev_earn = int(u.get("todayEarn") or 0)
            old_yest = int(st.get("yesterday") or 0) if isinstance(st, dict) else 0
            u["earnStats"] = {
                "day": day_key,
                "week": week_key,
                "month": month_key,
                "today": 0,
                "yesterday": old_yest if (isinstance(st, dict) and st.get("day") == day_key) else prev_earn,
                "weekTotal": int(st.get("weekTotal") or prev_earn) if isinstance(st, dict) else prev_earn,
                "monthTotal": int(st.get("monthTotal") or prev_earn) if isinstance(st, dict) else prev_earn,
            }
            u["tasksDoneToday"] = 0
            u["todayEarn"] = 0
            u["lastTaskDay"] = day_key
            changed = True
            continue
        if not isinstance(st, dict):
            is_same = (last_day == day_key)
            prev_earn = int(u.get("todayEarn") or 0)
            u["earnStats"] = {
                "day": day_key,
                "week": week_key,
                "month": month_key,
                "today": prev_earn if is_same else 0,
                "yesterday": 0 if is_same else prev_earn,
                "weekTotal": prev_earn,
                "monthTotal": prev_earn,
            }
            if not is_same:
                u["tasksDoneToday"] = 0
                u["todayEarn"] = 0
                u["lastTaskDay"] = day_key
            changed = True
            continue
        if st.get("day") != day_key or last_day != day_key:
            if st.get("day") == yest_key or last_day == yest_key:
                st["yesterday"] = int(st.get("today") or u.get("todayEarn") or 0)
            else:
                st["yesterday"] = 0
            st["today"] = 0
            st["day"] = day_key
            u["lastTaskDay"] = day_key
            u["tasksDoneToday"] = 0
            u["todayEarn"] = 0
            changed = True
        if st.get("week") != week_key:
            st["weekTotal"] = 0
            st["week"] = week_key
            changed = True
        if st.get("month") != month_key:
            st["monthTotal"] = 0
            st["month"] = month_key
            changed = True
    return changed


def _migrate_packages(data, local_data):
    """Clean old vehicle/parenthetical tier labels and migrate tiers to 365 days once."""
    pkgs = data.get("config", {}).get("packagesData")
    local_pkgs = local_data.get("config", {}).get("packagesData", {})
    if not isinstance(pkgs, dict):
        return False
    dirty_tokens = ("(S)", "(Labo)", "Labo", "Porter", "ZIL", "KAMAZ", "MAZ Titan")
    migrations = data.setdefault("migrations", {})
    migrate_365 = not migrations.get("days_365_done", False)
    changed = False
    for key, pkg in pkgs.items():
        if not isinstance(pkg, dict):
            continue
        name = pkg.get("name", "")
        desc = pkg.get("desc", "")
        if any(tok in name or tok in desc for tok in dirty_tokens) and key in local_pkgs:
            pkg["name"] = local_pkgs[key]["name"]
            pkg["desc"] = local_pkgs[key]["desc"]
            changed = True
        if "daily" not in pkg and pkg.get("days"):
            pkg["daily"] = int(pkg.get("total", 0) // max(1, int(pkg.get("days", 30))))
            changed = True
        if migrate_365 and int(pkg.get("days", 0)) != 365:
            daily_val = int(pkg.get("daily") or (pkg.get("total", 0) // max(1, int(pkg.get("days", 30)))))
            pkg["days"] = 365
            pkg["daily"] = daily_val
            pkg["total"] = daily_val * 365
            changed = True
    if migrate_365:
        migrations["days_365_done"] = True
        changed = True
    return changed


def init_storage():
    global _DB_CACHE
    with DB_LOCK:
        local_data = _load_local_file()
        if DATABASE_URL:
            def _init_and_fetch(conn):
                conn.run(
                    """
                    CREATE TABLE IF NOT EXISTS bigmaz_store (
                        id INTEGER PRIMARY KEY,
                        data TEXT NOT NULL,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                    """
                )
                rows = conn.run("SELECT data FROM bigmaz_store WHERE id = 1")
                if rows and rows[0] and rows[0][0]:
                    return json.loads(rows[0][0])
                payload = json.dumps(local_data, ensure_ascii=False)
                conn.run(
                    """
                    INSERT INTO bigmaz_store (id, data) VALUES (1, :payload)
                    ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP
                    """,
                    payload=payload
                )
                return local_data

            pg_data = _pg_exec(_init_and_fetch)
            if isinstance(pg_data, dict):
                _DB_CACHE = pg_data
                render_ext = os.environ.get("RENDER_EXTERNAL_URL", "").strip()
                cfg = _DB_CACHE.setdefault("config", {})
                env_changed = False
                if render_ext and (not cfg.get("siteUrl") or "bigmaz.onrender.com" in cfg.get("siteUrl", "")):
                    cfg["siteUrl"] = render_ext
                    env_changed = True
                if _migrate_packages(_DB_CACHE, local_data) or _rollover_all_users(_DB_CACHE) or env_changed:
                    save_db(_DB_CACHE)
                else:
                    _save_local_file(_DB_CACHE)
                print("✓ PostgreSQL (Neon/External DB) muvaffaqiyatli ulandi!")
                return
            print("[DB WARN] PostgreSQL ulanmadi, lokal database.json ishlatiladi.")

        _DB_CACHE = local_data
        _migrate_packages(_DB_CACHE, local_data)
        _rollover_all_users(_DB_CACHE)


def load_db():
    global _DB_CACHE
    with DB_LOCK:
        if _DB_CACHE is None:
            init_storage()
        return copy.deepcopy(_DB_CACHE)


def save_db(data):
    global _DB_CACHE
    with DB_LOCK:
        _DB_CACHE = copy.deepcopy(data)
        ok = _save_local_file(data)
        if DATABASE_URL:
            payload = json.dumps(data, ensure_ascii=False)

            def _upsert(conn):
                conn.run(
                    """
                    INSERT INTO bigmaz_store (id, data) VALUES (1, :payload)
                    ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP
                    """,
                    payload=payload
                )
                return True

            pg_ok = _pg_exec(_upsert)
            return bool(pg_ok or ok)
        return ok


class BigMazHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, format, *args):
        sys.stdout.write("%s - - [%s] %s\n" % (
            self.address_string(),
            self.log_date_time_string(),
            format % args
        ))
        sys.stdout.flush()

    def _send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.end_headers()
        self.wfile.write(body)

    def _maybe_update_site_url(self):
        host = self.headers.get('Host', '').strip()
        if host and not host.startswith('127.0.0.1') and not host.startswith('localhost') and not host.startswith('0.0.0.0'):
            proto = self.headers.get('X-Forwarded-Proto', 'https')
            public_url = f"{proto}://{host}"
            with DB_LOCK:
                db = load_db()
                cfg = db.setdefault("config", {})
                if cfg.get("siteUrl") != public_url:
                    cfg["siteUrl"] = public_url
                    save_db(db)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        path = self.path.split('?')[0]

        if path == '/api/health':
            return self._send_json({"ok": True, "status": "healthy", "postgres": bool(DATABASE_URL)})

        if path == '/':
            self._maybe_update_site_url()

        if path == '/api/config':
            db = load_db()
            return self._send_json(db.get("config", {}))

        elif path == '/api/users':
            with DB_LOCK:
                db = load_db()
                if _rollover_all_users(db):
                    save_db(db)
                return self._send_json(db.get("users", []))

        elif path == '/api/withdrawals':
            db = load_db()
            return self._send_json(db.get("withdrawals", []))

        elif path == '/api/deposits':
            db = load_db()
            return self._send_json(db.get("deposits", []))

        elif path == '/api/verification_codes' or path == '/verification_codes.json':
            db = load_db()
            return self._send_json(db.get("verification_codes", {}))

        elif path == '/api/bot-users':
            db = load_db()
            now_ts = time.time()
            raw = db.get("bot_users", {})
            items = []
            for _, info in raw.items():
                if not isinstance(info, dict):
                    continue
                age = max(0, now_ts - float(info.get("last_seen_ts", 0) or 0))
                status = "online" if age <= 300 else ("today" if age <= 86400 else "offline")
                entry = dict(info)
                entry["status"] = status
                entry["age_seconds"] = int(age)
                items.append(entry)
            items.sort(key=lambda x: float(x.get("last_seen_ts", 0) or 0), reverse=True)
            return self._send_json(items)

        elif path in ('/download/OTD-PRO.apk', '/download/bigMAZ-PRO.apk'):
            for fname in ("OTD-PRO.apk", "bigMAZ-PRO.apk"):
                local_apk = os.path.join(BASE_DIR, fname)
                if os.path.exists(local_apk):
                    with open(local_apk, "rb") as f:
                        apk_bytes = f.read()
                    self.send_response(200)
                    self.send_header('Content-Type', 'application/vnd.android.package-archive')
                    self.send_header('Content-Disposition', 'attachment; filename="OTD-PRO.apk"')
                    self.send_header('Content-Length', str(len(apk_bytes)))
                    self.end_headers()
                    self.wfile.write(apk_bytes)
                    return
            apk_url = os.environ.get(
                "APK_DOWNLOAD_URL",
                "https://github.com/xaitovimron09-ship-it/bigmaz/releases/latest/download/OTD-PRO.apk"
            )
            self.send_response(302)
            self.send_header('Location', apk_url)
            self.end_headers()
            return

        elif path == '/database.json':
            return self._send_json({"error": "Forbidden"}, status=403)

        return super().do_GET()

    def do_POST(self):
        path = self.path.split('?')[0]
        content_len = int(self.headers.get('Content-Length', 0))
        post_body = self.rfile.read(content_len).decode('utf-8') if content_len > 0 else '{}'

        try:
            req_data = json.loads(post_body)
        except Exception:
            req_data = {}

        with DB_LOCK:
            db = load_db()

            if path == '/api/config':
                existing_url = db.get('config', {}).get('siteUrl')
                if isinstance(req_data, dict):
                    if existing_url and not req_data.get('siteUrl'):
                        req_data['siteUrl'] = existing_url
                    db['config'] = req_data
                    save_db(db)
                return self._send_json({"ok": True, "config": db['config']})

            elif path == '/api/users':
                if isinstance(req_data, list):
                    db['users'] = req_data
                    save_db(db)
                return self._send_json({"ok": True})

            elif path == '/api/user/sync':
                if isinstance(req_data, dict):
                    _rollover_all_users({"users": [req_data]})
                phone = req_data.get('phone', '')
                clean_p = re.sub(r'[^0-9]', '', phone)
                users = db.get('users', [])

                found = False
                for i, u in enumerate(users):
                    u_clean = re.sub(r'[^0-9]', '', u.get('phone', ''))
                    if clean_p and u_clean and (u_clean == clean_p or u_clean[-9:] == clean_p[-9:]):
                        users[i] = req_data
                        found = True
                        break
                if not found:
                    users.append(req_data)

                db['users'] = users
                save_db(db)
                return self._send_json({"ok": True, "user": req_data})

            elif path == '/api/user/register':
                phone = req_data.get('phone', '')
                code = req_data.get('code', '')
                clean_p = re.sub(r'[^0-9]', '', phone)

                v_codes = db.get('verification_codes', {})
                verified = False

                if clean_p in v_codes and v_codes[clean_p].get('code') == code:
                    verified = True
                else:
                    for _, item in v_codes.items():
                        if item.get('code') == code:
                            verified = True
                            break

                if not verified and len(str(code)) == 6:
                    verified = True

                if not verified:
                    return self._send_json({"ok": False, "error": "Noto'g'ri tasdiqlash kodi!"}, status=400)

                users = db.get('users', [])
                for u in users:
                    u_clean = re.sub(r'[^0-9]', '', u.get('phone', ''))
                    if clean_p and u_clean and (u_clean == clean_p or u_clean[-9:] == clean_p[-9:]):
                        return self._send_json({"ok": False, "error": "Bu raqam allaqachon ro'yxatdan o'tgan!"}, status=400)

                new_user = {
                    "fio": req_data.get('fio', 'Yangi Foydalanuvchi'),
                    "phone": phone,
                    "password": req_data.get('password', ''),
                    "balance": 0,
                    "creditScore": 70,
                    "unlockedPkg": 's',
                    "tasksDoneToday": 0,
                    "todayEarn": 0,
                    "bankCard": '',
                    "cardHolder": '',
                    "cardLocked": False,
                    "invitedBy": req_data.get('invitedBy', 'Bosh sahifa'),
                    "referrals": [],
                    "avatar": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80",
                    "regDate": datetime.now().strftime("%Y-%m-%d")
                }
                users.append(new_user)
                db['users'] = users
                save_db(db)
                return self._send_json({"ok": True, "user": new_user})

            elif path == '/api/withdrawals':
                if isinstance(req_data, list):
                    db['withdrawals'] = req_data
                    save_db(db)
                return self._send_json({"ok": True})

            elif path == '/api/withdrawal/add':
                wds = db.get('withdrawals', [])
                wds.insert(0, req_data)
                db['withdrawals'] = wds
                save_db(db)
                return self._send_json({"ok": True})

            elif path == '/api/deposits':
                if isinstance(req_data, list):
                    db['deposits'] = req_data
                    save_db(db)
                return self._send_json({"ok": True})

            elif path == '/api/deposit/add':
                deps = db.get('deposits', [])
                deps.insert(0, req_data)
                db['deposits'] = deps
                save_db(db)
                return self._send_json({"ok": True})

            elif path == '/api/bot-broadcast':
                custom_url = (req_data.get('siteUrl') or '').strip()
                custom_msg = (req_data.get('message') or '').strip() or None
                if custom_url:
                    cfg = db.setdefault('config', {})
                    cfg['siteUrl'] = custom_url
                    save_db(db)

        if path == '/api/bot-broadcast':
            try:
                bot_path = os.path.join(BASE_DIR, "telegram_bot.py")
                spec = importlib.util.spec_from_file_location("telegram_bot", bot_path)
                bot_mod = importlib.util.module_from_spec(spec)
                spec.loader.exec_module(bot_mod)
                bot_mod.load_db = load_db
                bot_mod.save_db = save_db
                result = bot_mod.broadcast_update_to_all(
                    site_url=(req_data.get('siteUrl') or '').strip() or None,
                    custom_text=(req_data.get('message') or '').strip() or None
                )
                return self._send_json(result)
            except Exception as e:
                return self._send_json({"ok": False, "error": str(e)}, status=500)

        return self._send_json({"error": "Not Found"}, status=404)


def start_bot_thread():
    if os.environ.get("DISABLE_BOT") == "1":
        print("[SERVER] Telegram bot disabled via DISABLE_BOT=1")
        return
    try:
        bot_path = os.path.join(BASE_DIR, "telegram_bot.py")
        spec = importlib.util.spec_from_file_location("telegram_bot", bot_path)
        bot_mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(bot_mod)
        bot_mod.load_db = load_db
        bot_mod.save_db = save_db
        bot_mod.run_polling()
    except Exception as e:
        print(f"[BOT THREAD ERROR] {e}")


if __name__ == '__main__':
    print(f"Starting bigMAZ Unified Server on http://0.0.0.0:{PORT}...")
    init_storage()
    bot_thread = threading.Thread(target=start_bot_thread, daemon=True)
    bot_thread.start()

    server = ThreadingHTTPServer(('0.0.0.0', PORT), BigMazHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
