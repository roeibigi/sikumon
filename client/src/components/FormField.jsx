// שדה טופס לשימוש חוזר: תווית, שדה קלט והודעת שגיאה מתחתיו
export default function FormField({ label, name, error, as = 'input', ...inputProps }) {
  const Input = as; // מאפשר גם <textarea> או <select> עם אותו עיצוב
  const errorId = `${name}-error`;
  return (
    <div className={`field ${error ? 'field--error' : ''}`}>
      <label htmlFor={name}>{label}</label>
      <Input
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      />
      {error && (
        <p className="field__error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
