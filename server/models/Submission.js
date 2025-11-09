const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  answers: [{
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    userAnswer: { type: mongoose.Schema.Types.Mixed }, // Can be string, array, or null
    isCorrect: { type: Boolean, default: false },
    score: { type: Number, default: 0 },
    maxScore: { type: Number, required: true },
    feedback: { type: String, default: '' }
  }],
  startTime: { type: Date, required: true },
  submittedAt: { type: Date, required: true },
  timeSpent: { type: Number, required: true }, // in seconds
  score: { type: Number, required: true, min: 0 },
  maxScore: { type: Number, required: true, min: 0 },
  correctAnswers: { type: Number, required: true, min: 0 },
  totalQuestions: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['passed', 'failed'], required: true },
  isGraded: { type: Boolean, default: false },
  feedback: { type: String, default: '' },
  gradedAt: { type: Date },
  gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  metadata: {
    ipAddress: { type: String },
    userAgent: { type: String },
    browser: { type: String },
    os: { type: String },
    device: { type: String }
  }
}, { timestamps: true });

// Indexes for better query performance
submissionSchema.index({ examId: 1, userId: 1 }, { unique: true });
submissionSchema.index({ userId: 1, submittedAt: -1 });
submissionSchema.index({ examId: 1, submittedAt: -1 });
submissionSchema.index({ status: 1, submittedAt: -1 });

// Virtual for percentage score
submissionSchema.virtual('percentageScore').get(function() {
  if (this.maxScore === 0) return 0;
  return Math.round((this.score / this.maxScore) * 100);
});

// Virtual for time spent in minutes
submissionSchema.virtual('timeSpentMinutes').get(function() {
  return Math.round(this.timeSpent / 60 * 100) / 100;
});

// Method to check if submission is on time
submissionSchema.methods.isOnTime = function() {
  const exam = this.examId;
  if (!exam || !exam.schedule || !exam.schedule.endDate) return true;
  
  return this.submittedAt <= exam.schedule.endDate;
};

// Method to get submission summary
submissionSchema.methods.getSummary = function() {
  return {
    id: this._id,
    examId: this.examId,
    userId: this.userId,
    score: this.score,
    maxScore: this.maxScore,
    percentageScore: this.percentageScore,
    status: this.status,
    correctAnswers: this.correctAnswers,
    totalQuestions: this.totalQuestions,
    timeSpent: this.timeSpentMinutes,
    submittedAt: this.submittedAt,
    isGraded: this.isGraded
  };
};

// Pre-save middleware to calculate score if not provided
submissionSchema.pre('save', function(next) {
  if (this.isModified('answers') && !this.isModified('score')) {
    this.score = this.answers.reduce((sum, answer) => sum + answer.score, 0);
    this.correctAnswers = this.answers.filter(answer => answer.isCorrect).length;
  }
  next();
});

module.exports = mongoose.model('Submission', submissionSchema);
