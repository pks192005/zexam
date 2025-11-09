const express = require('express');
const { body, validationResult } = require('express-validator');
const Submission = require('../models/Submission');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const auth = require('../middleware/auth');
const { requireTeacher, requireOwnership } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/submissions
// @desc    Get all submissions with filtering and pagination
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, examId, userId, status, search } = req.query;
    
    const query = {};
    if (examId) query.examId = examId;
    if (userId) query.userId = userId;
    if (status) query.status = status;

    // Teachers can only see submissions from their own exams
    if (req.user.role === 'teacher') {
      const examIds = await Exam.find({ createdBy: req.user.id }).distinct('_id');
      query.examId = { $in: examIds };
    }

    // Students can only see their own submissions
    if (req.user.role === 'student') {
      query.userId = req.user.id;
    }

    const submissions = await Submission.find(query)
      .populate('examId', 'title subject')
      .populate('userId', 'firstName lastName username')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ submittedAt: -1 });

    const total = await Submission.countDocuments(query);

    res.json({
      submissions,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/submissions/:id
// @desc    Get submission by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id)
      .populate('examId', 'title subject createdBy')
      .populate('userId', 'firstName lastName username');

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Check access permissions
    if (req.user.role === 'student' && submission.userId._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to view this submission' });
    }

    if (req.user.role === 'teacher') {
      const exam = await Exam.findById(submission.examId._id);
      if (exam.createdBy.toString() !== req.user.id) {
        return res.status(403).json({ message: 'Not authorized to view this submission' });
      }
    }

    res.json(submission);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/submissions
// @desc    Submit an exam
// @access  Private
router.post('/', [
  auth,
  body('examId').isMongoId().withMessage('Valid exam ID is required'),
  body('answers').isArray().withMessage('Answers must be an array'),
  body('startTime').isISO8601().withMessage('Valid start time is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { examId, answers, startTime } = req.body;

    // Check if exam exists and is active
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    if (exam.status !== 'active') {
      return res.status(400).json({ message: 'Exam is not currently active' });
    }

    // Check if user has access to this exam
    if (!exam.canUserAccess(req.user.id, req.user.role)) {
      return res.status(403).json({ message: 'Access denied to this exam' });
    }

    // Check if user has already submitted this exam
    const existingSubmission = await Submission.findOne({
      examId,
      userId: req.user.id
    });

    if (existingSubmission) {
      return res.status(400).json({ message: 'You have already submitted this exam' });
    }

    // Calculate score
    const questions = await Question.find({ examId, isActive: true }).sort('order');
    let totalScore = 0;
    let correctAnswers = 0;
    const gradedAnswers = [];

    for (const question of questions) {
      const userAnswer = answers.find(a => a.questionId === question._id.toString());
      let isCorrect = false;
      let score = 0;

      if (userAnswer) {
        if (question.questionType === 'multiple-choice') {
          if (question.correctAnswers && question.correctAnswers.length > 0) {
            // Multiple correct answers
            const userSelected = Array.isArray(userAnswer.answer) ? userAnswer.answer : [userAnswer.answer];
            const correct = question.correctAnswers;
            isCorrect = userSelected.length === correct.length && 
                       userSelected.every(a => correct.includes(a));
          } else {
            // Single correct answer
            isCorrect = userAnswer.answer === question.correctAnswer;
          }
        } else if (question.questionType === 'true-false') {
          isCorrect = userAnswer.answer === question.correctAnswer;
        } else if (question.questionType === 'fill-blank') {
          isCorrect = userAnswer.answer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim();
        }
        // Essay and matching questions need manual grading

        if (isCorrect) {
          score = question.points;
          correctAnswers++;
        }
        totalScore += score;
      }

      gradedAnswers.push({
        questionId: question._id,
        userAnswer: userAnswer ? userAnswer.answer : null,
        isCorrect,
        score,
        maxScore: question.points
      });
    }

    // Determine status
    const status = totalScore >= exam.passingScore ? 'passed' : 'failed';

    // Create submission
    const submission = new Submission({
      examId,
      userId: req.user.id,
      answers: gradedAnswers,
      startTime: new Date(startTime),
      submittedAt: new Date(),
      timeSpent: Math.floor((new Date() - new Date(startTime)) / 1000), // in seconds
      score: totalScore,
      maxScore: exam.totalPoints,
      correctAnswers,
      totalQuestions: questions.length,
      status,
      isGraded: true
    });

    await submission.save();

    res.status(201).json(submission);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/submissions/:id/grade
// @desc    Grade a submission (for essay/matching questions)
// @access  Private/Teacher
router.put('/:id/grade', [
  requireTeacher,
  body('grades').isArray().withMessage('Grades must be an array'),
  body('feedback').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Check if teacher owns the exam
    const exam = await Exam.findById(submission.examId);
    if (exam.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to grade this submission' });
    }

    const { grades, feedback } = req.body;
    let totalScore = submission.score;
    let correctAnswers = submission.correctAnswers;

    // Update grades for essay/matching questions
    for (const grade of grades) {
      const answerIndex = submission.answers.findIndex(a => a.questionId.toString() === grade.questionId);
      if (answerIndex !== -1) {
        const oldScore = submission.answers[answerIndex].score;
        const newScore = grade.score;
        
        submission.answers[answerIndex].score = newScore;
        submission.answers[answerIndex].feedback = grade.feedback;
        submission.answers[answerIndex].isCorrect = newScore > 0;
        
        totalScore = totalScore - oldScore + newScore;
        if (newScore > 0 && oldScore === 0) {
          correctAnswers++;
        } else if (newScore === 0 && oldScore > 0) {
          correctAnswers--;
        }
      }
    }

    // Update submission
    submission.score = totalScore;
    submission.correctAnswers = correctAnswers;
    submission.status = totalScore >= exam.passingScore ? 'passed' : 'failed';
    submission.feedback = feedback;
    submission.gradedAt = new Date();
    submission.gradedBy = req.user.id;

    await submission.save();

    res.json(submission);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/submissions/:id
// @desc    Delete submission (admin only)
// @access  Private/Admin
router.delete('/:id', [auth, requireOwnership('Submission')], async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    await Submission.findByIdAndDelete(req.params.id);
    res.json({ message: 'Submission deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
