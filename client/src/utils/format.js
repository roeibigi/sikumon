// הצגת תאריכים ושעות בעברית, תמיד לפי שעון ישראל (כמו בשרת)
const TZ = 'Asia/Jerusalem';

// "יום ראשון, 13 בדצמבר 2026"
export function formatDate(value) {
  return new Date(value).toLocaleDateString('he-IL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: TZ,
  });
}

// "08:45"
export function formatTime(value) {
  return new Date(value).toLocaleTimeString('he-IL', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: TZ,
  });
}

// התאריך של היום בפורמט YYYY-MM-DD (בשביל <input type="date">)
export function todayString() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const APPOINTMENT_STATUS = { booked: 'נקבע', cancelled: 'בוטל' };

export const INQUIRY_STATUS = { new: 'חדשה', approved: 'אושרה', closed: 'נסגרה' };

// מוסיף ימים לתאריך בפורמט YYYY-MM-DD (לכפתורי "יום קודם / יום הבא" ביומן)
export function addDays(dateString, days) {
  const [y, m, d] = dateString.split('-').map(Number);
  const date = new Date(y, m - 1, d + days); // JS מסדר לבד מעבר חודש ושנה
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
