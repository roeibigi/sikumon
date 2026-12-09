// ולידציה בצד הלקוח: אותם כללים כמו בשרת, כדי לתת הודעה מיידית לכל שדה.
// השרת עדיין בודק בעצמו, כי אי אפשר לסמוך על הלקוח (אפשר לשלוח בקשה גם בלי הדפדפן).

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^0\d{8,9}$/;

export function validateEmail(email) {
  if (!email.trim()) return 'יש להזין אימייל';
  if (!EMAIL_REGEX.test(email.trim())) return 'כתובת האימייל לא תקינה';
  return '';
}

function validateName(value, label) {
  const name = value.trim();
  if (!name) return `יש להזין ${label}`;
  if (name.length < 2) return 'צריך להכיל לפחות 2 תווים';
  if (name.length > 60) return 'יכול להכיל עד 60 תווים';
  return '';
}

export function validateLogin({ email, password }) {
  const errors = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  if (!password) errors.password = 'יש להזין סיסמה';
  return errors;
}

export function validateRegister({ fullName, email, password, confirmPassword }) {
  const errors = {};
  const nameError = validateName(fullName, 'שם מלא');
  if (nameError) errors.fullName = nameError;

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  if (!password) errors.password = 'יש להזין סיסמה';
  else if (password.length < 6) errors.password = 'הסיסמה צריכה להכיל לפחות 6 תווים';
  else if (password.length > 72) errors.password = 'הסיסמה יכולה להכיל עד 72 תווים';

  if (!confirmPassword) errors.confirmPassword = 'יש להזין שוב את הסיסמה';
  else if (confirmPassword !== password) errors.confirmPassword = 'הסיסמאות לא תואמות';

  return errors;
}

// טופס "השאירו פרטים"
export function validateInquiry({ parentName, phone, email, childName, childAge, message }) {
  const errors = {};
  const parentError = validateName(parentName, 'שם');
  if (parentError) errors.parentName = parentError;

  const cleanPhone = phone.replace(/[\s-]/g, ''); // מותר להקליד עם מקפים ורווחים
  if (!cleanPhone) errors.phone = 'יש להזין טלפון';
  else if (!PHONE_REGEX.test(cleanPhone)) errors.phone = 'מספר הטלפון לא תקין';

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  if (!childName.trim()) errors.childName = 'יש להזין את שם הילד/ה';

  const age = Number(childAge);
  if (childAge === '') errors.childAge = 'יש להזין גיל';
  else if (!Number.isFinite(age) || age < 0 || age > 18) errors.childAge = 'הגיל צריך להיות בין 0 ל-18';

  if (message.length > 500) errors.message = 'עד 500 תווים';
  return errors;
}

// שגיאות ולידציה מהשרת מגיעות באנגלית. מציגים הודעה כללית בעברית ליד כל שדה שנכשל.
export function serverFieldErrors(errors = {}) {
  return Object.fromEntries(Object.keys(errors).map((field) => [field, 'הערך לא תקין']));
}
