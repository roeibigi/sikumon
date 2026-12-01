// ולידציה בצד הלקוח: אותם כללים כמו בשרת, כדי לתת הודעה מיידית לכל שדה.
// השרת עדיין בודק בעצמו, כי אי אפשר לסמוך על הלקוח (אפשר לשלוח בקשה גם בלי הדפדפן).

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email) {
  if (!email.trim()) return 'יש להזין אימייל';
  if (!EMAIL_REGEX.test(email.trim())) return 'כתובת האימייל לא תקינה';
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
  const name = fullName.trim();
  if (!name) errors.fullName = 'יש להזין שם מלא';
  else if (name.length < 2) errors.fullName = 'השם צריך להכיל לפחות 2 תווים';
  else if (name.length > 60) errors.fullName = 'השם יכול להכיל עד 60 תווים';

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  if (!password) errors.password = 'יש להזין סיסמה';
  else if (password.length < 6) errors.password = 'הסיסמה צריכה להכיל לפחות 6 תווים';
  else if (password.length > 72) errors.password = 'הסיסמה יכולה להכיל עד 72 תווים';

  if (!confirmPassword) errors.confirmPassword = 'יש להזין שוב את הסיסמה';
  else if (confirmPassword !== password) errors.confirmPassword = 'הסיסמאות לא תואמות';

  return errors;
}
