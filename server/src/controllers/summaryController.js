import Summary from '../models/Summary.js';
import Course from '../models/Course.js';
import Review from '../models/Review.js';
import { httpError } from '../utils/httpError.js';
import { pick, normalizeTags, escapeRegex, toPositiveInt, isOwner } from '../utils/helpers.js';

const SUMMARY_FIELDS = ['title', 'content', 'course', 'tags'];

// אפשרויות המיון מהאפיון. שדה שני ושלישי שוברים "תיקו".
const SORTS = {
  rating: { avgRating: -1, reviewsCount: -1, createdAt: -1 },
  newest: { createdAt: -1 },
  views: { views: -1, createdAt: -1 },
};

// מוודא שהקורס שנבחר לסיכום באמת קיים
async function assertCourseExists(courseId) {
  if (courseId && !(await Course.exists({ _id: courseId }))) {
    throw httpError(400, 'Course does not exist');
  }
}

function summaryInput(body) {
  const data = pick(body, SUMMARY_FIELDS);
  if ('tags' in data) data.tags = normalizeTags(data.tags);
  return data;
}

// GET /api/summaries?q=&course=&tag=&author=&sort=rating|newest|views&page=&limit=
export async function listSummaries(req, res) {
  const { q, course, tag, author, sort } = req.query;

  // בונים את תנאי החיפוש רק מהפרמטרים שנשלחו
  const filter = {};
  if (q) filter.title = { $regex: escapeRegex(q), $options: 'i' }; // חיפוש חלקי, בלי תלות ברישיות
  if (course) filter.course = course;
  if (tag) filter.tags = String(tag).trim().toLowerCase(); // מוצא סיכומים שהמערך tags מכיל את התגית
  if (author) filter.author = author;

  const page = toPositiveInt(req.query.page, 1);
  const limit = toPositiveInt(req.query.limit, 12, 50);

  const [summaries, total] = await Promise.all([
    Summary.find(filter)
      .sort(SORTS[sort] ?? SORTS.rating) // ברירת מחדל: הכי מדורגים למעלה
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-content') // ברשימה לא צריך את כל התוכן, זה חוסך הרבה מידע
      .populate('course', 'name code')
      .populate('author', 'fullName'),
    Summary.countDocuments(filter),
  ]);

  res.json({ summaries, total, page, pages: Math.ceil(total / limit) });
}

// GET /api/summaries/mine — הסיכומים שלי והדירוג הממוצע שלהם (עמוד הפרופיל)
export async function mySummaries(req, res) {
  const summaries = await Summary.find({ author: req.user._id })
    .sort({ createdAt: -1 })
    .select('-content')
    .populate('course', 'name code');

  // ממוצע משוקלל: סיכום עם 10 ביקורות משפיע יותר מסיכום עם ביקורת אחת
  const totalReviews = summaries.reduce((sum, s) => sum + s.reviewsCount, 0);
  const ratingSum = summaries.reduce((sum, s) => sum + s.avgRating * s.reviewsCount, 0);

  res.json({
    summaries,
    stats: {
      summariesCount: summaries.length,
      totalReviews,
      totalViews: summaries.reduce((sum, s) => sum + s.views, 0),
      avgRating: totalReviews ? Math.round((ratingSum / totalReviews) * 10) / 10 : 0,
    },
  });
}

// GET /api/summaries/:id — סיכום מלא. כל צפייה של מי שאינו הכותב מעלה את views ב-1.
export async function getSummary(req, res) {
  const summary = await Summary.findById(req.params.id)
    .populate('course', 'name code lecturer semester')
    .populate('author', 'fullName');
  if (!summary) throw httpError(404, 'Summary not found');

  if (!isOwner(summary.author, req.user)) {
    // $inc הוא פעולה אטומית ב-MongoDB: שתי צפיות במקביל לא "ידרסו" אחת את השנייה
    await Summary.updateOne({ _id: summary._id }, { $inc: { views: 1 } });
    summary.views += 1;
  }

  res.json({ summary });
}

// POST /api/summaries
export async function createSummary(req, res) {
  const data = summaryInput(req.body);
  await assertCourseExists(data.course);

  const summary = await Summary.create({ ...data, author: req.user._id });
  await summary.populate([
    { path: 'course', select: 'name code' },
    { path: 'author', select: 'fullName' },
  ]);
  res.status(201).json({ summary });
}

// PUT /api/summaries/:id — רק הכותב יכול לערוך
export async function updateSummary(req, res) {
  const summary = await Summary.findById(req.params.id);
  if (!summary) throw httpError(404, 'Summary not found');
  if (!isOwner(summary.author, req.user)) {
    throw httpError(403, 'You can only edit your own summaries');
  }

  const data = summaryInput(req.body);
  await assertCourseExists(data.course);

  summary.set(data);
  await summary.save(); // מריץ ולידציה (אורך מינימלי וכו') ומעדכן את updatedAt
  await summary.populate([
    { path: 'course', select: 'name code' },
    { path: 'author', select: 'fullName' },
  ]);
  res.json({ summary });
}

// DELETE /api/summaries/:id — הכותב או מנהל. מוחק גם את כל הביקורות של הסיכום.
export async function deleteSummary(req, res) {
  const summary = await Summary.findById(req.params.id);
  if (!summary) throw httpError(404, 'Summary not found');
  if (!isOwner(summary.author, req.user) && req.user.role !== 'admin') {
    throw httpError(403, 'You can only delete your own summaries');
  }

  await summary.deleteOne();
  await Review.deleteMany({ summary: summary._id }); // מחיקה מדורגת (cascade)
  res.json({ message: 'Summary deleted' });
}
