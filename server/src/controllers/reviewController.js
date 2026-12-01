import Review from '../models/Review.js';
import Summary from '../models/Summary.js';
import { httpError } from '../utils/httpError.js';
import { pick, isOwner } from '../utils/helpers.js';

const REVIEW_FIELDS = ['rating', 'comment'];

async function findSummaryOr404(id) {
  const summary = await Summary.findById(id);
  if (!summary) throw httpError(404, 'Summary not found');
  return summary;
}

// מוצא ביקורת ששייכת לסיכום שבכתובת (כדי שלא יערכו ביקורת דרך סיכום אחר)
async function findReviewOr404(summaryId, reviewId) {
  const review = await Review.findOne({ _id: reviewId, summary: summaryId });
  if (!review) throw httpError(404, 'Review not found');
  return review;
}

async function populateUser(review) {
  return review.populate('user', 'fullName');
}

// GET /api/summaries/:id/reviews
export async function listReviews(req, res) {
  await findSummaryOr404(req.params.id);
  const reviews = await Review.find({ summary: req.params.id })
    .sort({ createdAt: -1 })
    .populate('user', 'fullName');
  res.json({ reviews });
}

// POST /api/summaries/:id/reviews
export async function createReview(req, res) {
  const summary = await findSummaryOr404(req.params.id);

  // כלל: אין דירוג עצמי
  if (isOwner(summary.author, req.user)) {
    throw httpError(403, 'You cannot rate your own summary');
  }

  // כלל: דירוג אחד למשתמש. בדיקה מפורשת בשביל הודעה ברורה;
  // האינדקס הייחודי על summary + user מגן גם במקרה של שתי בקשות במקביל.
  if (await Review.exists({ summary: summary._id, user: req.user._id })) {
    throw httpError(409, 'You already rated this summary. Edit your existing review instead.');
  }

  const review = await Review.create({
    ...pick(req.body, REVIEW_FIELDS),
    summary: summary._id,
    user: req.user._id,
  });

  const stats = await Review.recalcSummaryRating(summary._id);
  res.status(201).json({ review: await populateUser(review), summaryStats: stats });
}

// PUT /api/summaries/:id/reviews/:reviewId — רק מי שכתב את הביקורת
export async function updateReview(req, res) {
  const review = await findReviewOr404(req.params.id, req.params.reviewId);
  if (!isOwner(review.user, req.user)) {
    throw httpError(403, 'You can only edit your own review');
  }

  review.set(pick(req.body, REVIEW_FIELDS));
  await review.save();

  const stats = await Review.recalcSummaryRating(review.summary);
  res.json({ review: await populateUser(review), summaryStats: stats });
}

// DELETE /api/summaries/:id/reviews/:reviewId — הכותב או מנהל
export async function deleteReview(req, res) {
  const review = await findReviewOr404(req.params.id, req.params.reviewId);
  if (!isOwner(review.user, req.user) && req.user.role !== 'admin') {
    throw httpError(403, 'You can only delete your own review');
  }

  await review.deleteOne();
  const stats = await Review.recalcSummaryRating(review.summary);
  res.json({ message: 'Review deleted', summaryStats: stats });
}
