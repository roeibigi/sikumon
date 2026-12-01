// פונקציה אחת שכל הקריאות לשרת עוברות דרכה.
// הקוקי עם ה-JWT נשלח אוטומטית: בפיתוח ה-proxy של Vite גורם ללקוח ולשרת להיות באותו origin.

export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status; // קוד ה-HTTP: 400, 401, 403, 404, 409...
    this.errors = errors; // שגיאות לפי שדה מהוולידציה בשרת, למשל { email: '...' }
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'אין חיבור לשרת. בדקו שהשרת רץ ונסו שוב.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data.message || 'משהו השתבש', data.errors);
  }
  return data;
}
