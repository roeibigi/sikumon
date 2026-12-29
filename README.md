# איילת ביגי – פיזיותרפיה התפתחותית

אתר ומערכת תורים לקליניקה לפיזיותרפיה התפתחותית לילדים במודיעין. הורה משאיר פרטים, המטפלת חוזרת אליו ומאשרת את הפנייה, ואז ההורה נרשם לאתר וקובע טיפולים בשעות הפנויות.

פרויקט גמר Fullstack · מגיש: רועי ביגי

## טכנולוגיות

| צד | טכנולוגיה |
|---|---|
| שרת | Node.js, Express 5, MongoDB + Mongoose |
| לקוח | React, Vite, React Router |
| אימות | JWT בקוקי httpOnly |

## זרימת המשתמש

1. ההורה משאיר פרטים בטופס באתר (בלי הרשמה).
2. המטפלת חוזרת אליו בטלפון, ואם מתאים מסמנת את הפנייה כ"אושרה".
3. ההורה נרשם עם האימייל שמסר בפנייה. בלי פנייה מאושרת ההרשמה נחסמת (403).
4. ההורה קובע טיפול בשעה פנויה, ויכול להזיז או לבטל אותו עד 24 שעות לפני.

## מבנה הפרויקט

```
├── package.json          # סקריפטים להרצת שרת ולקוח יחד
├── server/
│   ├── .env.example      # תבנית למשתני סביבה
│   └── src/
│       ├── index.js      # נקודת כניסה: חיבור ל-DB והפעלת השרת
│       ├── app.js        # הגדרת Express: middleware ונתיבים
│       ├── config/       # חיבור למסד הנתונים
│       ├── models/       # User, Inquiry, Appointment
│       ├── routes/       # הגדרת נתיבי ה-API
│       ├── controllers/  # הלוגיקה של כל נתיב
│       ├── middleware/   # requireAuth, requireAdmin, טיפול בשגיאות
│       ├── utils/        # שעות עבודה (schedule.js), JWT, פונקציות עזר
│       └── scripts/      # יצירת מנהל ובדיקת API
└── client/
    ├── vite.config.js    # כולל proxy מ-/api לשרת
    └── src/
        ├── api/          # פונקציות לקריאה לשרת
        ├── components/   # קומפוננטות לשימוש חוזר (Navbar, FormField, Loader...)
        ├── context/      # AuthContext
        └── pages/        # המסכים
```

## מסכים

| כתובת | מי רואה | מה יש בו |
|---|---|---|
| `/` | כולם | דף הבית: הקליניקה, הטיפולים ועל איילת |
| `/contact` | אורח | טופס "השאירו פרטים" |
| `/login`, `/register` | אורח | התחברות והרשמה (הרשמה רק עם פנייה מאושרת) |
| `/appointments` | הורה | התורים שלי: קרובים והיסטוריה |
| `/appointments/new` | הורה | קביעת תור: בוחרים תאריך ושעה פנויה |
| `/appointments/:id` | ההורה של התור או המטפלת | פרטי תור, הזזה לשעה אחרת וביטול |
| `/admin/appointments` | מטפלת | יומן התורים לפי יום, עם פרטי ההורה |
| `/admin/inquiries` | מטפלת | הפניות, סינון לפי סטטוס, אישור וסגירה |

קומפוננטות לשימוש חוזר: `Navbar`, `ProtectedRoute`, `FormField`, `AppointmentCard`, `SlotPicker` (בחירת שעה פנויה, משמש גם בקביעה וגם בהזזה), `Loader`, `ErrorMessage`, `EmptyState`.

## מסד הנתונים

| קולקציה | שדות עיקריים | קשרים |
|---|---|---|
| `users` | fullName, email (ייחודי), phone, passwordHash, role: parent / admin | — |
| `inquiries` | parentName, phone, email, childName, childAge, message, status: new / approved / closed | `user` → users (אחרי שההורה נרשם) |
| `appointments` | startAt, status: booked / cancelled | `parent` → users |

## התקנה והרצה

דרישות: Node.js 20 ומעלה ו-MongoDB (מקומי או Atlas).

```bash
npm run install:all
```

```bash
cp server/.env.example server/.env
```

עורכים את `server/.env` וממלאים `MONGO_URI` ו-`JWT_SECRET`, ואז:

```bash
npm run dev
```

- לקוח: http://localhost:5173
- שרת: http://localhost:5000 (בדיקה: `GET /api/health`)

## משתני סביבה (server/.env)

| משתנה | תיאור |
|---|---|
| `PORT` | פורט השרת (ברירת מחדל 5000) |
| `MONGO_URI` | כתובת החיבור ל-MongoDB |
| `JWT_SECRET` | מפתח סודי לחתימת הטוקן |
| `JWT_EXPIRES_IN` | תוקף הטוקן, למשל `7d` |
| `NODE_ENV` | `development` או `production` |

## יצירת חשבון המטפלת

הרשמה דרך האתר תמיד יוצרת הורה, ולכן חשבון המטפלת (admin) נוצר בסקריפט:

```bash
npm run make-admin --prefix server -- ayelet@example.com secret123 "איילת ביגי"
```

## שעות העבודה

מוגדרות בקובץ `server/src/utils/schedule.js`: ראשון עד חמישי, 08:00–14:00, טיפול של 45 דקות. השעות מחושבות לפי שעון ישראל.

## API

קודי שגיאה: `400` ולידציה (עם `errors` לכל שדה), `401` לא מחובר, `403` אין הרשאה, `404` לא נמצא, `409` כפילות או שעה תפוסה.

### אימות (`/api/auth`)

| שיטה | נתיב | הרשאה | תיאור |
|---|---|---|---|
| POST | `/register` | כולם | הרשמה (`fullName`, `email`, `password`). רק עם אימייל של פנייה מאושרת, אחרת 403 |
| POST | `/login` | כולם | התחברות (`email`, `password`) |
| POST | `/logout` | כולם | מחיקת הקוקי |
| GET | `/me` | מחובר | המשתמש המחובר כרגע |

### פניות (`/api/inquiries`)

| שיטה | נתיב | הרשאה | תיאור |
|---|---|---|---|
| POST | `/` | כולם | השארת פרטים (`parentName`, `phone`, `email`, `childName`, `childAge`, `message`) |
| GET | `/` | מטפלת | כל הפניות, אפשר לסנן `?status=new` |
| PUT | `/:id` | מטפלת | שינוי סטטוס (`status`: new / approved / closed) |

### תורים (`/api/appointments`)

| שיטה | נתיב | הרשאה | תיאור |
|---|---|---|---|
| GET | `/slots?date=YYYY-MM-DD` | מחובר | השעות הפנויות ביום: שעות העבודה פחות תורים קיימים ושעות שעברו |
| GET | `/` | מחובר | הורה: התורים שלו. מטפלת: כל התורים, אפשר לסנן `?date=` |
| GET | `/:id` | ההורה של התור או מטפלת | תור בודד |
| POST | `/` | מחובר | קביעת תור (`startAt`). שעה תפוסה → 409, שעה לא בשעות העבודה → 400 |
| PUT | `/:id` | ההורה של התור או מטפלת | הזזת תור לשעה אחרת (`startAt`) |
| PATCH | `/:id/cancel` | ההורה של התור או מטפלת | ביטול תור |

הורה יכול להזיז או לבטל תור רק עד 24 שעות לפני (אחרת 400). המטפלת יכולה לבטל תמיד.

## בדיקת API

סקריפט שבודק את כל ה-API מול MongoDB אמיתי, במסד נפרד (`ayelet_smoke`) שנמחק בסוף:

```bash
npm run smoke --prefix server
```
