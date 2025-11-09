const express = require('express');
const { body, validationResult } = require('express-validator');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const auth = require('../middleware/auth');
const { requireTeacher, requireOwnership } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/exams
// @desc    Get all exams with filtering and pagination
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, subject, category, status, search } = req.query;
    
    const query = {};
    if (subject) query.subject = subject;
    if (category) query.category = category;
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // Students can only see published/active exams
    if (req.user.role === 'student') {
      query.status = { $in: ['published', 'active'] };
    }

    const exams = await Exam.find(query)
      .populate('createdBy', 'firstName lastName username')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Exam.countDocuments(query);

    res.json({
      exams,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/exams/:id/publish
// @desc    Publish exam
// @access  Private/Teacher
router.post('/:id/publish', [auth, requireTeacher, requireOwnership('Exam')], async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    if (exam.status !== 'draft') {
      return res.status(400).json({ message: 'Only draft exams can be published' });
    }

    exam.status = 'published';
    await exam.save();

    res.json({ message: 'Exam published successfully', exam });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/exams/:id/activate
// @desc    Activate exam
// @access  Private/Teacher
router.post('/:id/activate', [auth, requireTeacher, requireOwnership('Exam')], async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    if (exam.status !== 'published') {
      return res.status(400).json({ message: 'Only published exams can be activated' });
    }

    exam.status = 'active';
    exam.schedule.startDate = new Date();
    await exam.save();

    res.json({ message: 'Exam activated successfully', exam });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/exams/:id
// @desc    Get exam by ID
// @access  Private
// Note: This route must be defined AFTER specific routes like /:id/publish and /:id/activate
router.get('/:id', auth, async (req, res) => {
  try {
    // Validate MongoDB ObjectId format
    if (!require('mongoose').Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid exam ID format' });
    }

    const exam = await Exam.findById(req.params.id)
      .populate('createdBy', 'firstName lastName username')
      .populate('access.allowedUsers', 'firstName lastName username email');

    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    // Allow access based on role and ownership
    const isOwner = exam.createdBy?._id?.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    const isTeacher = req.user.role === 'teacher';
    
    // Admins, teachers, and exam creators can always view
    if (isAdmin || isTeacher || isOwner) {
      res.json(exam);
      return;
    }

    // Students need to check normal access rules (public or allowed users)
    if (req.user.role === 'student') {
      if (!exam.canUserAccess(req.user.id, req.user.role)) {
        return res.status(403).json({ message: 'Access denied to this exam' });
      }
    }

    res.json(exam);
  } catch (err) {
    console.error('Error fetching exam:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// @route   POST /api/exams
// @desc    Create a new exam
// @access  Private/Teacher
router.post('/', [
  auth,  // ← Add the main auth middleware first
  requireTeacher,
  body('title').trim().isLength({ min: 1, max: 200 }).withMessage('Title is required and must be less than 200 characters'),
  body('subject').trim().notEmpty().withMessage('Subject is required'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('duration').isInt({ min: 1, max: 480 }).withMessage('Duration must be between 1 and 480 minutes'),
  body('totalQuestions').isInt({ min: 1 }).withMessage('Total questions must be at least 1'),
  body('totalPoints').isInt({ min: 1 }).withMessage('Total points must be at least 1'),
  body('passingScore').isInt({ min: 0 }).withMessage('Passing score must be at least 0')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Extract questions from request body before creating exam
    const { questions, ...examFields } = req.body;

    const examData = {
      ...examFields,
      createdBy: req.user.id
    };

    // Create exam first
    const exam = new Exam(examData);
    await exam.save();

    // Create Question documents if questions are provided
    if (questions && Array.isArray(questions) && questions.length > 0) {
      const Question = require('../models/Question');
      const questionPromises = questions.map((q, index) => {
        const questionData = {
          examId: exam._id,
          questionText: q.questionText,
          questionType: q.questionType,
          points: q.points || 1,
          explanation: q.explanation || '',
          correctAnswer: q.correctAnswer || '',
          order: q.order !== undefined ? q.order : index,
          metadata: {
            createdBy: req.user.id
          }
        };

        // Add options for multiple-choice questions
        if (q.questionType === 'multiple-choice' && q.options && Array.isArray(q.options)) {
          questionData.options = q.options;
        }

        // Add correctAnswers array if provided
        if (q.correctAnswers && Array.isArray(q.correctAnswers)) {
          questionData.correctAnswers = q.correctAnswers;
        }

        const question = new Question(questionData);
        // Save without running validation pre-save hook initially
        return question.save({ validateBeforeSave: true });
      });

      await Promise.all(questionPromises);
    }

    // Populate exam with questions for response
    const populatedExam = await Exam.findById(exam._id);
    
    res.status(201).json(populatedExam);
  } catch (err) {
    console.error('Exam creation error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// @route   PUT /api/exams/:id
// @desc    Update exam
// @access  Private/Teacher
router.put('/:id', [
  auth,  // ← Add the main auth middleware first
  requireTeacher,
  requireOwnership('Exam'),
  body('title').optional().trim().isLength({ min: 1, max: 200 }),
  body('subject').optional().trim().notEmpty(),
  body('category').optional().trim().notEmpty(),
  body('duration').optional().isInt({ min: 1, max: 480 }),
  body('totalQuestions').optional().isInt({ min: 1 }),
  body('totalPoints').optional().isInt({ min: 1 }),
  body('passingScore').optional().isInt({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    // Only allow updates if exam is in draft status
    if (exam.status !== 'draft') {
      return res.status(400).json({ message: 'Can only update exams in draft status' });
    }

    const updatedExam = await Exam.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    res.json(updatedExam);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/exams/:id
// @desc    Delete exam
// @access  Private/Teacher
router.delete('/:id', [auth, requireTeacher, requireOwnership('Exam')], async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    // Only allow deletion if exam is in draft status
    if (exam.status !== 'draft') {
      return res.status(400).json({ message: 'Can only delete exams in draft status' });
    }

    // Delete associated questions
    await Question.deleteMany({ examId: req.params.id });
    
    // Delete the exam
    await Exam.findByIdAndDelete(req.params.id);

    res.json({ message: 'Exam and associated questions deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/exams/:id/questions
// @desc    Get questions for an exam
// @access  Private
router.get('/:id/questions', auth, async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    // Check if user has access to this exam
    if (!exam.canUserAccess(req.user.id, req.user.role)) {
      return res.status(403).json({ message: 'Access denied to this exam' });
    }

    const questions = await Question.find({ 
      examId: req.params.id,
      isActive: true 
    }).sort('order');

    res.json(questions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
