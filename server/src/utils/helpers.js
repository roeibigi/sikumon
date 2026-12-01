// מחזיר אובייקט רק עם השדות המותרים מתוך req.body.
// כך משתמש לא יכול לשלוח שדות שאסור לו לשנות (author, avgRating, views...).
export function pick(source, keys) {
  const result = {};
  for (const key of keys) {
    if (source?.[key] !== undefined) result[key] = source[key];
  }
  return result;
}

// מאפשר לשלוח תגיות כמערך ["bfs", "dfs"] או כמחרוזת "bfs, dfs"
export function normalizeTags(tags) {
  if (tags === undefined) return undefined;
  const list = Array.isArray(tags) ? tags : String(tags).split(',');
  return list.map((t) => String(t).trim()).filter(Boolean);
}

// מנטרל תווים מיוחדים של regex, כדי שחיפוש כמו "c++" לא ישבור את השאילתה
export function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// מספר שלם חיובי מתוך query string, עם ברירת מחדל ותקרה
export function toPositiveInt(value, fallback, max = Infinity) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(n, max);
}

// האם המשתמש המחובר הוא הבעלים של המסמך (author / user הוא ObjectId או מסמך populated)
export function isOwner(ref, user) {
  const id = ref?._id ?? ref;
  return Boolean(id && user && id.toString() === user._id.toString());
}
