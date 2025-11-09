const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  examId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exam',
    required: true
  },
  questionType: {
    type: String,
    enum: ['multiple-choice', 'true-false', 'fill-blank', 'essay', 'matching', 'ordering'],
    required: true
  },
  questionText: {
    type: String,
    required: true,
    trim: true
  },
  questionImage: {
    type: String, // URL to image stored in AWS S3
    default: ''
  },
  options: [{
    text: {
      type: String,
      required: true,
      trim: true
    },
    isCorrect: {
      type: Boolean,
      default: false
    },
    points: {
      type: Number,
      default: 0
    },
    explanation: {
      type: String,
      trim: true,
      default: ''
    }
  }],
  correctAnswer: {
    type: String,
    trim: true,
    default: ''
  },
  correctAnswers: [{
    type: String,
    trim: true
  }],
  points: {
    type: Number,
    required: true,
    min: 0
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  category: {
    type: String,
    trim: true,
    default: ''
  },
  tags: [{
    type: String,
    trim: true
  }],
  explanation: {
    type: String,
    trim: true,
    default: ''
  },
  hints: [{
    type: String,
    trim: true
  }],
  timeLimit: {
    type: Number, // in seconds, 0 means no limit
    default: 0,
    min: 0
  },
  metadata: {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    version: {
      type: String,
      default: '1.0.0'
    },
    source: {
      type: String,
      trim: true,
      default: ''
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  order: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes for better query performance
questionSchema.index({ examId: 1, order: 1 });
questionSchema.index({ questionType: 1, difficulty: 1 });
questionSchema.index({ category: 1, tags: 1 });
questionSchema.index({ 'metadata.createdBy': 1 });

// Virtual for checking if question has image
questionSchema.virtual('hasImage').get(function() {
  return this.questionImage && this.questionImage.length > 0;
});

// Virtual for getting correct options count
questionSchema.virtual('correctOptionsCount').get(function() {
  if (this.questionType === 'multiple-choice') {
    return this.options.filter(option => option.isCorrect).length;
  }
  return 0;
});

// Method to validate question based on type
questionSchema.methods.validateQuestion = function() {
  const errors = [];
  
  if (this.questionType === 'multiple-choice') {
    if (!this.options || this.options.length < 2) {
      errors.push('Multiple choice questions must have at least 2 options');
    }
    if (!this.options.some(option => option.isCorrect)) {
      errors.push('Multiple choice questions must have at least one correct option');
    }
  }
  
  if (this.questionType === 'true-false') {
    if (!this.correctAnswer || !['true', 'false'].includes(this.correctAnswer.toLowerCase())) {
      errors.push('True-false questions must have a valid correct answer');
    }
  }
  
  if (this.points <= 0) {
    errors.push('Question must have positive points');
  }
  
  return errors;
};

// Method to get question preview
questionSchema.methods.getPreview = function() {
  return {
    id: this._id,
    questionType: this.questionType,
    questionText: this.questionText.substring(0, 100) + (this.questionText.length > 100 ? '...' : ''),
    points: this.points,
    difficulty: this.difficulty,
    category: this.category,
    hasImage: this.hasImage
  };
};

// Pre-save middleware to validate question
questionSchema.pre('save', function(next) {
  const errors = this.validateQuestion();
  if (errors.length > 0) {
    return next(new Error(errors.join(', ')));
  }
  next();
});

module.exports = mongoose.model('Question', questionSchema);
