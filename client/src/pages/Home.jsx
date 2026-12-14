import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

// דף הבית: מידע על הקליניקה. התוכן קבוע, ולכן נמצא כאן בקוד ולא במסד הנתונים.
const TREATMENTS = [
  {
    title: 'פיזיותרפיה התפתחותית לתינוקות',
    text: 'עיכוב התפתחותי, טורטיקוליס, פגות, טונוס נמוך וגמישות יתר.',
  },
  {
    title: 'ילדים עם צרכים מיוחדים',
    text: 'CP, בעיות נוירולוגיות, תסמונות, אוטיזם, DCD וקשיי ויסות חושי.',
  },
  {
    title: 'רצפת אגן לילדים',
    text: 'הרטבה, עצירות וגמילה. מתחיל בפגישת היכרות עם ההורים, כולל ביופידבק.',
  },
  {
    title: 'קבוצה מוטורית-חברתית',
    text: 'לגילאי 5–9, שלושה עד ארבעה ילדים בקבוצה, מפגש שבועי של 50 דקות.',
  },
  {
    title: 'סדנת אם ותינוק',
    text: 'שמונה מפגשים מהלידה ועד הזחילה: איך לשחק, להחזיק ולעודד התפתחות.',
  },
  {
    title: 'מתנה ליולדת',
    text: 'מפגש הדרכה של כשעה, בבית (באזור מודיעין) או בקליניקה.',
  },
];

export default function Home() {
  const { user, isAdmin } = useAuth();

  return (
    <main>
      <section className="hero">
        <div className="hero__inner">
          <div className="hero__text">
            <h1>איילת ביגי</h1>
            <p className="hero__subtitle">פיזיותרפיה התפתחותית לתינוקות וילדים · מודיעין</p>
            <p>
              טיפול אישי שמתחיל בהיכרות עם הילד ועם ההורים, ומלווה את ההתפתחות שלו צעד אחר צעד.
            </p>
            <div className="hero__actions">
              {/* השארת פרטים רק לאורחים. מי שמחובר כבר עבר את השלב הזה */}
              {!user && (
                <Link to="/contact" className="btn btn--primary">
                  השאירו פרטים ונחזור אליכם
                </Link>
              )}
              {user && !isAdmin && (
                <Link to="/appointments/new" className="btn btn--primary">
                  קביעת תור
                </Link>
              )}
              {isAdmin && (
                <Link to="/admin/appointments" className="btn btn--primary">
                  ליומן התורים
                </Link>
              )}
            </div>
          </div>
          <img
            className="hero__image"
            src="/images/hero.jpg"
            alt="איילת ביגי מטפלת בתינוק על כדור פיזיו"
          />
        </div>
      </section>

      <section className="container section">
        <h2>טיפולים</h2>
        <div className="treatments">
          {TREATMENTS.map((t) => (
            <article key={t.title} className="card treatment">
              <h3>{t.title}</h3>
              <p className="muted">{t.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="container section about">
        <img src="/images/lecture.jpg" alt="איילת ביגי מרצה בכנס מקצועי" className="about__image" />
        <div>
          <h2>קצת עליי</h2>
          <p>
            פיזיותרפיסטית התפתחותית משנת 1993. בוגרת פיזיותרפיה מאוניברסיטת תל אביב, ובעלת תואר
            שני בהתפתחות הילד מאוניברסיטת בר-אילן (בהצטיינות), בנושא ויסות חושי ואוטיזם.
          </p>
          <ul className="about__list">
            <li>מדריכה בכירה בעמותת אלו"ט</li>
            <li>מכון להתפתחות הילד של מאוחדת, משנת 2003</li>
            <li>בית החולים איכילוב, 2000–2013</li>
            <li>השתלמות בשיטת בובת (Bobath)</li>
          </ul>
        </div>
      </section>

      {!user && (
        <section className="container section">
          <div className="card cta">
            <h2>רוצים לבדוק אם הטיפול מתאים לילד שלכם?</h2>
            <p className="muted">השאירו פרטים, ואחזור אליכם לשיחת היכרות.</p>
            <Link to="/contact" className="btn btn--primary">
              השארת פרטים
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
