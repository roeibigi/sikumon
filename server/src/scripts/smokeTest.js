// בדיקת API מקצה לקצה מול MongoDB אמיתי.
// מריץ את השרת על פורט זמני, מול מסד נתונים נפרד (sikumon_smoke) שנמחק בסוף,
// כך שהנתונים האמיתיים שלכם לא נפגעים.
// שימוש: npm run smoke --prefix server
import 'dotenv/config';
import mongoose from 'mongoose';
import app from '../app.js';
import User from '../models/User.js';
import Course from '../models/Course.js';
import Summary from '../models/Summary.js';
import Review from '../models/Review.js';

process.env.JWT_SECRET ||= 'smoke-test-secret';
const PORT = 5099;
const BASE = `http://localhost:${PORT}/api`;
const LONG_TEXT = 'This summary covers graph traversal: BFS, DFS, shortest paths and more. '.repeat(3);

let passed = 0;
let failed = 0;
function check(label, condition, details) {
  if (condition) {
    passed++;
    console.log(`  ✔ ${label}`);
  } else {
    failed++;
    console.log(`  ✘ ${label}`, details === undefined ? '' : JSON.stringify(details));
  }
}

// לקוח HTTP קטן ששומר קוקי, כמו דפדפן
function client() {
  let cookie = '';
  return async (method, path, body) => {
    const res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { status: res.status, body: await res.json() };
  };
}

async function register(name, email) {
  const api = client();
  const r = await api('POST', '/auth/register', { fullName: name, email, password: 'secret1' });
  if (r.status !== 201) throw new Error(`register ${email} failed: ${JSON.stringify(r.body)}`);
  return { api, user: r.body.user };
}

async function run() {
  console.log('\nAuth');
  const alice = await register('Alice Author', 'alice@test.com');
  const bob = await register('Bob Reader', 'bob@test.com');
  const carol = await register('Carol Reader', 'carol@test.com');
  const admin = await register('Admin User', 'admin@test.com');
  await User.updateOne({ email: 'admin@test.com' }, { role: 'admin' });
  check('registered 4 users', true);
  check('guest gets 401', (await client()('GET', '/summaries')).status === 401);

  console.log('\nCourses');
  let r = await alice.api('POST', '/courses', { name: 'Algorithms', code: 'CS101' });
  check('student cannot create course (403)', r.status === 403, r);
  r = await admin.api('POST', '/courses', { name: 'Algorithms', code: 'cs101', lecturer: 'Dr. Levi', semester: 'A' });
  check('admin creates course (201), code uppercased', r.status === 201 && r.body.course.code === 'CS101', r);
  const courseId = r.body.course?._id;
  r = await admin.api('POST', '/courses', { name: 'Algo 2', code: 'CS101' });
  check('duplicate course code (409)', r.status === 409, r);
  r = await admin.api('POST', '/courses', { code: '!' });
  check('invalid course (400 with field errors)', r.status === 400 && r.body.errors?.name && r.body.errors?.code, r);
  r = await admin.api('PUT', `/courses/${courseId}`, { lecturer: 'Prof. Cohen' });
  check('admin updates course', r.status === 200 && r.body.course.lecturer === 'Prof. Cohen', r);
  r = await alice.api('GET', '/courses');
  check('list courses with summariesCount', r.status === 200 && r.body.courses[0]?.summariesCount === 0, r);

  console.log('\nSummaries');
  r = await alice.api('POST', '/summaries', { title: 'Graphs', content: 'too short', course: courseId });
  check('short content rejected (400)', r.status === 400 && r.body.errors?.content, r);
  r = await alice.api('POST', '/summaries', { title: 'Graphs', content: LONG_TEXT, course: new mongoose.Types.ObjectId() });
  check('non-existing course rejected (400)', r.status === 400, r);
  r = await alice.api('POST', '/summaries', {
    title: 'Graphs summary', content: LONG_TEXT, course: courseId, tags: 'BFS, dfs, bfs',
    avgRating: 5, views: 999, // שדות שאסור לשלוח, צריכים להתעלם
  });
  check('create summary (201)', r.status === 201, r);
  check('tags normalized, protected fields ignored',
    JSON.stringify(r.body.summary?.tags) === '["bfs","dfs"]' && r.body.summary.avgRating === 0 && r.body.summary.views === 0, r.body.summary);
  const sumId = r.body.summary?._id;

  r = await bob.api('PUT', `/summaries/${sumId}`, { title: 'Hacked' });
  check('non-owner cannot edit (403)', r.status === 403, r);
  r = await admin.api('PUT', `/summaries/${sumId}`, { title: 'Admin edit' });
  check('admin cannot edit others summary (403)', r.status === 403, r);
  r = await alice.api('PUT', `/summaries/${sumId}`, { title: 'Graphs – full summary' });
  check('owner edits (200)', r.status === 200 && r.body.summary.title === 'Graphs – full summary', r);

  r = await bob.api('GET', `/summaries/${sumId}`);
  check('view by other user counts (views=1)', r.status === 200 && r.body.summary.views === 1, r.body.summary?.views);
  r = await alice.api('GET', `/summaries/${sumId}`);
  check('view by author does not count (views=1)', r.body.summary.views === 1, r.body.summary?.views);
  r = await bob.api('GET', '/summaries/not-an-id');
  check('invalid id (400)', r.status === 400, r);
  r = await bob.api('GET', `/summaries/${new mongoose.Types.ObjectId()}`);
  check('missing summary (404)', r.status === 404, r);

  console.log('\nReviews and rating logic');
  const R = `/summaries/${sumId}/reviews`;
  r = await alice.api('POST', R, { rating: 5 });
  check('cannot rate own summary (403)', r.status === 403, r);
  r = await bob.api('POST', R, { rating: 4, comment: 'Very clear' });
  check('bob rates 4 → avg 4, count 1', r.status === 201 && r.body.summaryStats.avgRating === 4 && r.body.summaryStats.reviewsCount === 1, r);
  const bobReviewId = r.body.review?._id;
  r = await bob.api('POST', R, { rating: 1 });
  check('second rating by same user (409)', r.status === 409, r);
  r = await carol.api('POST', R, { rating: 6 });
  check('rating 6 rejected (400)', r.status === 400 && r.body.errors?.rating, r);
  r = await carol.api('POST', R, { rating: 2 });
  check('carol rates 2 → avg 3, count 2', r.body.summaryStats?.avgRating === 3 && r.body.summaryStats.reviewsCount === 2, r);
  r = await bob.api('PUT', `${R}/${bobReviewId}`, { rating: 5 });
  check('bob edits to 5 → avg 3.5', r.status === 200 && r.body.summaryStats.avgRating === 3.5, r);
  r = await carol.api('PUT', `${R}/${bobReviewId}`, { rating: 1 });
  check('cannot edit someone else review (403)', r.status === 403, r);
  r = await bob.api('GET', R);
  check('list reviews with user names', r.status === 200 && r.body.reviews.length === 2 && r.body.reviews[0].user.fullName, r);
  r = await admin.api('DELETE', `${R}/${bobReviewId}`);
  check('admin deletes review → avg 2, count 1', r.status === 200 && r.body.summaryStats.avgRating === 2 && r.body.summaryStats.reviewsCount === 1, r);
  const stored = await Summary.findById(sumId);
  check('avgRating/reviewsCount saved on summary', stored.avgRating === 2 && stored.reviewsCount === 1, stored);

  console.log('\nSearch, sort, profile');
  r = await bob.api('POST', '/summaries', { title: 'Sorting algorithms', content: LONG_TEXT, course: courseId, tags: ['sorting'] });
  const sum2Id = r.body.summary?._id;
  await carol.api('POST', `/summaries/${sum2Id}/reviews`, { rating: 5 });
  r = await alice.api('GET', '/summaries?sort=rating');
  check('sort=rating: best first', r.body.summaries?.[0]?._id === sum2Id, r.body.summaries?.map((s) => s.title));
  r = await alice.api('GET', '/summaries?sort=views');
  check('sort=views: most viewed first', r.body.summaries?.[0]?._id === sumId, r.body.summaries?.map((s) => s.title));
  r = await alice.api('GET', '/summaries?sort=newest');
  check('sort=newest: newest first', r.body.summaries?.[0]?._id === sum2Id, r.body.summaries?.map((s) => s.title));
  r = await alice.api('GET', '/summaries?q=sort');
  check('search by title (q)', r.body.total === 1 && r.body.summaries[0]._id === sum2Id, r.body);
  r = await alice.api('GET', '/summaries?tag=BFS');
  check('search by tag', r.body.total === 1 && r.body.summaries[0]._id === sumId, r.body);
  r = await alice.api('GET', `/summaries?course=${courseId}`);
  check('filter by course, list has no content', r.body.total === 2 && r.body.summaries[0].content === undefined, r.body);
  r = await alice.api('GET', '/summaries?q=c%2B%2B');
  check('regex special chars are safe', r.status === 200 && r.body.total === 0, r);
  r = await alice.api('GET', '/summaries/mine');
  check('mine: own summaries + stats', r.status === 200 && r.body.summaries.length === 1 && r.body.stats.avgRating === 2, r.body.stats);

  console.log('\nDeleting');
  r = await admin.api('DELETE', `/courses/${courseId}`);
  check('cannot delete course with summaries (409)', r.status === 409, r);
  r = await bob.api('DELETE', `/summaries/${sumId}`);
  check('non-owner cannot delete summary (403)', r.status === 403, r);
  r = await admin.api('DELETE', `/summaries/${sumId}`);
  check('admin deletes any summary', r.status === 200, r);
  check('its reviews were deleted too', (await Review.countDocuments({ summary: sumId })) === 0);
  r = await bob.api('DELETE', `/summaries/${sum2Id}`);
  check('owner deletes own summary', r.status === 200, r);
  r = await admin.api('DELETE', `/courses/${courseId}`);
  check('empty course can be deleted', r.status === 200, r);
}

const uri = process.env.MONGO_URI;
if (!uri) {
  console.error('MONGO_URI is not defined in server/.env');
  process.exit(1);
}

await mongoose.connect(uri, { dbName: 'sikumon_smoke' });
await mongoose.connection.dropDatabase();
await Promise.all([User, Course, Summary, Review].map((m) => m.createIndexes())); // בונה מחדש את האינדקסים הייחודיים אחרי המחיקה
const server = app.listen(PORT);

try {
  await run();
} catch (err) {
  failed++;
  console.error('\nTest crashed:', err);
} finally {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}
