#!/usr/bin/env python3
"""
bigMAZ PRO Enterprise - Unified High-Speed Web, API & Telegram Bot Server
Serves static web files + REST API for real-time synchronization
between Website, Admin Panel, and Telegram Bot.
"""

import os
import sys
import json
import time
import re
import threading
import importlib.util
from datetime import datetime
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

PORT = int(os.environ.get("PORT", 8080))
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, "database.json")
DB_LOCK = threading.RLock()


def load_db():
    with DB_LOCK:
        if not os.path.exists(DB_FILE):
            return {"config": {}, "users": [], "withdrawals": [], "deposits": [], "verification_codes": {}, "chat_phones": {}}
        try:
            with open(DB_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if not isinstance(data, dict):
                    return {"config": {}, "users": [], "withdrawals": [], "deposits": [], "verification_codes": {}, "chat_phones": {}}
                return data
        except Exception as e:
            print(f"[DB ERROR] load_db: {e}")
            return {"config": {}, "users": [], "withdrawals": [], "deposits": [], "verification_codes": {}, "chat_phones": {}}


def save_db(data):
    with DB_LOCK:
        try:
            tmp_file = DB_FILE + ".tmp"
            with open(tmp_file, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            os.replace(tmp_file, DB_FILE)
            return True
        except Exception as e:
            print(f"[DB ERROR] save_db: {e}")
            return False


class BigMazHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, format, *args):
        # Keep stdout clean for Railway logs while showing requests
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
            return self._send_json({"ok": True, "status": "healthy"})

        if path == '/':
            self._maybe_update_site_url()

        if path == '/api/config':
            db = load_db()
            return self._send_json(db.get("config", {}))

        elif path == '/api/users':
            db = load_db()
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

        # Prevent serving internal database.json directly via HTTP static server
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
                # Preserve server-managed siteUrl if missing in incoming payload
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
        # Share lock/load/save helpers so bot & web server never race on database.json
        bot_mod.load_db = load_db
        bot_mod.save_db = save_db
        bot_mod.run_polling()
    except Exception as e:
        print(f"[BOT THREAD ERROR] {e}")


if __name__ == '__main__':
    print(f"Starting bigMAZ Unified Server on http://0.0.0.0:{PORT}...")
    bot_thread = threading.Thread(target=start_bot_thread, daemon=True)
    bot_thread.start()

    server = ThreadingHTTPServer(('0.0.0.0', PORT), BigMazHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
