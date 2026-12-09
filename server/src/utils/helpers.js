// מחזיר אובייקט רק עם השדות המותרים מתוך req.body.
// כך משתמש לא יכול לשלוח שדות שאסור לו לשנות (status, user, role...).
export function pick(source, keys) {
  const result = {};
  for (const key of keys) {
    if (source?.[key] !== undefined) result[key] = source[key];
  }
  return result;
}

// האם המשתמש המחובר הוא הבעלים של המסמך (ref הוא ObjectId או מסמך populated)
export function isOwner(ref, user) {
  const id = ref?._id ?? ref;
  return Boolean(id && user && id.toString() === user._id.toString());
}
