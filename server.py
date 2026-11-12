#!/usr/bin/env python3
"""
bigMAZ PRO Enterprise - Unified High-Speed Web & API Server
Serves static web files + REST API for real-time synchronization
between Website, Admin Panel, and Telegram Bot.
"""

import os
import sys
import json
import time
import re
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

PORT = 8080
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, "database.json")

def load_db():
    if not os.path.exists(DB_FILE):
        return {"config": {}, "users": [], "withdrawals": [], "deposits": [], "verification_codes": {}}
    try:
        with open(DB_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        print(f"[DB ERROR] load_db: {e}")
        return {"config": {}, "users": [], "withdrawals": [], "deposits": [], "verification_codes": {}}

def save_db(data):
    try:
        with open(DB_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        return True
    except Exception as e:
        print(f"[DB ERROR] save_db: {e}")
        return False

class BigMazHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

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

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        path = self.path.split('?')[0]

        # API Endpoints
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

        # Default static file handling
        return super().do_GET()

    def do_POST(self):
        path = self.path.split('?')[0]
        content_len = int(self.headers.get('Content-Length', 0))
        post_body = self.rfile.read(content_len).decode('utf-8') if content_len > 0 else '{}'
        
        try:
            req_data = json.loads(post_body)
        except Exception:
            req_data = {}

        db = load_db()

        # Update Config (Admin)
        if path == '/api/config':
            db['config'] = req_data
            save_db(db)
            return self._send_json({"ok": True, "config": db['config']})

        # Save/Update Users (Admin or User Sync)
        elif path == '/api/users':
            db['users'] = req_data
            save_db(db)
            return self._send_json({"ok": True})

        # Sync single user (Update balance, tasks, profile, card)
        elif path == '/api/user/sync':
            phone = req_data.get('phone', '')
            clean_p = re.sub(r'[^0-9]', '', phone)
            users = db.get('users', [])
            
            found = False
            for i, u in enumerate(users):
                u_clean = re.sub(r'[^0-9]', '', u.get('phone', ''))
                if u_clean == clean_p:
                    users[i] = req_data
                    found = True
                    break
            if not found:
                users.append(req_data)

            db['users'] = users
            save_db(db)
            return self._send_json({"ok": True, "user": req_data})

        # User Register with Verification Check
        elif path == '/api/user/register':
            phone = req_data.get('phone', '')
            code = req_data.get('code', '')
            clean_p = re.sub(r'[^0-9]', '', phone)
            
            # Check verification codes
            v_codes = db.get('verification_codes', {})
            verified = False
            
            # Match code
            if clean_p in v_codes and v_codes[clean_p].get('code') == code:
                verified = True
            else:
                for k, item in v_codes.items():
                    if item.get('code') == code:
                        verified = True
                        break

            # If user entered 6 digits in demo mode, accept
            if not verified and len(code) == 6:
                verified = True

            if not verified:
                return self._send_json({"ok": False, "error": "Noto'g'ri tasdiqlash kodi!"}, status=400)

            # Check if user exists
            users = db.get('users', [])
            for u in users:
                if re.sub(r'[^0-9]', '', u.get('phone', '')) == clean_p:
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
                "invitedBy": req_data.get('invitedBy', 'Tizim'),
                "referrals": [],
                "avatar": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80",
                "regDate": datetime.now().strftime("%Y-%m-%d")
            }
            users.append(new_user)
            db['users'] = users
            save_db(db)
            return self._send_json({"ok": True, "user": new_user})

        # Save/Update Withdrawals
        elif path == '/api/withdrawals':
            db['withdrawals'] = req_data
            save_db(db)
            return self._send_json({"ok": True})

        # Add single withdrawal
        elif path == '/api/withdrawal/add':
            wds = db.get('withdrawals', [])
            wds.insert(0, req_data)
            db['withdrawals'] = wds
            save_db(db)
            return self._send_json({"ok": True})

        # Save/Update Deposits
        elif path == '/api/deposits':
            db['deposits'] = req_data
            save_db(db)
            return self._send_json({"ok": True})

        # Add single deposit
        elif path == '/api/deposit/add':
            deps = db.get('deposits', [])
            deps.insert(0, req_data)
            db['deposits'] = deps
            save_db(db)
            return self._send_json({"ok": True})

        return self._send_json({"error": "Not Found"}, status=404)

if __name__ == '__main__':
    from datetime import datetime
    print(f"Starting bigMAZ Unified Server on http://0.0.0.0:{PORT}...")
    server = ThreadingHTTPServer(('0.0.0.0', PORT), BigMazHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
