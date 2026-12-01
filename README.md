# סיכומון (Sikumon)

מאגר סיכומים לסטודנטים. כל סטודנט יכול להעלות סיכום לקורס, וסטודנטים אחרים מדרגים ומגיבים, כך שהסיכומים הטובים עולים לראש הרשימה.

פרויקט גמר Fullstack · מגישים: [שם 1], [שם 2]

## טכנולוגיות

| צד | טכנולוגיה |
|---|---|
| שרת | Node.js, Express 5, MongoDB + Mongoose |
| לקוח | React, Vite, React Router |
| אימות | JWT בקוקי httpOnly |

## מבנה הפרויקט

```
sikumon/
├── package.json          # סקריפטים להרצת שרת ולקוח יחד
├── server/
│   ├── .env.example      # תבנית למשתני סביבה
│   └── src/
│       ├── index.js      # נקודת כניסה: חיבור ל-DB והפעלת השרת
│       ├── app.js        # הגדרת Express: middleware ונתיבים
│       ├── config/       # חיבור למסד הנתונים
│       ├── models/       # סכמות Mongoose (users, courses, summaries, reviews)
│       ├── routes/       # הגדרת נתיבי ה-API
│       ├── controllers/  # הלוגיקה של כל נתיב
│       ├── middleware/   # requireAuth, requireAdmin, טיפול בשגיאות
│       └── utils/        # פונקציות עזר
└── client/
    ├── vite.config.js    # כולל proxy מ-/api לשרת
    └── src/
        ├── api/          # פונקציות לקריאה לשרת
        ├── components/   # קומפוננטות לשימוש חוזר (Navbar, SummaryCard...)
        ├── context/      # AuthContext, ThemeContext
        └── pages/        # המסכים
```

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

## יצירת מנהל

הרשמה דרך האתר תמיד יוצרת סטודנט. כדי להפוך משתמש קיים למנהל:

```bash
npm run make-admin --prefix server -- someone@example.com
```

## API

### אימות (`/api/auth`)

| שיטה | נתיב | הרשאה | תיאור |
|---|---|---|---|
| POST | `/register` | כולם | הרשמה (`fullName`, `email`, `password`), מחזיר משתמש ושם קוקי |
| POST | `/login` | כולם | התחברות (`email`, `password`) |
| POST | `/logout` | כולם | מחיקת הקוקי |
| GET | `/me` | מחובר | המשתמש המחובר כרגע |

קודי שגיאה: `400` ולידציה (עם `errors` לכל שדה), `401` לא מחובר, `403` אין הרשאה, `404` לא נמצא, `409` כפילות.

> כל הנתיבים מכאן והלאה דורשים התחברות (`requireAuth`).

### קורסים (`/api/courses`)

| שיטה | נתיב | הרשאה | תיאור |
|---|---|---|---|
| GET | `/` | מחובר | כל הקורסים, כולל `summariesCount` |
| GET | `/:id` | מחובר | קורס בודד |
| POST | `/` | מנהל | יצירת קורס (`name`, `code`, `lecturer`, `semester`) |
| PUT | `/:id` | מנהל | עריכת קורס |
| DELETE | `/:id` | מנהל | מחיקת קורס (רק אם אין בו סיכומים, אחרת 409) |

### סיכומים (`/api/summaries`)

| שיטה | נתיב | הרשאה | תיאור |
|---|---|---|---|
| GET | `/` | מחובר | רשימה עם חיפוש ומיון: `q` (כותרת), `course`, `tag`, `author`, `sort=rating\|newest\|views`, `page`, `limit` |
| GET | `/mine` | מחובר | הסיכומים שלי וסטטיסטיקה (ממוצע דירוג משוקלל, צפיות) |
| GET | `/:id` | מחובר | סיכום מלא. צפייה של מי שאינו הכותב מעלה את `views` |
| POST | `/` | מחובר | יצירת סיכום (`title`, `content`, `course`, `tags`) |
| PUT | `/:id` | הכותב בלבד | עריכת סיכום |
| DELETE | `/:id` | הכותב או מנהל | מחיקת סיכום וכל הביקורות שלו |

### ביקורות (`/api/summaries/:id/reviews`)

| שיטה | נתיב | הרשאה | תיאור |
|---|---|---|---|
| GET | `/` | מחובר | הביקורות של הסיכום |
| POST | `/` | מחובר, לא הכותב | דירוג (`rating` 1–5, `comment`). דירוג שני → 409 |
| PUT | `/:reviewId` | כותב הביקורת | עריכת דירוג |
| DELETE | `/:reviewId` | כותב הביקורת או מנהל | מחיקת דירוג |

אחרי כל הוספה, עריכה או מחיקה של ביקורת, השרת מחשב מחדש את `avgRating` ו-`reviewsCount` של הסיכום.

## בדיקת API

סקריפט שבודק את כל ה-API מול MongoDB אמיתי, במסד נפרד (`sikumon_smoke`) שנמחק בסוף:

```bash
npm run smoke --prefix server
```
