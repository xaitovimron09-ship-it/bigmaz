#!/usr/bin/env python3
"""
bigMAZ PRO Enterprise - Official Telegram Verification & Cabinet Bot
Bot: @bigmaz_bussines_bot
Direct Real-time Shared Database Sync
"""

import time
import json
import random
import re
import os
import urllib.request
from datetime import datetime

# ==================== SOZLAMALAR ====================
BOT_TOKEN = os.environ.get("BOT_TOKEN", "9258482321:AAGJWbhuCiClZQ0zDJuf4VTgOTV0_GJm4vM")
API_BASE = f"https://api.telegram.org/bot{BOT_TOKEN}"

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(SCRIPT_DIR, "database.json")


def load_db():
    if not os.path.exists(DB_FILE):
        return {"config": {}, "users": [], "withdrawals": [], "deposits": [], "verification_codes": {}, "chat_phones": {}}
    try:
        with open(DB_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        print(f"[BOT DB ERROR] load_db: {e}")
        return {"config": {}, "users": [], "withdrawals": [], "deposits": [], "verification_codes": {}, "chat_phones": {}}


def save_db(data):
    try:
        tmp_file = DB_FILE + ".tmp"
        with open(tmp_file, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        os.replace(tmp_file, DB_FILE)
        return True
    except Exception as e:
        print(f"[BOT DB ERROR] save_db: {e}")
        return False


# In-memory cache backed by database.json["chat_phones"]
CHAT_PHONES = {}


def get_site_url(db=None):
    env_url = os.environ.get("SITE_URL", "").strip()
    if env_url:
        return env_url
    render_url = os.environ.get("RENDER_EXTERNAL_URL", "").strip()
    if render_url:
        return render_url
    railway_domain = os.environ.get("RAILWAY_PUBLIC_DOMAIN", "").strip()
    if railway_domain:
        return f"https://{railway_domain}"
    if db:
        cfg_url = db.get("config", {}).get("siteUrl", "").strip()
        if cfg_url and "bigmaz.onrender.com" not in cfg_url:
            return cfg_url
    return "https://otd-pfft.onrender.com"


def call_api(method, params=None):
    url = f"{API_BASE}/{method}"
    try:
        data = json.dumps(params).encode('utf-8') if params else None
        headers = {'Content-Type': 'application/json'}
        req = urllib.request.Request(url, data=data, headers=headers)
        with urllib.request.urlopen(req, timeout=35) as response:
            res = response.read().decode('utf-8')
            return json.loads(res)
    except Exception as e:
        if "timed out" in str(e).lower():
            return {'ok': True, 'result': []}
        print(f"[XATO] Telegram API ({method}): {e}")
        return None


def send_message(chat_id, text, reply_markup=None):
    params = {
        'chat_id': chat_id,
        'text': text,
        'parse_mode': 'HTML'
    }
    if reply_markup:
        params['reply_markup'] = reply_markup
    return call_api('sendMessage', params)


def send_photo_file(chat_id, file_path, caption=None):
    if not os.path.exists(file_path):
        return None
    boundary = f"----OTDBoundary{int(time.time() * 1000)}"
    parts = []
    parts.append(
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"chat_id\"\r\n\r\n{chat_id}\r\n".encode("utf-8")
    )
    if caption:
        parts.append(
            f"--{boundary}\r\nContent-Disposition: form-data; name=\"caption\"\r\n\r\n{caption}\r\n".encode("utf-8")
        )
    filename = os.path.basename(file_path)
    with open(file_path, "rb") as f:
        img_bytes = f.read()
    parts.append(
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"photo\"; filename=\"{filename}\"\r\nContent-Type: image/png\r\n\r\n".encode("utf-8")
        + img_bytes
        + f"\r\n--{boundary}--\r\n".encode("utf-8")
    )
    body = b"".join(parts)
    req = urllib.request.Request(
        f"{API_BASE}/sendPhoto",
        data=body,
        headers={'Content-Type': f'multipart/form-data; boundary={boundary}'}
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except Exception as e:
        print(f"[XATO] sendPhoto: {e}")
        return None


def send_document_file(chat_id, file_path, caption=None):
    if not os.path.exists(file_path):
        return None
    boundary = f"----OTDDocBoundary{int(time.time() * 1000)}"
    parts = [
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"chat_id\"\r\n\r\n{chat_id}\r\n".encode("utf-8")
    ]
    if caption:
        parts.append(
            f"--{boundary}\r\nContent-Disposition: form-data; name=\"caption\"\r\n\r\n{caption}\r\n".encode("utf-8")
        )
    filename = os.path.basename(file_path)
    with open(file_path, "rb") as f:
        doc_bytes = f.read()
    parts.append(
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"document\"; filename=\"{filename}\"\r\nContent-Type: application/vnd.android.package-archive\r\n\r\n".encode("utf-8")
        + doc_bytes
        + f"\r\n--{boundary}--\r\n".encode("utf-8")
    )
    body = b"".join(parts)
    req = urllib.request.Request(
        f"{API_BASE}/sendDocument",
        data=body,
        headers={'Content-Type': f'multipart/form-data; boundary={boundary}'}
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except Exception as e:
        print(f"[XATO] sendDocument: {e}")
        return None


def get_celebration_sticker_ids():
    """Fetch guaranteed-valid celebration stickers dynamically from Telegram AnimatedEmojies."""
    res = call_api('getStickerSet', {'name': 'AnimatedEmojies'})
    if not res or not res.get('ok'):
        return []
    stickers = res.get('result', {}).get('stickers', [])
    picked = []
    target_emojis = ('🎉', '🥳', '🚀', '🔥', '✨', '💎', '⚡')
    for st in stickers:
        if st.get('emoji') in target_emojis and st.get('file_id'):
            picked.append(st['file_id'])
    if not picked and stickers:
        picked = [st['file_id'] for st in stickers[:2] if st.get('file_id')]
    return picked[:2]


def collect_all_chat_ids(db):
    ids = set()
    for key in db.get("bot_users", {}).keys():
        try:
            ids.add(int(key))
        except Exception:
            pass
    for key in db.get("chat_phones", {}).keys():
        try:
            ids.add(int(key))
        except Exception:
            pass
    for _, item in db.get("verification_codes", {}).items():
        cid = item.get("chat_id") if isinstance(item, dict) else None
        if cid:
            try:
                ids.add(int(cid))
            except Exception:
                pass
    return sorted(ids)


def broadcast_update_to_all(site_url=None, custom_text=None):
    db = load_db()
    target_url = (site_url or get_site_url(db)).strip()
    chat_ids = collect_all_chat_ids(db)
    stickers = get_celebration_sticker_ids()

    text_body = custom_text or (
        "🚀 <b>OTD PRO — Platforma versiyasi yangilandi!</b>\n\n"
        "✨ Barcha yangilanishlar va o'zgarishlar muvaffaqiyatli amalga oshirildi:\n"
        "• Yangi Oq va Oltin (White &amp; Gold) premium dizayn\n"
        "• Kabinetda Daromad statistikasi (Bugungi, Kechagi, Haftalik, Oylik)\n"
        "• To'lov va Depozitlar Tarixi (Tekshiruvda / To'lanmoqda / To'landi)\n"
        "• Yangilangan OTD PRO mobil ilovasi (.APK va Tezkor O'rnatish)\n\n"
        "👇 Yangilangan platformaga kirish uchun pastdagi tugmani bosing:"
    )

    inline_kb = {
        'inline_keyboard': [
            [{'text': "🌐 OTD PRO Saytiga O'tish", 'url': target_url}]
        ]
    }

    sent = 0
    failed = 0
    for cid in chat_ids:
        if stickers:
            call_api('sendSticker', {
                'chat_id': cid,
                'sticker': stickers[0],
                'reply_markup': main_menu_keyboard()
            })
            time.sleep(0.04)
        res = send_message(cid, text_body, reply_markup=inline_kb)
        if res and res.get('ok'):
            sent += 1
        else:
            failed += 1
        time.sleep(0.05)

    return {
        "ok": True,
        "total": len(chat_ids),
        "sent": sent,
        "failed": failed,
        "site_url": target_url,
        "sticker_used": bool(stickers)
    }


def main_menu_keyboard():
    return {
        'keyboard': [
            [{'text': '💼 Mening Balansim'}, {'text': '⭐ Kredit Ballim'}],
            [{'text': '🚚 Mening Faol Flotim'}, {'text': '💳 Biriktirilgan Bank Kartam'}],
            [{'text': "🌐 Saytga O'tish (OTD)"}, {'text': "📞 Qo'llab-quvvatlash"}]
        ],
        'resize_keyboard': True
    }


def contact_request_keyboard():
    return {
        'keyboard': [
            [{'text': '📱 Telefon Raqamimni Yuborish', 'request_contact': True}],
            [{'text': "🌐 Saytga O'tish (OTD)"}]
        ],
        'resize_keyboard': True,
        'one_time_keyboard': True
    }


def get_phone_for_chat(chat_id, db):
    phone = CHAT_PHONES.get(chat_id)
    if phone:
        return phone

    chat_key = str(chat_id)
    chat_phones = db.get("chat_phones", {})
    if chat_key in chat_phones:
        CHAT_PHONES[chat_id] = chat_phones[chat_key]
        return chat_phones[chat_key]

    # Recover from verification_codes persisted by chat_id
    for _, v in db.get("verification_codes", {}).items():
        if v.get("chat_id") == chat_id and v.get("phone"):
            CHAT_PHONES[chat_id] = v["phone"]
            return v["phone"]
    return None


def get_live_user(chat_id):
    db = load_db()
    phone = get_phone_for_chat(chat_id, db)
    users = db.get("users", [])

    if not phone:
        return None

    clean_target = re.sub(r'[^0-9]', '', phone)
    if len(clean_target) < 7:
        return None

    tail = clean_target[-9:]
    for u in users:
        u_clean = re.sub(r'[^0-9]', '', u.get('phone', ''))
        if len(u_clean) >= 7 and (u_clean.endswith(tail) or clean_target.endswith(u_clean[-9:])):
            return u
    return None


def track_bot_user(msg, action_label, phone_override=None):
    chat_id = msg.get('chat', {}).get('id')
    if not chat_id:
        return
    frm = msg.get('from', {}) or {}
    db = load_db()
    bot_users = db.setdefault("bot_users", {})
    key = str(chat_id)
    prev = bot_users.get(key, {})
    phone = phone_override or prev.get("phone") or get_phone_for_chat(chat_id, db) or ""
    bot_users[key] = {
        "chat_id": chat_id,
        "first_name": frm.get('first_name', prev.get('first_name', 'Foydalanuvchi')),
        "last_name": frm.get('last_name', prev.get('last_name', '')),
        "username": frm.get('username', prev.get('username', '')),
        "phone": phone,
        "last_action": action_label or prev.get('last_action', ''),
        "last_seen_ts": time.time(),
        "last_seen": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "total_actions": int(prev.get("total_actions", 0)) + 1
    }
    save_db(db)


def handle_update(update):
    msg = update.get('message')
    if not msg:
        return

    chat_id = msg.get('chat', {}).get('id')
    user_first = msg.get('from', {}).get('first_name', 'Foydalanuvchi')
    text = msg.get('text', '').strip()
    contact = msg.get('contact')

    # Track live bot activity for admin panel
    action_desc = "📱 Telefon yubordi" if contact else (text[:40] if text else "Boshqa harakat")
    track_bot_user(msg, action_desc, phone_override=(contact.get('phone_number') if contact else None))

    # 1. /logo yoki /icon — BotFather uchun OTD logotipini yuborish
    if text in ('/logo', '/icon'):
        icon_path = os.path.join(SCRIPT_DIR, "otd-bot-icon.png")
        if not os.path.exists(icon_path):
            icon_path = os.path.join(SCRIPT_DIR, "icon-512.png")
        send_photo_file(chat_id, icon_path, caption="✨ OTD PRO rasmiy logotipi (@BotFather -> /setuserpic orqali o'rnatish uchun)")
        return

    # 1B. /apk — Android OTD-PRO.apk faylini yuborish
    if text == '/apk':
        apk_path = os.path.join(SCRIPT_DIR, "OTD-PRO.apk")
        apk_url = os.environ.get(
            "APK_DOWNLOAD_URL",
            "https://github.com/xaitovimron09-ship-it/bigmaz/releases/latest/download/OTD-PRO.apk"
        )
        if not os.path.exists(apk_path):
            try:
                send_message(chat_id, "⏳ <b>OTD-PRO.apk</b> tayyorlanmoqda, biroz kuting...")
                urllib.request.urlretrieve(apk_url, apk_path)
            except Exception as e:
                send_message(chat_id, f"📲 <b>OTD-PRO.apk yuklab olish havolasi:</b>\n\n{apk_url}")
                return
        res = send_document_file(chat_id, apk_path, caption="📲 OTD PRO rasmiy Android ilovasi (OTD-PRO.apk)")
        if not res or not res.get('ok'):
            send_message(chat_id, f"📲 <b>OTD-PRO.apk yuklab olish havolasi:</b>\n\n{apk_url}")
        return

    # 2. /start buyrug'i
    if text.startswith('/start'):
        welcome_text = (
            f"🚚 <b>Assalomu alaykum, {user_first}!</b>\n\n"
            f"<b>OTD PRO Enterprise</b> rasmiy platforma botiga xush kelibsiz.\n\n"
            f"Saytda hisob yaratish va 6 xonali tasdiqlash kodini olish uchun quyidagi "
            f"<b>'📱 Telefon Raqamimni Yuborish'</b> tugmasini bosing yoki telefon raqamingizni yuboring:"
        )
        send_message(chat_id, welcome_text, reply_markup=contact_request_keyboard())
        return

    # 2. Telefon raqam (Kontakt yoki yozma)
    phone = None
    if contact:
        phone = contact.get('phone_number', '')
    elif re.match(r'^\+?[0-9]{9,15}$', text.replace(' ', '')):
        phone = text.replace(' ', '')

    if phone:
        if not phone.startswith('+'):
            phone = '+' + phone

        CHAT_PHONES[chat_id] = phone
        clean_p = re.sub(r'[^0-9]', '', phone)

        # 6 xonali tasdiqlash kodi
        v_code = str(random.randint(100000, 999999))

        db = load_db()
        db.setdefault("verification_codes", {})
        db.setdefault("chat_phones", {})

        db["chat_phones"][str(chat_id)] = phone
        db["verification_codes"][clean_p] = {
            "phone": phone,
            "code": v_code,
            "chat_id": chat_id,
            "time": time.time(),
            "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        }
        save_db(db)

        resp_text = (
            f"✅ <b>Telefon raqamingiz tasdiqlandi:</b> <code>{phone}</code>\n\n"
            f"🔑 <b>Sizning Tasdiqlash Kodingiz:</b>\n"
            f"👉 <code>{v_code}</code> 👈\n\n"
            f"<i>Ushbu 6 xonali kodni OTD saytida ro'yxatdan o'tish oynasiga kiriting va hisobingizni faollashtiring!</i>"
        )
        send_message(chat_id, resp_text, reply_markup=main_menu_keyboard())
        return

    # 3. Menyu buyruqlari (Real-time live database sync!)
    live_u = get_live_user(chat_id)

    if text == '💼 Mening Balansim':
        if live_u:
            bal = live_u.get('balance', 0)
            today_e = live_u.get('todayEarn', 0)
            u_name = live_u.get('fio', user_first)
            u_phone = live_u.get('phone', "Noma'lum")
            bal_text = (
                f"💼 <b>Sizning Hamyon Balansingiz:</b>\n\n"
                f"👤 Foydalanuvchi: <b>{u_name}</b>\n"
                f"📱 Telefon: <code>{u_phone}</code>\n"
                f"💰 <b>Asosiy Balans: {bal:,.0f} SO'M</b>\n"
                f"📈 Bugungi Daromad: <b>+{today_e:,.0f} SO'M</b>"
            )
        else:
            bal_text = (
                f"💼 <b>Hamyon Balansi:</b>\n\n"
                f"Siz hali saytda ro'yxatdan o'tmagansiz yoki raqamingiz ulanmagan.\n"
                f"Avval <b>'📱 Telefon Raqamimni Yuborish'</b> tugmasini bosib raqamingizni yuboring va saytda ro'yxatdan o'ting!"
            )
        send_message(chat_id, bal_text, reply_markup=main_menu_keyboard())

    elif text == '⭐ Kredit Ballim':
        score = live_u.get('creditScore', 70) if live_u else 70
        status_msg = "✅ Barcha moliyaviy operatsiyalar va pul yechish ruxsat etilgan." if score >= 70 else "⚠️ Kredit ballingiz 70 dan past! Pul yechish bloklangan. Rasmiy menejer bilan bog'laning."
        cr_text = (
            f"⭐ <b>Kredit Reytingi:</b>\n\n"
            f"Sizning ko'rsatkichingiz: <b>{score} / 100 ball</b>\n"
            f"{status_msg}\n\n"
            f"<i>* Minimal 70 ball talab qilinadi.</i>"
        )
        send_message(chat_id, cr_text, reply_markup=main_menu_keyboard())

    elif text == '🚚 Mening Faol Flotim':
        pkg_key = (live_u.get('unlockedPkg', 's') if live_u else 's').upper()
        db = load_db()
        pkgs = db.get('config', {}).get('packagesData', {})
        pkg_info = pkgs.get(pkg_key.lower(), {})
        pkg_name = pkg_info.get('name', f"VIP {pkg_key}")

        tier_text = (
            f"🚚 <b>Faol Logistika Flotingiz:</b>\n\n"
            f"Toifa: <b>{pkg_name}</b>\n"
            f"Holati: 🟢 <b>Faol (Reyslar biriktirilgan)</b>\n"
            f"Sug'urta: 🛡️ <b>100% Davlat Kafolati (CMR)</b>\n\n"
            f"<i>Yangi flotga o'tish uchun saytga kiring.</i>"
        )
        send_message(chat_id, tier_text, reply_markup=main_menu_keyboard())

    elif text == '💳 Biriktirilgan Bank Kartam':
        card_num = live_u.get('bankCard', '') if live_u else ''
        holder = live_u.get('cardHolder', '') if live_u else ''

        if card_num and len(card_num) >= 16:
            masked = card_num[:4] + " •••• •••• " + card_num[-4:]
            card_text = (
                f"💳 <b>Biriktirilgan Bank Kartangiz:</b>\n\n"
                f"Raqam: <code>{masked}</code>\n"
                f"Karta Egasi: <b>{holder or live_u.get('fio')}</b>\n"
                f"Holati: 🔒 <b>Bir marta biriktirilgan va himoyalangan</b>\n\n"
                f"<i>* Xavfsizlik yuzasidan o'zgartirish faqat rasmiy menejer orqali bajariladi.</i>"
            )
        else:
            card_text = (
                f"💳 <b>Bank Kartasi:</b>\n\n"
                f"Hali bank kartangiz biriktirilmagan!\n"
                f"Saytdagi profil bo'limiga kirib, <b>'Bank kartasini biriktirish'</b> oynasi orqali kartangizni ulang."
            )
        send_message(chat_id, card_text, reply_markup=main_menu_keyboard())

    elif text in ("🌐 Saytga O'tish (OTD)", "🌐 Saytga O'tish (bigMAZ)"):
        db = load_db()
        site_url = get_site_url(db)
        site_text = f"🌐 <b>OTD Rasmiy Platformasi:</b>\n\n{site_url}"
        send_message(chat_id, site_text, reply_markup=main_menu_keyboard())

    elif text == "📞 Qo'llab-quvvatlash":
        db = load_db()
        mgr = db.get('config', {}).get('managerTelegram', 'bexruz_admin').replace('@', '')
        help_text = (
            f"📞 <b>Rasmiy Yordam va Menejer:</b>\n\n"
            f"Barcha savollar, depozit yoki balans masalalarida menejerga murojaat qiling:\n"
            f"👉 <b>@{mgr}</b>"
        )
        send_message(chat_id, help_text, reply_markup=main_menu_keyboard())
    else:
        send_message(chat_id, "Kerakli bo'limni tanlash uchun pastdagi tugmalardan foydalaning:", reply_markup=main_menu_keyboard())


def run_polling():
    print("=" * 60)
    print("🚚 @bigmaz_bussines_bot - Real-time Database Sync faollashdi!")
    print("=" * 60)

    me = call_api('getMe')
    if me and me.get('ok'):
        b_info = me.get('result', {})
        print(f"✓ Bot ulandi: @{b_info.get('username')} ({b_info.get('first_name')})")

    offset = 0
    while True:
        try:
            updates = call_api('getUpdates', {'offset': offset, 'timeout': 20})
            if updates and updates.get('ok'):
                for item in updates.get('result', []):
                    offset = item['update_id'] + 1
                    handle_update(item)
            time.sleep(0.5)
        except KeyboardInterrupt:
            print("\nBot to'xtatildi.")
            break
        except Exception as e:
            print(f"[XATO] Polling: {e}")
            time.sleep(2)


if __name__ == '__main__':
    run_polling()
