// שעות העבודה של הקליניקה וחישוב השעות האפשריות לתור.
// השעות קבועות כאן בקוד (ולא במסד הנתונים) כדי לשמור על המערכת פשוטה.
// כל החישובים לפי שעון ישראל (process.env.TZ מוגדר ב-index.js).

export const WORK_DAYS = [0, 1, 2, 3, 4]; // ראשון עד חמישי (getDay: 0 = ראשון)
export const DAY_START_MIN = 8 * 60; // 08:00, בדקות מתחילת היום
export const DAY_END_MIN = 14 * 60; // 14:00
export const SLOT_MINUTES = 45; // משך טיפול
export const CHANGE_LIMIT_HOURS = 24; // אפשר להזיז או לבטל תור עד 24 שעות לפני

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// "2026-12-20" → Date של חצות באותו יום, או null אם התאריך לא תקין
export function parseDay(text) {
  if (!DATE_REGEX.test(String(text))) return null;
  const [y, m, d] = text.split('-').map(Number);
  const day = new Date(y, m - 1, d);
  // בודק שהתאריך באמת קיים (למשל 2026-02-31 לא קיים)
  if (day.getFullYear() !== y || day.getMonth() !== m - 1 || day.getDate() !== d) return null;
  return day;
}

// כל השעות שבהן אפשר להתחיל טיפול ביום מסוים (בלי להתחשב בתורים קיימים)
export function getDaySlots(day) {
  if (!WORK_DAYS.includes(day.getDay())) return []; // שישי ושבת: אין שעות
  const slots = [];
  for (let min = DAY_START_MIN; min + SLOT_MINUTES <= DAY_END_MIN; min += SLOT_MINUTES) {
    const slot = new Date(day);
    slot.setHours(0, min, 0, 0); // setHours מקבל גם דקות מעל 60 ומחשב לבד
    slots.push(slot);
  }
  return slots;
}

// האם השעה היא בדיוק אחת משעות הטיפול של אותו יום
export function isWorkingSlot(date) {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return getDaySlots(day).some((slot) => slot.getTime() === date.getTime());
}

// כמה שעות נשארו עד התור
export function hoursUntil(date) {
  return (date.getTime() - Date.now()) / (60 * 60 * 1000);
}
