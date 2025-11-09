const express = require('express');
const Submission = require('../models/Submission');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { requireTeacher, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/analytics/dashboard
// @desc    Get dashboard analytics
// @access  Private
router.get('/dashboard', auth, async (req, res) => {
  try {
    let query = {};
    
    // Teachers can only see analytics for their own exams
    if (req.user.role === 'teacher') {
      const examIds = await Exam.find({ createdBy: req.user.id }).distinct('_id');
      query.examId = { $in: examIds };
    }

    // Students can only see their own analytics
    if (req.user.role === 'student') {
      query.userId = req.user.id;
    }

    const [
      totalSubmissions,
      passedSubmissions,
      totalExams,
      totalQuestions,
      averageScore,
      recentSubmissions
    ] = await Promise.all([
      Submission.countDocuments(query),
      Submission.countDocuments({ ...query, status: 'passed' }),
      req.user.role === 'teacher' ? Exam.countDocuments({ createdBy: req.user.id }) : 
      req.user.role === 'student' ? Exam.countDocuments({ status: { $in: ['published', 'active'] } }) :
      Exam.countDocuments(),
      req.user.role === 'teacher' ? Question.countDocuments({ examId: { $in: await Exam.find({ createdBy: req.user.id }).distinct('_id') } }) :
      Question.countDocuments(),
      Submission.aggregate([
        { $match: query },
        { $group: { _id: null, avgScore: { $avg: '$score' } } }
      ]),
      Submission.find(query)
        .populate('examId', 'title subject')
        .populate('userId', 'firstName lastName')
        .sort({ submittedAt: -1 })
        .limit(5)
    ]);

    const avgScore = averageScore.length > 0 ? Math.round(averageScore[0].avgScore * 100) / 100 : 0;
    const passRate = totalSubmissions > 0 ? Math.round((passedSubmissions / totalSubmissions) * 100) : 0;

    res.json({
      totalSubmissions,
      passedSubmissions,
      totalExams,
      totalQuestions,
      averageScore: avgScore,
      passRate,
      recentSubmissions
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/analytics/exam/:id
// @desc    Get analytics for a specific exam
// @access  Private
router.get('/exam/:id', auth, async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    // Check access permissions
    if (req.user.role === 'teacher' && exam.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to view this exam analytics' });
    }

    if (req.user.role === 'student' && !exam.canUserAccess(req.user.id, req.user.role)) {
      return res.status(403).json({ message: 'Access denied to this exam' });
    }

    const submissions = await Submission.find({ examId: req.params.id })
      .populate('userId', 'firstName lastName username');

    if (submissions.length === 0) {
      return res.json({
        exam,
        submissions: [],
        statistics: {
          totalSubmissions: 0,
          averageScore: 0,
          passRate: 0,
          timeStats: { average: 0, min: 0, max: 0 }
        }
      });
    }

    // Calculate statistics
    const totalSubmissions = submissions.length;
    const passedSubmissions = submissions.filter(s => s.status === 'passed').length;
    const averageScore = submissions.reduce((sum, s) => sum + s.score, 0) / totalSubmissions;
    const passRate = (passedSubmissions / totalSubmissions) * 100;

    const timeStats = {
      average: Math.round(submissions.reduce((sum, s) => sum + s.timeSpent, 0) / totalSubmissions),
      min: Math.min(...submissions.map(s => s.timeSpent)),
      max: Math.max(...submissions.map(s => s.timeSpent))
    };

    // Score distribution
    const scoreRanges = [
      { range: '0-20%', count: 0, min: 0, max: exam.totalPoints * 0.2 },
      { range: '21-40%', count: 0, min: exam.totalPoints * 0.2 + 1, max: exam.totalPoints * 0.4 },
      { range: '41-60%', count: 0, min: exam.totalPoints * 0.4 + 1, max: exam.totalPoints * 0.6 },
      { range: '61-80%', count: 0, min: exam.totalPoints * 0.6 + 1, max: exam.totalPoints * 0.8 },
      { range: '81-100%', count: 0, min: exam.totalPoints * 0.8 + 1, max: exam.totalPoints }
    ];

    submissions.forEach(submission => {
      for (const range of scoreRanges) {
        if (submission.score >= range.min && submission.score <= range.max) {
          range.count++;
          break;
        }
      }
    });

    res.json({
      exam,
      submissions,
      statistics: {
        totalSubmissions,
        averageScore: Math.round(averageScore * 100) / 100,
        passRate: Math.round(passRate * 100) / 100,
        timeStats,
        scoreDistribution: scoreRanges
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/analytics/user/:id
// @desc    Get analytics for a specific user
// @access  Private
router.get('/user/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check access permissions
    if (req.user.role === 'student' && req.user.id !== req.params.id) {
      return res.status(403).json({ message: 'Not authorized to view other users analytics' });
    }

    if (req.user.role === 'teacher') {
      // Teachers can only see analytics for students who took their exams
      const examIds = await Exam.find({ createdBy: req.user.id }).distinct('_id');
      const submissions = await Submission.find({ 
        userId: req.params.id, 
        examId: { $in: examIds } 
      }).populate('examId', 'title subject');

      if (submissions.length === 0) {
        return res.json({
          user,
          submissions: [],
          statistics: {
            totalExams: 0,
            averageScore: 0,
            passRate: 0,
            totalTime: 0
          }
        });
      }

      const totalExams = submissions.length;
      const passedExams = submissions.filter(s => s.status === 'passed').length;
      const averageScore = submissions.reduce((sum, s) => sum + s.score, 0) / totalExams;
      const passRate = (passedExams / totalExams) * 100;
      const totalTime = submissions.reduce((sum, s) => sum + s.timeSpent, 0);

      res.json({
        user,
        submissions,
        statistics: {
          totalExams,
          averageScore: Math.round(averageScore * 100) / 100,
          passRate: Math.round(passRate * 100) / 100,
          totalTime
        }
      });
    } else {
      // Admin can see all user analytics
      const submissions = await Submission.find({ userId: req.params.id })
        .populate('examId', 'title subject');

      const totalExams = submissions.length;
      const passedExams = submissions.filter(s => s.status === 'passed').length;
      const averageScore = submissions.reduce((sum, s) => sum + s.score, 0) / totalExams;
      const passRate = totalExams > 0 ? (passedExams / totalExams) * 100 : 0;
      const totalTime = submissions.reduce((sum, s) => sum + s.timeSpent, 0);

      res.json({
        user,
        submissions,
        statistics: {
          totalExams,
          averageScore: Math.round(averageScore * 100) / 100,
          passRate: Math.round(passRate * 100) / 100,
          totalTime
        }
      });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/analytics/performance
// @desc    Get performance analytics over time
// @access  Private
router.get('/performance', auth, async (req, res) => {
  try {
    const { period = 'month', examId } = req.query;
    let query = {};
    
    if (examId) {
      query.examId = examId;
    }

    // Teachers can only see analytics for their own exams
    if (req.user.role === 'teacher') {
      const examIds = await Exam.find({ createdBy: req.user.id }).distinct('_id');
      query.examId = { $in: examIds };
    }

    // Students can only see their own analytics
    if (req.user.role === 'student') {
      query.userId = req.user.id;
    }

    let groupBy;
    let dateFormat;

    switch (period) {
      case 'day':
        groupBy = { $dateToString: { format: '%Y-%m-%d', date: '$submittedAt' } };
        dateFormat = '%Y-%m-%d';
        break;
      case 'week':
        groupBy = { $dateToString: { format: '%Y-W%U', date: '$submittedAt' } };
        dateFormat = '%Y-W%U';
        break;
      case 'month':
      default:
        groupBy = { $dateToString: { format: '%Y-%m', date: '$submittedAt' } };
        dateFormat = '%Y-%m';
        break;
    }

    const performanceData = await Submission.aggregate([
      { $match: query },
      {
        $group: {
          _id: groupBy,
          submissions: { $sum: 1 },
          averageScore: { $avg: '$score' },
          passRate: { $avg: { $cond: [{ $eq: ['$status', 'passed'] }, 1, 0] } }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      period,
      data: performanceData.map(item => ({
        period: item._id,
        submissions: item.submissions,
        averageScore: Math.round(item.averageScore * 100) / 100,
        passRate: Math.round(item.passRate * 100 * 100) / 100
      }))
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
