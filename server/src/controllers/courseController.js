import Course from '../models/Course.js';
import Summary from '../models/Summary.js';
import { httpError } from '../utils/httpError.js';
import { pick } from '../utils/helpers.js';

const COURSE_FIELDS = ['name', 'code', 'lecturer', 'semester'];

// GET /api/courses — כל הקורסים, כולל כמה סיכומים יש בכל קורס
export async function listCourses(req, res) {
  const [courses, counts] = await Promise.all([
    Course.find().sort({ name: 1 }).lean(),
    // aggregation: מקבץ את הסיכומים לפי קורס וסופר כמה יש בכל קבוצה
    Summary.aggregate([{ $group: { _id: '$course', count: { $sum: 1 } } }]),
  ]);

  const countByCourse = new Map(counts.map((c) => [c._id.toString(), c.count]));
  res.json({
    courses: courses.map((c) => ({
      ...c,
      summariesCount: countByCourse.get(c._id.toString()) ?? 0,
    })),
  });
}

// GET /api/courses/:id
export async function getCourse(req, res) {
  const course = await Course.findById(req.params.id).populate('createdBy', 'fullName');
  if (!course) throw httpError(404, 'Course not found');
  res.json({ course });
}

// POST /api/courses (מנהל בלבד)
export async function createCourse(req, res) {
  const course = await Course.create({
    ...pick(req.body, COURSE_FIELDS),
    createdBy: req.user._id, // נלקח מהמשתמש המחובר, לא מהבקשה
  });
  res.status(201).json({ course });
}

// PUT /api/courses/:id (מנהל בלבד)
export async function updateCourse(req, res) {
  const course = await Course.findById(req.params.id);
  if (!course) throw httpError(404, 'Course not found');

  course.set(pick(req.body, COURSE_FIELDS));
  await course.save(); // save מריץ את כל הוולידציות של הסכמה
  res.json({ course });
}

// DELETE /api/courses/:id (מנהל בלבד)
// לא מוחקים קורס שיש בו סיכומים, כדי לא למחוק בטעות תוכן של סטודנטים.
export async function deleteCourse(req, res) {
  const course = await Course.findById(req.params.id);
  if (!course) throw httpError(404, 'Course not found');

  if (await Summary.exists({ course: course._id })) {
    throw httpError(409, 'Cannot delete a course that has summaries. Delete its summaries first.');
  }

  await course.deleteOne();
  res.json({ message: 'Course deleted' });
}
