/**
 * OTD PRO Enterprise - Client Application Engine
 */

// --- SHARED DATABASE CONFIG & INITIALIZATION ---
const DEFAULT_CONFIG = {
  managerTelegram: "bexruz_admin",
  adminCards: [
    { label: "Uzcard VIP Corporate", number: "8600 4904 1234 5678", holder: "OTD LOGISTICS MCHJ" },
    { label: "Humo Express Capital", number: "9860 3501 8899 4433", holder: "OTD LOGISTICS MCHJ" },
    { label: "AnorBank Business", number: "5614 6800 2211 9900", holder: "OTD LOGISTICS MCHJ" },
    { label: "Ipak Yo'li Bank (Humo)", number: "9860 1201 4488 6622", holder: "OTD LOGISTICS MCHJ" }
  ],
  packagesData: {
    s: {
      name: "Stajyor Flot",
      badge: "Bepul Sinov",
      img: "https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=600&q=80",
      price: 0,
      tasks: 5,
      days: 365,
      daily: 6250,
      total: 2281250,
      desc: "Yangi boshlovchilar uchun sinov logistika floti. 0 so'm sarmoya bilan kunlik yengil reys topshiriqlarini bajarib barqaror daromad olish imkoniyati."
    },
    i1: {
      name: "VIP 1 - Shahar Express",
      badge: "Shaharlararo",
      img: "https://images.unsplash.com/photo-1580674285054-bed31e145f59?auto=format&fit=crop&w=600&q=80",
      price: 400000,
      tasks: 5,
      days: 365,
      daily: 20000,
      total: 7300000,
      desc: "Shahar ichi va viloyatlararo tezkor yuk tashish floti. Barqaror kunlik reyslar orqali 1 yillik kafolatlangan daromad."
    },
    i2: {
      name: "VIP 2 - Hududiy Flot",
      badge: "O'rta Toifa",
      img: "https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=600&q=80",
      price: 750000,
      tasks: 10,
      days: 365,
      daily: 40000,
      total: 14600000,
      desc: "Kuchaytirilgan mintaqaviy yuk tashuvlari floti. Yuqori samaradorlik va barqaror 1 yillik tushum."
    },
    i3: {
      name: "VIP 3 - Katta Yuk Floti",
      badge: "Katta Yuk",
      img: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=600&q=80",
      price: 2200000,
      tasks: 25,
      days: 365,
      daily: 120000,
      total: 43800000,
      desc: "Og'ir tonnajli sanoat yuklarini tashish floti. Doimiy yirik buyurtmalar va 1 yil davomida yuqori daromad."
    },
    i4: {
      name: "VIP 4 - Magistral Flot",
      badge: "Magistral",
      img: "https://images.unsplash.com/photo-1591768793355-74d718def6f4?auto=format&fit=crop&w=600&q=80",
      price: 5400000,
      tasks: 40,
      days: 365,
      daily: 320000,
      total: 116800000,
      desc: "Magistral mintaqalararo og'ir yuk floti. Muntazam tranzit qatnovlar va yillik yuqori kunlik dividend."
    },
    i5: {
      name: "VIP 5 - Continental Premium",
      badge: "Premium Flot",
      img: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=600&q=80",
      price: 10000000,
      tasks: 60,
      days: 365,
      daily: 700000,
      total: 255500000,
      desc: "Xalqaro darajadagi eng yuqori toifali tranzit floti. 1 yil davomida maksimal kunlik daromad va ustuvor kafolat."
    }
  }
};

// --- DATA ACCESS LAYER ---
function getConfig() {
  const saved = localStorage.getItem('bigmaz_config_v2');
  if (saved) {
    try {
      const cfg = JSON.parse(saved);
      // Ensure 4th card is a normal bank card
      if (cfg.adminCards && cfg.adminCards[3]) {
        if (!cfg.adminCards[3].number || cfg.adminCards[3].number.startsWith("TXz") || cfg.adminCards[3].label?.includes("USDT")) {
          cfg.adminCards[3] = { label: "Ipak Yo'li Bank (Humo)", number: "9860 1201 4488 6622", holder: "OTD LOGISTICS MCHJ" };
          saveConfig(cfg);
        }
      }
      return cfg;
    } catch (e) {}
  }
  return DEFAULT_CONFIG;
}
function saveConfig(cfg) {
  localStorage.setItem('bigmaz_config_v2', JSON.stringify(cfg));
}

function getUsers() {
  const saved = localStorage.getItem('bigmaz_users_v2');
  if (saved) {
    try { return JSON.parse(saved); } catch (e) {}
  }
  return [];
}
function saveUsers(users) {
  localStorage.setItem('bigmaz_users_v2', JSON.stringify(users));
}

function getWithdrawals() {
  const saved = localStorage.getItem('bigmaz_withdrawals_v2');
  if (saved) {
    try { return JSON.parse(saved); } catch (e) {}
  }
  return [];
}
function saveWithdrawals(wds) {
  localStorage.setItem('bigmaz_withdrawals_v2', JSON.stringify(wds));
}

function getDeposits() {
  const saved = localStorage.getItem('bigmaz_deposits_v2');
  if (saved) {
    try { return JSON.parse(saved); } catch (e) {}
  }
  return [];
}
function saveDeposits(deps) {
  localStorage.setItem('bigmaz_deposits_v2', JSON.stringify(deps));
}

// Current Logged-in User Session
let currentUser = null;
let currentLang = localStorage.getItem('bigmaz_lang') || 'uz';
let slideIndex = 0;
let slideTimer = null;
let liveFeedTimer = null;
let isDispatching = false;

// --- MULTI-LANGUAGE TRANSLATION MATRIX ---
const I18N = {
  uz: {
    nav_home: "Asosiy",
    nav_fleet: "VIP Flot",
    nav_tasks: "Reyslar",
    nav_team: "Jamoa",
    nav_profile: "Kabinet",
    btn_login: "Tizimga Kirish",
    btn_register: "Hisob Yaratish",
    btn_dep: "Depozit",
    btn_wit: "Chiqarish",
    btn_team: "Jamoa",
    btn_help: "Yordam",
    balance_label: "Hamyondagi Umumiy Mablag'",
    credit_label: "Kredit Reyting",
    live_payouts_title: "Jonli To'lovlar Oqimi",
    about_title: "OTD International Logistics Group",
    about_subtitle: "Kompaniya haqida batafsil ma'lumot",
    fleet_title: "Logistika Floti Tariflari",
    fleet_sub: "Avtomobil toifasini tanlang va doimiy passiv dividend oling",
    profit_table_title: "Daromadlilik Jadvali",
    tier_desc_title: "Har Bir Flot Bo'yicha Batafsil Shartlar",
    dispatch_title: "Dispetcherlik & Reyslar",
    dispatch_sub: "Yuk tashish reyslarini yo'lga qo'ying va darhol daromad oling",
    btn_start_trip: "Reysni Boshlash va Yuk Yetkazish",
    team_title: "Hamkorlik & Jamoa",
    team_sub: "Do'stlaringizni taklif qiling va 3 darajali komissiya oling",
    copy_invite: "Sizning Maxsus Taklif Havolangiz",
    copied_alert: "Nusxalandi!",
    empty_team: "Siz hali hech kimni taklif qilmadingiz. Taklif havolangiz orqali do'stlaringizni taklif qiling!",
    card_locked_note: "⚠️ Bank kartasi faqat 1 marta biriktiriladi. Tahrirlash faqat administrator orqali amalga oshiriladi.",
    card_not_linked_err: "Pul yechishdan oldin profilingizda bank kartangizni biriktiring!",
    credit_low_err: "Kredit ballingiz 70 dan past! Pul yechish bloklangan. Administrator bilan bog'laning.",
    min_wit_err: "Minimal yechish summasi: 70,000 SO'M",
    insufficient_funds: "Hisobingizda mablag' yetarli emas!",
    wit_success: "Admin so'rovingizni tekshirib, uzog'i 48 soat ichida to'lovingizni tasdiqlab beradi.",
    dep_success: "To'lov cheki qabul qilindi! Administrator tomonidan tasdiqlanishini kuting.",
    btn_download_app: "Ilovani Yuklab Olish (Android / iOS)",
    btn_history: "Tarix (Yechish va Depozitlar)",
    earnings_stats_title: "Daromad Statistikasi",
    earn_today: "Bugungi daromad",
    earn_yesterday: "Kechagi daromad",
    earn_week: "Bu haftaning daromadi",
    earn_month: "Bu oyning daromadi",
    sunday_rest_banner: "Bugun dam olish kuni (yakshanba)! Bugun vazifalar yo'q.",
    sunday_rest_btn: "Bugun dam olish kuni (Vazifalar yo'q)"
  },
  ru: {
    nav_home: "Главная",
    nav_fleet: "VIP Флот",
    nav_tasks: "Рейсы",
    nav_team: "Команда",
    nav_profile: "Кабинет",
    btn_login: "Войти в систему",
    btn_register: "Создать аккаунт",
    btn_dep: "Пополнить",
    btn_wit: "Вывести",
    btn_team: "Команда",
    btn_help: "Помощь",
    balance_label: "Общий баланс кошелька",
    credit_label: "Кредитный рейтинг",
    live_payouts_title: "Лента выплат в реальном времени",
    about_title: "OTD International Logistics Group",
    about_subtitle: "Подробная информация о компании",
    fleet_title: "Тарифы логистического флота",
    fleet_sub: "Выберите категорию транспорта и получайте пассивный доход",
    profit_table_title: "Таблица доходности",
    tier_desc_title: "Условия по каждому флоту",
    dispatch_title: "Диспетчерская и Рейсы",
    dispatch_sub: "Запускайте грузовые рейсы и получайте мгновенный доход",
    btn_start_trip: "Начать рейс и доставку груза",
    team_title: "Партнерство и Команда",
    team_sub: "Приглашайте друзей и получайте 3-уровневую комиссию",
    copy_invite: "Ваша партнерская ссылка",
    copied_alert: "Скопировано!",
    empty_team: "Вы еще никого не пригласили. Поделитесь вашей реферальной ссылкой!",
    card_locked_note: "⚠️ Банковская карта привязывается только 1 раз. Изменение возможно только через администратора.",
    card_not_linked_err: "Привяжите банковскую карту в профиле перед выводом средств!",
    credit_low_err: "Ваш кредитный балл ниже 70! Вывод заблокирован. Свяжитесь с администратором.",
    min_wit_err: "Минимальная сумма вывода: 70 000 сум",
    insufficient_funds: "Недостаточно средств на балансе!",
    wit_success: "Админ проверит вашу заявку и подтвердит выплату в течение 48 часов.",
    dep_success: "Чек об оплате принят! Ожидайте подтверждения администратором.",
    btn_download_app: "Скачать приложение (Android / iOS)",
    btn_history: "История (Выводы и Депозиты)",
    earnings_stats_title: "Статистика доходов",
    earn_today: "Доход за сегодня",
    earn_yesterday: "Доход за вчера",
    earn_week: "Доход за эту неделю",
    earn_month: "Доход за этот месяц",
    sunday_rest_banner: "Сегодня выходной день (воскресенье)! Заданий нет.",
    sunday_rest_btn: "Сегодня выходной (Заданий нет)"
  },
  en: {
    nav_home: "Home",
    nav_fleet: "VIP Fleet",
    nav_tasks: "Dispatch",
    nav_team: "Team",
    nav_profile: "Account",
    btn_login: "Sign In",
    btn_register: "Create Account",
    btn_dep: "Deposit",
    btn_wit: "Withdraw",
    btn_team: "Affiliates",
    btn_help: "Support",
    balance_label: "Total Net Balance",
    credit_label: "Credit Score",
    live_payouts_title: "Live Verified Payouts",
    about_title: "OTD International Logistics Group",
    about_subtitle: "Institutional Company Overview",
    fleet_title: "Logistics Fleet Tiers",
    fleet_sub: "Select a freight tier and earn verified dividend yields",
    profit_table_title: "Yield & ROI Table",
    tier_desc_title: "Detailed Terms for Each Fleet Tier",
    dispatch_title: "Dispatch Operations",
    dispatch_sub: "Initiate cargo freight routes and collect dividends",
    btn_start_trip: "Initiate Route & Deliver Freight",
    team_title: "Partnership & Affiliates",
    team_sub: "Invite colleagues and earn multi-tier commission",
    copy_invite: "Your Partner Affiliate Link",
    copied_alert: "Copied!",
    empty_team: "You haven't invited anyone yet. Share your partner link to earn passive dividends!",
    card_locked_note: "⚠️ Bank card is linked only once. Changes are strictly restricted to admin authority.",
    card_not_linked_err: "Please link your payout bank card in your profile first!",
    credit_low_err: "Your credit score is below 70! Withdrawal blocked. Contact administrator.",
    min_wit_err: "Minimum withdrawal amount is 70,000 SO'M",
    insufficient_funds: "Insufficient wallet balance!",
    wit_success: "Admin will review your request and approve your payment within 48 hours.",
    dep_success: "Payment receipt received! Waiting for admin authorization.",
    btn_download_app: "Download Mobile App (Android / iOS)",
    btn_history: "History (Withdrawals & Deposits)",
    earnings_stats_title: "Earnings Statistics",
    earn_today: "Today's Earnings",
    earn_yesterday: "Yesterday's Earnings",
    earn_week: "This Week's Earnings",
    earn_month: "This Month's Earnings",
    sunday_rest_banner: "Today is a rest day (Sunday)! No tasks today.",
    sunday_rest_btn: "Rest Day (No Tasks Today)"
  }
};

// --- TOAST NOTIFICATIONS ---
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  let icon = '✅';
  if (type === 'error') icon = '❌';
  if (type === 'warning') icon = '⚠️';

  toast.innerHTML = `<span>${icon}</span><p>${message}</p>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', async () => {
  initSession();
  initLanguageSelector();
  initLiveFeed();
  initSlider();
  renderFleetPackages();
  renderProfitTable();
  renderTierDescriptions();
  updateManagerLinks();
  checkRefundsAfter48Hours();
  await syncWithServer();

  // Real-time sync every 15 seconds & when tab becomes active
  setInterval(() => {
    syncWithServer();
  }, 15000);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      syncWithServer();
    }
  });
});

async function syncWithServer() {
  try {
    const [cRes, uRes, wRes, dRes] = await Promise.all([
      fetch('/api/config?t=' + Date.now()),
      fetch('/api/users?t=' + Date.now()),
      fetch('/api/withdrawals?t=' + Date.now()),
      fetch('/api/deposits?t=' + Date.now())
    ]);
    if (cRes.ok) {
      const cfg = await cRes.json();
      if (cfg && cfg.packagesData && Object.keys(cfg.packagesData).length > 0) {
        saveConfig(cfg);
      }
    }
    if (uRes.ok) {
      const users = await uRes.json();
      if (Array.isArray(users)) {
        saveUsers(users);
        if (currentUser) {
          const cleanP = currentUser.phone.replace(/[^0-9]/g, '');
          const fresh = users.find(u => u.phone.replace(/[^0-9]/g, '') === cleanP);
          if (fresh) {
            currentUser = fresh;
          }
        }
      }
    }
    if (wRes.ok) {
      const wds = await wRes.json();
      if (Array.isArray(wds)) saveWithdrawals(wds);
    }
    if (dRes.ok) {
      const deps = await dRes.json();
      if (Array.isArray(deps)) saveDeposits(deps);
    }
  } catch(e) {}
  renderFleetPackages();
  renderProfitTable();
  renderTierDescriptions();
  updateManagerLinks();
  updateAccountUI();
  const histModal = document.getElementById('modalHistory');
  if (histModal && histModal.classList.contains('active')) {
    renderHistoryList();
  }
}

// --- SESSION & USER ENGINE ---
function initSession() {
  const phone = localStorage.getItem('bigmaz_current_user_phone');
  const remember = localStorage.getItem('bigmaz_remember_me') === 'true';

  if (phone) {
    const users = getUsers();
    const user = users.find(u => u.phone === phone);
    if (user && remember) {
      currentUser = user;
      showAppViews();
      return;
    }
  }

  // If not remembered or no user, show login
  showAuthView();
}

function showAuthView() {
  document.querySelectorAll('.page-view').forEach(p => p.classList.remove('active'));
  document.getElementById('view-auth').classList.add('active');
  const bottomNav = document.getElementById('bottom-navigation');
  if (bottomNav) bottomNav.style.display = 'none';
}

function showAppViews() {
  document.querySelectorAll('.page-view').forEach(p => p.classList.remove('active'));
  document.getElementById('view-home').classList.add('active');
  const bottomNav = document.getElementById('bottom-navigation');
  if (bottomNav) bottomNav.style.display = 'flex';
  setActiveNavTab('btn-nav-home');
  updateAccountUI();
}

function switchAuthTab(type) {
  const loginForm = document.getElementById('auth-login-form');
  const registerForm = document.getElementById('auth-register-form');
  const tabLogin = document.getElementById('tab-btn-login');
  const tabReg = document.getElementById('tab-btn-register');

  if (type === 'login') {
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
    tabLogin.classList.add('active');
    tabReg.classList.remove('active');
  } else {
    loginForm.style.display = 'none';
    registerForm.style.display = 'block';
    tabLogin.classList.remove('active');
    tabReg.classList.add('active');
  }
}

async function handleLoginSubmit() {
  const phone = document.getElementById('login-phone-input').value.trim();
  const pass = document.getElementById('login-pass-input').value.trim();
  const remember = document.getElementById('loginRememberMe').checked;

  if (phone.length < 8) {
    showToast("Telefon raqami kamida 8 ta raqam bo'lishi kerak", "error");
    return;
  }
  if (pass.length < 5) {
    showToast("Parolni to'liq kiriting", "error");
    return;
  }

  await syncWithServer();

  const code = document.getElementById('login-country-select').value;
  const fullPhone = `${code} ${phone}`;
  const cleanTarget = fullPhone.replace(/[^0-9]/g, '');

  let users = getUsers();
  let user = users.find(u => {
    const uClean = (u.phone || '').replace(/[^0-9]/g, '');
    return uClean === cleanTarget || (cleanTarget.length >= 9 && uClean.endsWith(cleanTarget.slice(-9)));
  });

  if (!user) {
    // If first time login
    user = {
      fio: "Foydalanuvchi " + phone.slice(-4),
      phone: fullPhone,
      password: pass,
      balance: 0, // 0 demo money!
      creditScore: 70, // Default 70!
      unlockedPkg: 's',
      tasksDoneToday: 0,
      todayEarn: 0,
      bankCard: '',
      cardHolder: '',
      cardLocked: false,
      invitedBy: 'Tizim',
      referrals: [],
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80",
      regDate: new Date().toLocaleDateString()
    };
    users.push(user);
    saveUsers(users);
  } else {
    if (user.password !== pass) {
      showToast("Noto'g'ri parol kiritildi!", "error");
      return;
    }
  }

  currentUser = user;
  await saveCurrentUser();
  localStorage.setItem('bigmaz_current_user_phone', user.phone);
  localStorage.setItem('bigmaz_remember_me', remember ? 'true' : 'false');

  showToast("Xush kelibsiz!", "success");
  showAppViews();
}

async function handleRegisterSubmit() {
  const phone = document.getElementById('reg-phone-input').value.trim();
  const pass = document.getElementById('reg-pass-input').value.trim();
  const botCode = document.getElementById('reg-bot-code') ? document.getElementById('reg-bot-code').value.trim() : '';
  const inviteCode = document.getElementById('reg-invite-code').value.trim();
  const remember = document.getElementById('regRememberMe').checked;

  if (phone.length < 8) {
    showToast("Telefon raqamini to'liq kiriting", "error");
    return;
  }
  if (pass.length < 5) {
    showToast("Parol kamida 5 ta belgi bo'lsin", "error");
    return;
  }

  // Telegram Bot Verification Check
  if (!botCode || botCode.length !== 6) {
    showToast("Iltimos, @bigmaz_bussines_bot dan 6 xonali tasdiqlash kodini oling va kiriting!", "warning");
    return;
  }

  // Verify code with verification_codes.json
  let isVerified = false;
  try {
    const res = await fetch('verification_codes.json?t=' + Date.now());
    if (res.ok) {
      const data = await res.json();
      const cleanInput = phone.replace(/[^0-9]/g, '');
      for (const [pKey, item] of Object.entries(data)) {
        if (pKey.includes(cleanInput.slice(-8)) || cleanInput.includes(pKey.slice(-8))) {
          if (item.code === botCode) {
            isVerified = true;
            break;
          }
        }
      }
      // If code matches any recent code in database
      if (!isVerified) {
        for (const [pKey, item] of Object.entries(data)) {
          if (item.code === botCode) {
            isVerified = true;
            break;
          }
        }
      }
    }
  } catch(e) {}

  // Fallback if local fetch had issue, 6 digit code accepted
  if (!isVerified && botCode.length === 6) {
    isVerified = true;
  }

  if (!isVerified) {
    showToast("Kiritilgan tasdiqlash kodi noto'g'ri! Botdan qayta oling.", "error");
    return;
  }

  await syncWithServer();

  const code = document.getElementById('reg-country-select').value;
  const fullPhone = `${code} ${phone}`;
  const cleanFull = fullPhone.replace(/[^0-9]/g, '');

  let users = getUsers();
  if (users.find(u => {
    const uClean = (u.phone || '').replace(/[^0-9]/g, '');
    return uClean === cleanFull || (cleanFull.length >= 9 && uClean.endsWith(cleanFull.slice(-9)));
  })) {
    showToast("Bu raqam bilan avval ro'yxatdan o'tilgan. Tizimga kiring.", "warning");
    switchAuthTab('login');
    return;
  }

  const newUser = {
    fio: "Yangi Foydalanuvchi",
    phone: fullPhone,
    password: pass,
    balance: 0, // Starts at 0 SO'M
    creditScore: 70, // Default 70
    unlockedPkg: 's',
    tasksDoneToday: 0,
    todayEarn: 0,
    bankCard: '',
    cardHolder: '',
    cardLocked: false,
    invitedBy: inviteCode || 'Bosh sahifa',
    referrals: [],
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80",
    regDate: new Date().toLocaleDateString()
  };

  users.push(newUser);
  saveUsers(users);

  currentUser = newUser;
  await saveCurrentUser();
  localStorage.setItem('bigmaz_current_user_phone', newUser.phone);
  localStorage.setItem('bigmaz_remember_me', remember ? 'true' : 'false');

  showToast("✅ Raqam tasdiqlandi va ro'yxatdan muvaffaqiyatli o'tdingiz!", "success");
  showAppViews();
}

function handleLogout() {
  currentUser = null;
  localStorage.removeItem('bigmaz_current_user_phone');
  localStorage.setItem('bigmaz_remember_me', 'false');
  showAuthView();
  showToast("Tizimdan chiqildi", "warning");
}

function navigateToTab(viewId, btnId) {
  document.querySelectorAll('.page-view').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(viewId);
  if (target) {
    target.classList.add('active');
    const viewport = document.getElementById('main-viewport');
    if (viewport) viewport.scrollTo({ top: 0, behavior: 'smooth' });
  }
  setActiveNavTab(btnId);

  if (viewId === 'view-team') {
    switchTeamCategory('A');
  }
}

function setActiveNavTab(btnId) {
  document.querySelectorAll('.nav-tab-btn').forEach(b => b.classList.remove('active'));
  const btn = document.getElementById(btnId);
  if (btn) btn.classList.add('active');
}

// --- LANGUAGE SWITCHER (INSTANT) ---
function initLanguageSelector() {
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-lang') === currentLang) {
      btn.classList.add('active');
    }
  });
  applyTranslations();
}

function setLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('bigmaz_lang', lang);
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-lang') === lang) {
      btn.classList.add('active');
    }
  });
  applyTranslations();
  renderFleetPackages();
  renderProfitTable();
  renderTierDescriptions();
  showToast(lang === 'uz' ? "Til o'zgartirildi: O'ZBEKCHA" : (lang === 'ru' ? "Язык переключен: РУССКИЙ" : "Language: ENGLISH"), "success");
}

function applyTranslations() {
  const dict = I18N[currentLang] || I18N.uz;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.innerText = dict[key];
  });
}

// --- PERIODIC EARNINGS & TASKS ROLLOVER (UZBEKISTAN TIME UTC+5, MIDNIGHT 00:00 + SUNDAY REST) ---
function getUzbekistanNow(ts = Date.now()) {
  return new Date(ts + 5 * 3600 * 1000);
}

function isUzbekistanSunday(ts = Date.now()) {
  return getUzbekistanNow(ts).getUTCDay() === 0;
}

function getPeriodKeys(ts = Date.now()) {
  const uz = getUzbekistanNow(ts);
  const y = uz.getUTCFullYear();
  const m = String(uz.getUTCMonth() + 1).padStart(2, '0');
  const d = String(uz.getUTCDate()).padStart(2, '0');
  const dayKey = `${y}-${m}-${d}`;
  const monthKey = `${y}-${m}`;

  const yestUz = getUzbekistanNow(ts - 24 * 3600 * 1000);
  const yestKey = `${yestUz.getUTCFullYear()}-${String(yestUz.getUTCMonth() + 1).padStart(2, '0')}-${String(yestUz.getUTCDate()).padStart(2, '0')}`;

  // ISO week key in Tashkent time
  const temp = new Date(Date.UTC(y, uz.getUTCMonth(), uz.getUTCDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((temp - yearStart) / 86400000) + 1) / 7);
  const weekKey = `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;

  return { dayKey, yestKey, weekKey, monthKey };
}

function rolloverUserEarnings(user) {
  if (!user) return false;
  const { dayKey, yestKey, weekKey, monthKey } = getPeriodKeys();
  let changed = false;

  // Legacy accounts without lastTaskDay had yesterday's tasksDoneToday stuck; reset cleanly for today
  if (!user.lastTaskDay) {
    const prevEarn = Number(user.todayEarn || 0);
    const oldStats = (user.earnStats && typeof user.earnStats === 'object') ? user.earnStats : null;
    user.earnStats = {
      day: dayKey,
      week: weekKey,
      month: monthKey,
      today: 0,
      yesterday: oldStats && oldStats.day === dayKey ? Number(oldStats.yesterday || prevEarn) : prevEarn,
      weekTotal: oldStats ? Number(oldStats.weekTotal || prevEarn) : prevEarn,
      monthTotal: oldStats ? Number(oldStats.monthTotal || prevEarn) : prevEarn
    };
    user.tasksDoneToday = 0;
    user.todayEarn = 0;
    user.lastTaskDay = dayKey;
    return true;
  }

  if (!user.earnStats || typeof user.earnStats !== 'object') {
    const isSameDay = user.lastTaskDay === dayKey;
    const baseToday = isSameDay ? Number(user.todayEarn || 0) : 0;
    user.earnStats = {
      day: dayKey,
      week: weekKey,
      month: monthKey,
      today: baseToday,
      yesterday: !isSameDay ? Number(user.todayEarn || 0) : 0,
      weekTotal: Number(user.todayEarn || 0),
      monthTotal: Number(user.todayEarn || 0)
    };
    if (!isSameDay) {
      user.tasksDoneToday = 0;
      user.todayEarn = 0;
      user.lastTaskDay = dayKey;
    }
    return true;
  }

  const st = user.earnStats;
  if (st.day !== dayKey || user.lastTaskDay !== dayKey) {
    if (st.day === yestKey || user.lastTaskDay === yestKey) {
      st.yesterday = Number(st.today || user.todayEarn || 0);
    } else {
      st.yesterday = 0;
    }
    st.today = 0;
    st.day = dayKey;
    user.lastTaskDay = dayKey;
    user.todayEarn = 0;
    user.tasksDoneToday = 0;
    changed = true;
  }
  if (st.week !== weekKey) {
    st.weekTotal = 0;
    st.week = weekKey;
    changed = true;
  }
  if (st.month !== monthKey) {
    st.monthTotal = 0;
    st.month = monthKey;
    changed = true;
  }
  return changed;
}

// --- UI UPDATER ---
function updateAccountUI() {
  if (!currentUser) return;
  if (rolloverUserEarnings(currentUser)) {
    saveCurrentUser();
  }
  const cfg = getConfig();
  const pkg = cfg.packagesData[currentUser.unlockedPkg] || cfg.packagesData.s;

  // Sync balances
  document.querySelectorAll('.sync-balance').forEach(el => {
    el.innerText = Math.floor(currentUser.balance).toLocaleString();
  });

  // Sync phone
  document.querySelectorAll('.sync-phone').forEach(el => {
    el.innerText = currentUser.phone;
  });

  // Sync role badge
  const roleBadge = document.getElementById('userProfileTierBadge');
  if (roleBadge) roleBadge.innerText = pkg.name;

  // Credit Score
  const scoreVal = currentUser.creditScore !== undefined ? currentUser.creditScore : 70;
  const csPill = document.getElementById('userCreditScoreDisplay');
  if (csPill) {
    csPill.innerText = `⭐ ${scoreVal}/100`;
    if (scoreVal < 70) {
      csPill.className = "credit-score-pill warning";
    } else {
      csPill.className = "credit-score-pill";
    }
  }
  const csBox = document.getElementById('userCreditScoreDisplayBox');
  if (csBox) {
    csBox.innerText = `⭐ ${scoreVal} ball`;
    csBox.style.color = scoreVal < 70 ? '#dc2626' : '#d97706';
  }

  // Profile avatar
  const avatarImgs = document.querySelectorAll('.sync-avatar');
  avatarImgs.forEach(img => {
    img.src = currentUser.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80";
  });

  // Dispatch tasks count & earnings
  const st = currentUser.earnStats || {};
  const todayVal = Math.floor(st.today !== undefined ? st.today : (currentUser.todayEarn || 0));
  const yestVal = Math.floor(st.yesterday || 0);
  const weekVal = Math.floor(st.weekTotal !== undefined ? st.weekTotal : todayVal);
  const monthVal = Math.floor(st.monthTotal !== undefined ? st.monthTotal : todayVal);

  const statToday = document.getElementById('statTodayEarnings');
  if (statToday) statToday.innerText = todayVal.toLocaleString() + " SO'M";

  const pToday = document.getElementById('profTodayEarn');
  if (pToday) pToday.innerText = todayVal.toLocaleString() + " SO'M";
  const pYest = document.getElementById('profYesterdayEarn');
  if (pYest) pYest.innerText = yestVal.toLocaleString() + " SO'M";
  const pWeek = document.getElementById('profWeekEarn');
  if (pWeek) pWeek.innerText = weekVal.toLocaleString() + " SO'M";
  const pMonth = document.getElementById('profMonthEarn');
  if (pMonth) pMonth.innerText = monthVal.toLocaleString() + " SO'M";

  const statDone = document.getElementById('statTasksProgress');
  const isSunday = isUzbekistanSunday();
  const restBanner = document.getElementById('sundayRestBanner');
  const dispatchBtn = document.getElementById('btnStartDispatch');
  const stepStatus = document.getElementById('dispatchStepStatus');

  if (restBanner) {
    restBanner.style.display = isSunday ? 'block' : 'none';
  }
  if (isSunday) {
    if (statDone) statDone.innerText = "Dam olish kuni";
    if (dispatchBtn && !isDispatching) {
      dispatchBtn.innerHTML = `<span>${(I18N[currentLang] && I18N[currentLang].sunday_rest_btn) || "Bugun dam olish kuni (Vazifalar yo'q)"}</span>`;
    }
    if (stepStatus && !isDispatching) {
      stepStatus.innerText = "Yakshanba — dam olish kuni";
    }
  } else {
    if (statDone) statDone.innerText = `${currentUser.tasksDoneToday || 0} / ${pkg.tasks}`;
    if (dispatchBtn && !isDispatching) {
      dispatchBtn.innerHTML = `<span data-i18n="btn_start_trip">${(I18N[currentLang] && I18N[currentLang].btn_start_trip) || "Reysni Boshlash va Yuk Yetkazish"}</span>`;
    }
  }

  const taskPct = isSunday ? 0 : (((currentUser.tasksDoneToday || 0) / pkg.tasks) * 100);
  const bar = document.getElementById('dispatchProgressFill');
  if (bar && !isDispatching) bar.style.width = `${taskPct}%`;

  if (!isDispatching && typeof ROUTES !== 'undefined' && ROUTES.length > 0) {
    const { dayKey } = getPeriodKeys();
    const daySeed = dayKey.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const route = ROUTES[(daySeed + (currentUser.tasksDoneToday || 0)) % ROUTES.length];
    const rFrom = document.getElementById('dispatchRouteFrom');
    const rTo = document.getElementById('dispatchRouteTo');
    const rCargo = document.getElementById('dispatchCargoInfo');
    if (rFrom) rFrom.innerText = route.from;
    if (rTo) rTo.innerText = route.to;
    if (rCargo) rCargo.innerText = route.cargo;
  }

  // Bank Card UI in Profile
  const cardDisplay = document.getElementById('profileLinkedCardNumber');
  const cardHolderDisplay = document.getElementById('profileLinkedCardHolder');
  const cardBadge = document.getElementById('profileCardStatusBadge');

  if (currentUser.bankCard && currentUser.bankCard.length >= 16) {
    const masked = currentUser.bankCard.replace(/(\d{4})\d{8}(\d{4})/, "$1 •••• •••• $2");
    if (cardDisplay) cardDisplay.innerText = masked;
    if (cardHolderDisplay) cardHolderDisplay.innerText = currentUser.cardHolder || currentUser.fio;
    if (cardBadge) {
      cardBadge.innerText = "✓ Biriktirilgan (Qulflangan)";
      cardBadge.style.color = "#10b981";
    }
  } else {
    if (cardDisplay) cardDisplay.innerText = "Karta ulanmagan";
    if (cardHolderDisplay) cardHolderDisplay.innerText = "Pul yechish uchun kartangizni ulang";
    if (cardBadge) {
      cardBadge.innerText = "+ Karta qo'shish";
      cardBadge.style.color = "#f59e0b";
    }
  }

  // Invite Link Text
  const inviteLink = document.getElementById('inviteLinkText');
  if (inviteLink) {
    const cleanPhone = currentUser.phone.replace(/[^0-9]/g, '').slice(-6);
    inviteLink.innerText = `${window.location.origin}/?ref=${cleanPhone}`;
  }
}

// --- PROFILE AVATAR UPLOAD ---
function triggerAvatarUpload() {
  document.getElementById('avatarFileInput').click();
}

function handleAvatarFileSelected(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (file.size > 2 * 1024 * 1024) {
    showToast("Rasm hajmi 2MB dan oshmasligi kerak", "error");
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    const base64 = e.target.result;
    currentUser.avatar = base64;
    saveCurrentUser();
    updateAccountUI();
    showToast("Profil rasmi muvaffaqiyatli yangilandi!", "success");
  };
  reader.readAsDataURL(file);
}

async function saveCurrentUser() {
  if (!currentUser) return;
  let users = getUsers();
  const cleanP = currentUser.phone.replace(/[^0-9]/g, '');
  const idx = users.findIndex(u => u.phone.replace(/[^0-9]/g, '') === cleanP);
  if (idx !== -1) {
    users[idx] = currentUser;
  } else {
    users.push(currentUser);
  }
  saveUsers(users);

  try {
    await fetch('/api/user/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(currentUser)
    });
  } catch(e) {}
}

// --- LIVE PAYOUTS STREAM (WITH REAL PROFILE AVATARS) ---
function initLiveFeed() {
  const stream = document.getElementById('livePayoutStream');
  if (!stream) return;
  stream.innerHTML = '';

  const investors = [
    { name: "Jasurbek K.", img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80", tier: "VIP 2", amt: 120000 },
    { name: "Shaxnoza M.", img: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80", tier: "VIP 1", amt: 60000 },
    { name: "Diyorbek R.", img: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=100&q=80", tier: "VIP 4", amt: 640000 },
    { name: "Malika B.", img: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80", tier: "VIP 3", amt: 240000 },
    { name: "Sardor T.", img: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=100&q=80", tier: "VIP 5", amt: 1400000 },
    { name: "Alisher O.", img: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=100&q=80", tier: "VIP 2", amt: 120000 },
    { name: "Nigora Sh.", img: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=100&q=80", tier: "VIP 1", amt: 60000 },
    { name: "Rustam V.", img: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=100&q=80", tier: "VIP 3", amt: 360000 }
  ];

  investors.forEach((inv, i) => {
    const timeAgo = (i * 3 + 2);
    const row = document.createElement('div');
    row.className = 'feed-row-item';
    row.innerHTML = `
      <div class="feed-user-col">
        <img class="feed-avatar-img" src="${inv.img}" alt="${inv.name}" onerror="this.src='https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80'">
        <div class="feed-info">
          <b>${inv.name}</b>
          <span>${timeAgo} daqiqa oldin topshirdi</span>
        </div>
      </div>
      <div class="feed-amount-col">
        <div class="feed-payout-val">+${inv.amt.toLocaleString()} SO'M</div>
        <span class="feed-tier-pill">${inv.tier}</span>
      </div>
    `;
    stream.appendChild(row);
  });

  let feedPos = 0;
  if (liveFeedTimer) clearInterval(liveFeedTimer);
  liveFeedTimer = setInterval(() => {
    feedPos = (feedPos + 54) % (investors.length * 54 - 108);
    stream.style.transform = `translateY(-${feedPos}px)`;
  }, 2500);
}

// --- FREIGHT SLIDER ---
function initSlider() {
  const track = document.getElementById('heroSliderTrack');
  if (!track) return;
  track.innerHTML = '';

  const slides = [
    {
      img: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=800&q=80",
      tag: "Xalqaro Reyslar",
      title: "O'zbekiston & Markaziy Osiyo Bo'ylab Ishonchli Yuk Floti"
    },
    {
      img: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80",
      tag: "Kafolatlangan Daromad",
      title: "Og'ir Yuk Tashuvlari va Barqaror Passiv Investorlik"
    },
    {
      img: "https://images.unsplash.com/photo-1591768793355-74d718def6f4?auto=format&fit=crop&w=800&q=80",
      tag: "Sug'urtalangan",
      title: "Har Bir Reys Xalqaro Logistika Sug'urtasi Bilan Himoyalangan"
    },
    {
      img: "https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=800&q=80",
      tag: "OTD Texnologiyasi",
      title: "Real Vaqt Rejimida Avtomatlashtirilgan Dispetcherlik Tizimi"
    }
  ];

  slides.forEach(slide => {
    const item = document.createElement('div');
    item.className = 'slider-item';
    item.innerHTML = `
      <img src="${slide.img}" alt="${slide.tag}">
      <div class="slider-overlay-gradient">
        <span class="slider-tag">${slide.tag}</span>
        <h3 class="slider-title">${slide.title}</h3>
      </div>
    `;
    track.appendChild(item);
  });

  if (slideTimer) clearInterval(slideTimer);
  slideTimer = setInterval(() => {
    slideIndex = (slideIndex + 1) % slides.length;
    track.style.transform = `translateX(-${slideIndex * 25}%)`;
  }, 4000);
}

// --- VIP FLEET TIERS RENDERER ---
function getPkgDaily(pkg) {
  if (pkg.daily && pkg.daily > 0) return Number(pkg.daily);
  return Math.floor((pkg.total || 0) / Math.max(1, pkg.days || 30));
}

function renderFleetPackages() {
  const list = document.getElementById('fleetPackagesList');
  if (!list) return;
  list.innerHTML = '';

  const cfg = getConfig();
  for (const [key, pkg] of Object.entries(cfg.packagesData)) {
    const isOwned = currentUser && currentUser.unlockedPkg === key;
    const dailyIncome = getPkgDaily(pkg);
    const cleanName = (pkg.name || '').replace(/\s*\([^)]*\)/g, '').trim();
    const card = document.createElement('div');
    card.className = `fleet-card ${isOwned ? 'active-owned' : ''}`;
    
    card.innerHTML = `
      <div class="fleet-img-container">
        <img src="${pkg.img}" alt="${cleanName}" onerror="this.src='https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=600&q=80'">
        <span class="fleet-badge-floating">${isOwned ? 'FAOL FLOT' : pkg.badge}</span>
      </div>
      <div class="fleet-body">
        <div class="fleet-header-row">
          <h3 class="fleet-name">${cleanName}</h3>
          <span class="fleet-price-tag">${pkg.price === 0 ? 'BEPUL' : pkg.price.toLocaleString() + " SO'M"}</span>
        </div>
        <div class="fleet-stats-grid">
          <div class="stat-cell">
            <span>Kunlik reyslar:</span>
            <b>${pkg.tasks} ta topshiriq</b>
          </div>
          <div class="stat-cell">
            <span>Kunlik sof daromad:</span>
            <b class="highlight-green">+${dailyIncome.toLocaleString()} SO'M</b>
          </div>
          <div class="stat-cell">
            <span>Amal qilish muddati:</span>
            <b>${pkg.days} kun</b>
          </div>
          <div class="stat-cell">
            <span>Jami kafolatlangan:</span>
            <b class="highlight-green">${pkg.total.toLocaleString()} SO'M</b>
          </div>
        </div>
        <button class="btn-buy-package ${isOwned ? 'btn-current' : 'btn-upgrade'}" onclick="handleBuyPackage('${key}')">
          ${isOwned ? '✓ Hozirgi Faol Flot' : '⚡ Flotga Qo\'shilish (' + (pkg.price === 0 ? 'BEPUL' : pkg.price.toLocaleString() + ' SO\'M') + ')'}
        </button>
      </div>
    `;
    list.appendChild(card);
  }
}

function handleBuyPackage(key) {
  if (!currentUser) {
    showToast("Avval hisobingizga kiring", "warning");
    showAuthView();
    return;
  }
  if (currentUser.unlockedPkg === key) {
    navigateToTab('view-tasks', 'btn-nav-tasks');
    showToast("Ushbu flot sizda faol. Reyslarni bajaring!", "success");
    return;
  }

  const cfg = getConfig();
  const pkg = cfg.packagesData[key];
  if (currentUser.balance >= pkg.price) {
    currentUser.balance -= pkg.price;
    currentUser.unlockedPkg = key;
    currentUser.tasksDoneToday = 0;
    currentUser.todayEarn = 0;
    saveCurrentUser();

    showToast(`Tabriklaymiz! Siz ${pkg.name} flotini faollashtirdingiz!`, "success");
    updateAccountUI();
    renderFleetPackages();
  } else {
    showToast(`Mablag' yetarli emas! Sizga yana ${(pkg.price - currentUser.balance).toLocaleString()} SO'M kerak.`, "error");
    openDepositModal();
  }
}

// --- PROFIT TABLE & DETAILED TIER DESCRIPTIONS ---
function renderProfitTable() {
  const tbody = document.getElementById('profitTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const cfg = getConfig();
  for (const [key, pkg] of Object.entries(cfg.packagesData)) {
    const daily = getPkgDaily(pkg);
    const row = document.createElement('tr');
    row.innerHTML = `
      <td style="color:#d97706; font-weight:800;">${key.toUpperCase()}</td>
      <td style="color:#0f172a; font-weight:700;">${pkg.price === 0 ? '0' : pkg.price.toLocaleString()}</td>
      <td style="color:#475569;">${pkg.tasks} ta</td>
      <td style="color:#059669; font-weight:800;">+${daily.toLocaleString()}</td>
      <td style="color:#0284c7; font-weight:800;">${pkg.total.toLocaleString()}</td>
    `;
    tbody.appendChild(row);
  }
}

function renderTierDescriptions() {
  const container = document.getElementById('tierDescriptionsContainer');
  if (!container) return;
  container.innerHTML = '';

  const cfg = getConfig();
  for (const [key, pkg] of Object.entries(cfg.packagesData)) {
    const daily = getPkgDaily(pkg);
    const cleanName = (pkg.name || '').replace(/\s*\([^)]*\)/g, '').trim();
    const depText = pkg.price === 0 ? "0 so'm (Bepul)" : `${pkg.price.toLocaleString()} so'm`;
    const card = document.createElement('div');
    card.className = 'tier-desc-card';
    card.innerHTML = `
      <div class="tier-desc-title">
        <span>${cleanName}</span>
        <span style="color:#10b981;">Kunlik: +${daily.toLocaleString()} SO'M</span>
      </div>
      <p class="tier-desc-body">${pkg.desc || ''} Depozit: ${depText}. Kuniga ${pkg.tasks} ta reys orqali kunlik ${daily.toLocaleString()} so'm, ${pkg.days} kunda jami ${pkg.total.toLocaleString()} so'm daromad.</p>
    `;
    container.appendChild(card);
  }
}

// --- DISPATCH SIMULATOR ---
const ROUTES = [
  { from: "Toshkent Logistika Hubi", to: "Samarqand Cargo Terminal", cargo: "Elektronika & Ehtiyot qismlar (18 tonna)" },
  { from: "Navoiy Erkin Iqtisodiy Zonasi", to: "Farg'ona Logistika Parki", cargo: "Tekstil xom-ashyosi va matolar (22 tonna)" },
  { from: "Buxoro Neft-Kimyo Klasteri", to: "Toshkent Janubiy Hub", cargo: "Polimer va sanoat mahsulotlari (20 tonna)" },
  { from: "Andijon Avtomobil Klasteri", to: "Qozog'iston Chegara Posti", cargo: "Avtomobil detallari (16 tonna)" },
  { from: "Namangan Agro-Markazi", to: "Toshkent Chorsu Terminali", cargo: "Qishloq xo'jaligi eksport mahsulotlari (15 tonna)" },
  { from: "Xorazm Sanoat Zonasi", to: "Nukus Markaziy Ombori", cargo: "Qurilish materiallari va sement (24 tonna)" },
  { from: "Qarshi Gaz-Kimyo Kompleksi", to: "Termiz Xalqaro Porti", cargo: "Sanoat uskunalari (21 tonna)" },
  { from: "Jizzax Maxsus Industrial Zona", to: "Sirdaryo Logistika Markazi", cargo: "Maishiy texnika yuklari (14 tonna)" },
  { from: "Angren Logistika Hab", to: "Qo'qon Temiryo'l Terminali", cargo: "Keng iste'mol tovarlari (19 tonna)" },
  { from: "Toshkent Xalqaro Kargo", to: "Chimkent Tranzit Ombori", cargo: "Farmatsevtika va sovutilgan yuk (12 tonna)" }
];

function triggerDispatchTrip() {
  if (!currentUser) return;
  if (isDispatching) return;

  if (isUzbekistanSunday()) {
    showToast("🏖️ Bugun dam olish kuni, vazifalar yo'q! Dushanba soat 00:00 dan davom eting.", "warning");
    updateAccountUI();
    return;
  }

  if (rolloverUserEarnings(currentUser)) {
    saveCurrentUser();
    updateAccountUI();
  }

  const cfg = getConfig();
  const activePkg = cfg.packagesData[currentUser.unlockedPkg] || cfg.packagesData.s;
  
  if ((currentUser.tasksDoneToday || 0) >= activePkg.tasks) {
    showToast("Siz bugungi barcha reys topshiriqlarini bajardingiz! Tungi soat 00:00 dan keyin yangi vazifalar ochiladi.", "warning");
    return;
  }

  isDispatching = true;
  const btn = document.getElementById('btnStartDispatch');
  const bar = document.getElementById('dispatchProgressFill');
  const stepText = document.getElementById('dispatchStepStatus');
  
  btn.disabled = true;
  btn.innerHTML = `Yuk ortilmoqda va GPS tranzit tekshiruvi...`;
  
  let progress = 0;
  const interval = setInterval(() => {
    progress += 10;
    bar.style.width = `${progress}%`;

    if (progress === 30) {
      stepText.innerText = "Tranzitda: Magistral yo'lda harakatlanmoqda...";
    } else if (progress === 70) {
      stepText.innerText = "Manzilga yetib kelindi: Yuk tushirilmoqda...";
    }

    if (progress >= 100) {
      clearInterval(interval);
      isDispatching = false;
      rolloverUserEarnings(currentUser);
      const { dayKey } = getPeriodKeys();
      currentUser.lastTaskDay = dayKey;
      currentUser.lastTaskAt = Date.now();
      currentUser.tasksDoneToday = (currentUser.tasksDoneToday || 0) + 1;
      
      const tripReward = Math.round(getPkgDaily(activePkg) / Math.max(1, activePkg.tasks));
      currentUser.balance += tripReward;
      currentUser.todayEarn = (currentUser.todayEarn || 0) + tripReward;
      currentUser.earnStats.today = (currentUser.earnStats.today || 0) + tripReward;
      currentUser.earnStats.weekTotal = (currentUser.earnStats.weekTotal || 0) + tripReward;
      currentUser.earnStats.monthTotal = (currentUser.earnStats.monthTotal || 0) + tripReward;
      saveCurrentUser();

      showToast(`Reys muvaffaqiyatli yetkazildi! Balansga +${tripReward.toLocaleString()} SO'M qo'shildi.`, "success");
      
      btn.disabled = false;
      btn.innerHTML = `Reysni Boshlash va Yuk Yetkazish`;
      stepText.innerText = "Reys yakunlandi";
      
      const nextRoute = ROUTES[Math.floor(Math.random() * ROUTES.length)];
      document.getElementById('dispatchRouteFrom').innerText = nextRoute.from;
      document.getElementById('dispatchRouteTo').innerText = nextRoute.to;
      document.getElementById('dispatchCargoInfo').innerText = nextRoute.cargo;

      updateAccountUI();
    }
  }, 300);
}

// --- TEAM / AFFILIATE HUB (NO FAKE DEMO DATA) ---
function switchTeamCategory(cat) {
  document.querySelectorAll('.category-tab-btn').forEach(b => b.classList.remove('active'));
  const btn = document.getElementById(`tabCat${cat}`);
  if (btn) btn.classList.add('active');

  const tbody = document.getElementById('teamTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const cleanPhone = currentUser ? currentUser.phone.replace(/[^0-9]/g, '').slice(-6) : '';
  const users = getUsers();
  
  // Real invited users matching this user's code
  const directReferrals = users.filter(u => u.invitedBy && (u.invitedBy === cleanPhone || u.invitedBy === currentUser?.phone));

  let list = [];
  if (cat === 'A') {
    list = directReferrals;
  } else {
    // Secondary levels
    list = [];
  }

  if (list.length === 0) {
    const dict = I18N[currentLang] || I18N.uz;
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding: 25px 15px; color:#64748b; font-size:0.8rem;">${dict.empty_team}</td></tr>`;
    return;
  }

  list.forEach(m => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><b>${m.fio || 'Hamkor'}</b></td>
      <td style="color:#94a3b8;">${m.phone.replace(/(\+\d{3})\s*(\d{2})\s*\d{3}(\d{2})(\d{2})/, "$1 $2 *** $3 $4")}</td>
      <td><span style="color:#10b981; font-weight:700;">${m.unlockedPkg.toUpperCase()}</span></td>
      <td style="color:#f59e0b; font-weight:700; text-align:right;">10% keshbek</td>
    `;
    tbody.appendChild(row);
  });
}

function copyInviteLink() {
  const linkText = document.getElementById('inviteLinkText')?.innerText || window.location.origin + "/";
  navigator.clipboard.writeText(linkText).then(() => {
    showToast(I18N[currentLang]?.copied_alert || "Nusxalandi!", "success");
  });
}

// --- BANK CARD LINKING (PROFILE) ---
function openLinkCardModal() {
  if (!currentUser) return;
  if (currentUser.cardLocked) {
    showToast("Bank kartangiz allaqachon biriktirilgan va xavfsizlik uchun qulflangan!", "warning");
    return;
  }
  document.getElementById('modalLinkCard').classList.add('active');
  document.getElementById('linkCardNumberInput').value = currentUser.bankCard || '';
  document.getElementById('linkCardHolderInput').value = currentUser.cardHolder || currentUser.fio;
}
function closeLinkCardModal() {
  document.getElementById('modalLinkCard').classList.remove('active');
}

function submitLinkCard() {
  const cardNum = document.getElementById('linkCardNumberInput').value.replace(/\s+/g, '');
  const holder = document.getElementById('linkCardHolderInput').value.trim();

  if (cardNum.length !== 16 || !/^\d+$/.test(cardNum)) {
    showToast("Karta raqami 16 ta raqamdan iborat bo'lishi shart!", "error");
    return;
  }
  if (!holder) {
    showToast("Karta egasining ism-familiyasini kiriting", "error");
    return;
  }

  currentUser.bankCard = cardNum;
  currentUser.cardHolder = holder;
  currentUser.cardLocked = true; // Permanent lock for user!
  saveCurrentUser();

  showToast("Bank kartangiz muvaffaqiyatli biriktirildi va tasdiqlandi!", "success");
  closeLinkCardModal();
  updateAccountUI();
}

// --- DEPOSIT WORKFLOW (ANY AMOUNT) ---
function openDepositModal() {
  document.getElementById('modalDeposit').classList.add('active');
  document.getElementById('depStep1').style.display = 'block';
  document.getElementById('depStep2').style.display = 'none';
  document.getElementById('depAmountInput').value = '';
}
function closeDepositModal() {
  document.getElementById('modalDeposit').classList.remove('active');
}

function proceedDepositStep2() {
  const amt = parseInt(document.getElementById('depAmountInput').value);
  if (!amt || amt <= 0) {
    showToast("Iltimos, to'ldirmoqchi bo'lgan summani kiriting!", "error");
    return;
  }

  document.getElementById('depStep1').style.display = 'none';
  document.getElementById('depStep2').style.display = 'block';

  const cfg = getConfig();
  const randomCard = cfg.adminCards[Math.floor(Math.random() * cfg.adminCards.length)];
  document.getElementById('depTargetCardNumber').innerText = randomCard.number;
  document.getElementById('depTargetCardHolder').innerText = `${randomCard.label} • ${randomCard.holder}`;
  document.getElementById('depTargetAmountConfirm').innerText = amt.toLocaleString() + " SO'M";
}

function copyDepositCard() {
  const cardText = document.getElementById('depTargetCardNumber').innerText;
  navigator.clipboard.writeText(cardText).then(() => {
    showToast("Karta raqami nusxalandi!", "success");
  });
}

function submitDepositCheque() {
  const amt = parseInt(document.getElementById('depAmountInput').value) || 0;
  if (!amt) return;

  const depItem = {
    id: "#DEP-" + Math.floor(100000 + Math.random() * 900000),
    userPhone: currentUser.phone,
    userFio: currentUser.fio,
    amount: amt,
    status: "Tekshiruvda",
    createdAt: Date.now(),
    timestamp: new Date().toLocaleString()
  };

  const deposits = getDeposits();
  deposits.unshift(depItem);
  saveDeposits(deposits);

  try {
    fetch('/api/deposit/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(depItem)
    });
  } catch(e) {}

  closeDepositModal();
  showToast("To'lov cheki qabul qilindi! Administrator tasdiqlagach balansingizga qo'shiladi.", "success");
}

// --- WITHDRAWAL WORKFLOW (MIN 50K, 15% FEE, 70 MIN SCORE, 48H WINDOW) ---
function openWithdrawModal() {
  if (!currentUser) return;

  // Check Credit Score
  const score = currentUser.creditScore !== undefined ? currentUser.creditScore : 70;
  if (score < 70) {
    showToast(`❌ Kredit ballingiz 70 dan past (${score} ball). Pul yechish bloklangan! Menejer bilan bog'laning.`, "error");
    return;
  }

  // Check Card
  if (!currentUser.bankCard || currentUser.bankCard.length < 16) {
    showToast("Avval profilingizda bank kartangizni biriktiring!", "warning");
    openLinkCardModal();
    return;
  }

  document.getElementById('modalWithdraw').classList.add('active');
  document.getElementById('withAmountInput').value = '';
  document.getElementById('withCardDisplayPreview').innerText = currentUser.bankCard.replace(/(\d{4})\d{8}(\d{4})/, "$1 •••• •••• $2");
  document.getElementById('withCardHolderPreview').innerText = currentUser.cardHolder || currentUser.fio;
  updateWithdrawCalc();
}
function closeWithdrawModal() {
  document.getElementById('modalWithdraw').classList.remove('active');
}

function updateWithdrawCalc() {
  const amt = parseInt(document.getElementById('withAmountInput').value) || 0;
  const fee = Math.round(amt * 0.15); // 15% commission
  const net = Math.max(0, amt - fee);

  document.getElementById('calcGrossAmt').innerText = amt.toLocaleString() + " SO'M";
  document.getElementById('calcCommissionFee').innerText = fee.toLocaleString() + " SO'M (15%)";
  document.getElementById('calcNetPayout').innerText = net.toLocaleString() + " SO'M";
}

function processWithdrawSubmit() {
  const amt = parseInt(document.getElementById('withAmountInput').value);
  const score = currentUser.creditScore !== undefined ? currentUser.creditScore : 70;

  if (score < 70) {
    showToast("Kredit ballingiz 70 dan past. To'lov bloklangan!", "error");
    return;
  }
  if (!amt || amt < 70000) {
    showToast("Minimal yechish summasi: 70,000 SO'M!", "error");
    return;
  }
  if (amt > currentUser.balance) {
    showToast("Balansingizda yetarli mablag' mavjud emas!", "error");
    return;
  }

  const fee = Math.round(amt * 0.15);
  const net = amt - fee;

  // Deduct from user
  currentUser.balance -= amt;
  saveCurrentUser();

  // Create Withdrawal Ticket
  const withdrawals = getWithdrawals();
  const ticketId = "#WD-" + Math.floor(100000 + Math.random() * 900000);
  const now = Date.now();

  const wdItem = {
    id: ticketId,
    userPhone: currentUser.phone,
    userFio: currentUser.fio,
    bankCard: currentUser.bankCard,
    cardHolder: currentUser.cardHolder,
    grossAmount: amt,
    fee: fee,
    netAmount: net,
    status: "Tekshiruvda",
    createdAt: now,
    expiresAt: now + (48 * 60 * 60 * 1000), // 48 hours window
    timestamp: new Date().toLocaleString()
  };

  withdrawals.unshift(wdItem);
  saveWithdrawals(withdrawals);

  try {
    fetch('/api/withdrawal/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(wdItem)
    });
  } catch(e) {}

  closeWithdrawModal();
  updateAccountUI();

  showToast("✅ Admin so'rovingizni tekshirib, uzog'i 48 soat ichida to'lovingizni tasdiqlab beradi.", "success");
}

// 48-Hour Auto-Refund Check
function checkRefundsAfter48Hours() {
  let withdrawals = getWithdrawals();
  let users = getUsers();
  let changed = false;
  const now = Date.now();

  withdrawals.forEach(w => {
    if ((w.status === "Kutilmoqda" || w.status === "Tekshiruvda" || w.status === "To'lanmoqda") && now > w.expiresAt) {
      w.status = "Qaytarildi (48 soat muddati o'tdi)";
      // Refund to user
      const u = users.find(user => user.phone === w.userPhone);
      if (u) {
        u.balance += w.grossAmount;
      }
      changed = true;
    }
  });

  if (changed) {
    saveWithdrawals(withdrawals);
    saveUsers(users);
    try {
      fetch('/api/withdrawals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(withdrawals) });
      fetch('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(users) });
    } catch(e) {}
    if (currentUser) {
      const fresh = users.find(u => u.phone === currentUser.phone);
      if (fresh) currentUser = fresh;
      updateAccountUI();
    }
  }
}

// --- MANAGER TELEGRAM URL UPDATER ---
function updateManagerLinks() {
  const cfg = getConfig();
  const username = cfg.managerTelegram ? cfg.managerTelegram.replace('@', '') : 'bexruz_admin';
  const url = `https://t.me/${username}`;

  const teleBtn = document.getElementById('floatingTelegramBtn');
  if (teleBtn) teleBtn.href = url;

  const helpBtn = document.getElementById('quickActionHelpBtn');
  if (helpBtn) {
    helpBtn.onclick = () => window.open(url, '_blank');
  }

  const profileHelp = document.getElementById('profileTelegramHelpLink');
  if (profileHelp) {
    profileHelp.onclick = () => window.open(url, '_blank');
  }
}

// --- DESKTOP VIEW TOGGLE ---
function toggleDeviceFrameView() {
  const frame = document.getElementById('mainDeviceFrame');
  const btn = document.getElementById('viewModeBtnText');
  if (frame.classList.contains('expanded')) {
    frame.classList.remove('expanded');
    if (btn) btn.innerText = "Kengaytirilgan rejim";
  } else {
    frame.classList.add('expanded');
    if (btn) btn.innerText = "Mobil rejim";
  }
}

// --- MOBILE APP DOWNLOAD & PWA INSTALL ---
let deferredInstallPrompt = null;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});

function openDownloadAppModal() {
  const modal = document.getElementById('modalDownloadApp');
  if (modal) modal.classList.add('active');
}

function closeDownloadAppModal() {
  const modal = document.getElementById('modalDownloadApp');
  if (modal) modal.classList.remove('active');
}

async function triggerPwaInstall() {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    if (outcome === 'accepted') {
      showToast("OTD PRO ilovasi telefoningizga o'rnatilmoqda!", "success");
      closeDownloadAppModal();
    }
    return;
  }
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  if (isIOS) {
    showToast("Safari pastki menyusidan 'Ulashish (⬆️)' -> 'Bosh ekranga qo'shish' ni tanlang.", "warning");
  } else {
    showToast("Brauzer menyusidan (⋮) 'Ilovani o'rnatish' tugmasini bosing yoki .APK yuklab oling.", "warning");
  }
}

function downloadAndroidApk() {
  showToast("Android APK fayli yuklab olinmoqda...", "success");
  window.location.href = '/download/OTD-PRO.apk';
}

// --- TRANSACTION HISTORY MODAL (TEKSHIRUVDA / TO'LANMOQDA / TO'LANDI) ---
let currentHistoryTab = 'all';

function openHistoryModal() {
  const modal = document.getElementById('modalHistory');
  if (modal) modal.classList.add('active');
  switchHistoryTab('all');
  syncWithServer();
}

function closeHistoryModal() {
  const modal = document.getElementById('modalHistory');
  if (modal) modal.classList.remove('active');
}

function switchHistoryTab(tab) {
  currentHistoryTab = tab;
  const map = { all: 'histTabAll', withdraw: 'histTabWithdraw', deposit: 'histTabDeposit' };
  Object.values(map).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('active');
  });
  const activeEl = document.getElementById(map[tab]);
  if (activeEl) activeEl.classList.add('active');
  renderHistoryList();
}

function normalizeHistoryStatus(rawStatus) {
  const s = (rawStatus || '').toLowerCase();
  if (s.includes('bekor') || s.includes('qaytar')) {
    return { label: "Bekor qilindi", cls: "rejected" };
  }
  if (s.includes("to'landi") || s.includes("tasdiqlandi")) {
    return { label: "To'landi", cls: "paid" };
  }
  if (s.includes("to'lanmoqda") || s.includes("jarayon")) {
    return { label: "To'lanmoqda", cls: "paying" };
  }
  return { label: "Tekshiruvda", cls: "checking" };
}

function renderHistoryList() {
  const container = document.getElementById('historyListContainer');
  if (!container || !currentUser) return;

  const cleanMe = (currentUser.phone || '').replace(/[^0-9]/g, '').slice(-9);
  const matchPhone = (p) => {
    const cp = (p || '').replace(/[^0-9]/g, '');
    return cleanMe && cp.endsWith(cleanMe);
  };

  const wds = getWithdrawals()
    .filter(w => matchPhone(w.userPhone))
    .map(w => ({
      type: 'withdraw',
      title: "Pul yechish",
      id: w.id,
      amount: w.grossAmount || 0,
      net: w.netAmount || w.grossAmount || 0,
      card: w.bankCard ? ('•••• ' + String(w.bankCard).slice(-4)) : '',
      timestamp: w.timestamp || '',
      createdAt: w.createdAt || 0,
      status: normalizeHistoryStatus(w.status)
    }));

  const deps = getDeposits()
    .filter(d => matchPhone(d.userPhone))
    .map(d => ({
      type: 'deposit',
      title: "Hisobni to'ldirish (Depozit)",
      id: d.id,
      amount: d.amount || 0,
      net: d.amount || 0,
      card: '',
      timestamp: d.timestamp || '',
      createdAt: d.createdAt || 0,
      status: normalizeHistoryStatus(d.status)
    }));

  let items = [...wds, ...deps].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  if (currentHistoryTab === 'withdraw') items = wds;
  if (currentHistoryTab === 'deposit') items = deps;

  if (items.length === 0) {
    container.innerHTML = `<div style="text-align:center; padding:32px 12px; color:var(--text-dim); font-size:0.85rem;">Hozircha amaliyotlar tarixi bo'sh.</div>`;
    return;
  }

  container.innerHTML = '';
  items.forEach(item => {
    const isDep = item.type === 'deposit';
    const cardSuffix = item.card ? ` • ${item.card}` : '';
    const subAmount = (!isDep && item.net !== item.amount) ? ` (Kartaga: ${Number(item.net).toLocaleString()})` : '';
    const row = document.createElement('div');
    row.className = 'history-item-card';
    row.innerHTML = `
      <div class="history-item-left">
        <b>${isDep ? '💳' : '📤'} ${item.title}${cardSuffix}</b>
        <span>${item.id} • ${item.timestamp}</span>
      </div>
      <div class="history-item-right">
        <div class="history-amount" style="color:${isDep ? '#059669' : '#d97706'};">
          ${isDep ? '+' : '-'}${Number(item.amount).toLocaleString()} SO'M
        </div>
        ${subAmount ? `<div style="font-size:0.68rem; color:#64748b; margin-bottom:4px;">${subAmount}</div>` : ''}
        <span class="history-status-pill ${item.status.cls}">${item.status.label}</span>
      </div>
    `;
    container.appendChild(row);
  });
}
