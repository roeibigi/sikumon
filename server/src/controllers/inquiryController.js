import Inquiry, { INQUIRY_STATUSES } from '../models/Inquiry.js';
import { pick } from '../utils/helpers.js';
import { httpError } from '../utils/httpError.js';

// POST /api/inquiries — טופס "השאירו פרטים", פתוח לכולם (גם בלי התחברות)
export async function createInquiry(req, res) {
  // pick: רק השדות שמותר לשלוח. status ו-user נקבעים בשרת בלבד.
  const data = pick(req.body, ['parentName', 'phone', 'email', 'childName', 'childAge', 'message']);
  await Inquiry.create(data); // שגיאות ולידציה → 400 ב-errorHandler
  res.status(201).json({ message: 'Inquiry received' });
}

// GET /api/inquiries?status=new — רשימת הפניות, למטפלת בלבד
export async function listInquiries(req, res) {
  const filter = {};
  if (req.query.status) {
    if (!INQUIRY_STATUSES.includes(req.query.status)) throw httpError(400, 'Invalid status');
    filter.status = req.query.status;
  }
  const inquiries = await Inquiry.find(filter)
    .sort({ createdAt: -1 }) // החדשות למעלה
    .populate('user', 'fullName email'); // אם ההורה כבר נרשם
  res.json({ inquiries });
}

// PUT /api/inquiries/:id — שינוי סטטוס (new / approved / closed), למטפלת בלבד
export async function updateInquiryStatus(req, res) {
  const { status } = req.body ?? {};
  if (!status) {
    return res.status(400).json({ message: 'Validation failed', errors: { status: 'Status is required' } });
  }
  const inquiry = await Inquiry.findByIdAndUpdate(
    req.params.id,
    { status },
    { returnDocument: 'after', runValidators: true } // runValidators: בודק שהסטטוס חוקי
  );
  if (!inquiry) throw httpError(404, 'Inquiry not found');
  res.json({ inquiry });
}
