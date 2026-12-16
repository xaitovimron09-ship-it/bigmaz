# bigMAZ PRO Enterprise — Railway.app Deploy Qo'llanmasi

## Railway.app orqali 24/7 Bepul Ishga Tushirish

1. [railway.app](https://railway.app) saytiga kiring va GitHub hisobingiz bilan tizimga kiring.
2. **New Project** -> **Deploy from GitHub repo** tugmasini bosing.
3. **`bigmaz`** repozitoriysini tanlang.
4. Railway **Variables** bo'limiga quyidagini qo'shing (ixtiyoriy, standart token ham kiritilgan):
   - `BOT_TOKEN` = `9258482321:AAGJWbhuCiClZQ0zDJuf4VTgOTV0_GJm4vM`
5. **Settings -> Networking -> Generate Domain** tugmasini bosing — doimiy HTTPS havola olasiz (masalan `https://bigmaz-production.up.railway.app`).

> Eslatma: Sayt va Telegram bot (`@bigmaz_bussines_bot`) bitta jarayonda (`server.py`) baravar ishlaydi va barcha ma'lumotlar `database.json` orqali bir vaqtda sinxronizatsiya qilinadi.
> Railway bepul rejasida qayta deploy qilinganda `database.json` yangilanmasligi uchun Railway'da **Volume** (`/app/database.json` emas, papka mount qilib) ulash yoki oddiy ishlash uchun o'zgarishlarsiz qoldirish mumkin.

## Yashirin Admin Panel
- Havola: `https://<sizning-domeningiz>/admin.html`
- Login: `bexruz`
- Parol: `bexruz`
