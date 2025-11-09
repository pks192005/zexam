const express = require('express');
const { body, validationResult } = require('express-validator');
const Question = require('../models/Question');
const Exam = require('../models/Exam');
const auth = require('../middleware/auth');
const { requireTeacher, requireOwnership } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/questions
// @desc    Get all questions with filtering and pagination
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, examId, questionType, difficulty, category, search } = req.query;
    
    const query = {};
    if (examId) query.examId = examId;
    if (questionType) query.questionType = questionType;
    if (difficulty) query.difficulty = difficulty;
    if (category) query.category = category;
    if (search) {
      query.$or = [
        { questionText: { $regex: search, $options: 'i' } },
        { explanation: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // Teachers can only see questions from their own exams
    if (req.user.role === 'teacher') {
      const examIds = await Exam.find({ createdBy: req.user.id }).distinct('_id');
      query.examId = { $in: examIds };
    }

    const questions = await Question.find(query)
      .populate('examId', 'title subject')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ order: 1 });

    const total = await Question.countDocuments(query);

    res.json({
      questions,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/questions/:id
// @desc    Get question by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const question = await Question.findById(req.params.id)
      .populate('examId', 'title subject createdBy');

    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    // Check if user has access to this question's exam
    const exam = await Exam.findById(question.examId._id);
    if (!exam.canUserAccess(req.user.id, req.user.role)) {
      return res.status(403).json({ message: 'Access denied to this question' });
    }

    res.json(question);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/questions
// @desc    Create a new question
// @access  Private/Teacher
router.post('/', [
  requireTeacher,
  body('examId').isMongoId().withMessage('Valid exam ID is required'),
  body('questionType').isIn(['multiple-choice', 'true-false', 'fill-blank', 'essay', 'matching', 'ordering']).withMessage('Valid question type is required'),
  body('questionText').trim().notEmpty().withMessage('Question text is required'),
  body('points').isInt({ min: 0 }).withMessage('Points must be at least 0'),
  body('difficulty').optional().isIn(['easy', 'medium', 'hard']),
  body('order').optional().isInt({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Check if exam exists and user owns it
    const exam = await Exam.findById(req.body.examId);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    if (exam.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to add questions to this exam' });
    }

    // Validate question based on type
    const questionData = { ...req.body };
    
    if (req.body.questionType === 'multiple-choice') {
      if (!req.body.options || req.body.options.length < 2) {
        return res.status(400).json({ message: 'Multiple choice questions must have at least 2 options' });
      }
      if (!req.body.correctAnswer && (!req.body.correctAnswers || req.body.correctAnswers.length === 0)) {
        return res.status(400).json({ message: 'Multiple choice questions must have correct answer(s)' });
      }
    }

    if (req.body.questionType === 'true-false') {
      if (!req.body.correctAnswer) {
        return res.status(400).json({ message: 'True/false questions must have correct answer' });
      }
    }

    // Set order if not provided
    if (!req.body.order) {
      const lastQuestion = await Question.findOne({ examId: req.body.examId }).sort({ order: -1 });
      questionData.order = lastQuestion ? lastQuestion.order + 1 : 1;
    }

    const question = new Question(questionData);
    await question.save();

    res.status(201).json(question);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/questions/:id
// @desc    Update question
// @access  Private/Teacher
router.put('/:id', [
  requireTeacher,
  requireOwnership('Question'),
  body('questionText').optional().trim().notEmpty(),
  body('points').optional().isInt({ min: 0 }),
  body('difficulty').optional().isIn(['easy', 'medium', 'hard']),
  body('order').optional().isInt({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    // Check if exam is in draft status
    const exam = await Exam.findById(question.examId);
    if (exam.status !== 'draft') {
      return res.status(400).json({ message: 'Can only update questions in draft exams' });
    }

    const updatedQuestion = await Question.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    res.json(updatedQuestion);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/questions/:id
// @desc    Delete question
// @access  Private/Teacher
router.delete('/:id', [requireTeacher, requireOwnership('Question')], async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    // Check if exam is in draft status
    const exam = await Exam.findById(question.examId);
    if (exam.status !== 'draft') {
      return res.status(400).json({ message: 'Can only delete questions in draft exams' });
    }

    await Question.findByIdAndDelete(req.params.id);

    // Reorder remaining questions
    const remainingQuestions = await Question.find({ examId: question.examId }).sort('order');
    for (let i = 0; i < remainingQuestions.length; i++) {
      if (remainingQuestions[i].order !== i + 1) {
        await Question.findByIdAndUpdate(remainingQuestions[i]._id, { order: i + 1 });
      }
    }

    res.json({ message: 'Question deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/questions/:id/reorder
// @desc    Reorder question
// @access  Private/Teacher
router.post('/:id/reorder', [requireTeacher, requireOwnership('Question')], async (req, res) => {
  try {
    const { newOrder } = req.body;
    if (typeof newOrder !== 'number' || newOrder < 1) {
      return res.status(400).json({ message: 'Valid new order is required' });
    }

    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    const oldOrder = question.order;
    const examId = question.examId;

    // Update other questions' order
    if (newOrder > oldOrder) {
      await Question.updateMany(
        { examId, order: { $gt: oldOrder, $lte: newOrder } },
        { $inc: { order: -1 } }
      );
    } else if (newOrder < oldOrder) {
      await Question.updateMany(
        { examId, order: { $gte: newOrder, $lt: oldOrder } },
        { $inc: { order: 1 } }
      );
    }

    // Update the target question
    question.order = newOrder;
    await question.save();

    res.json({ message: 'Question reordered successfully', question });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
