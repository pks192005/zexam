const mongoose = require('mongoose');

const examSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  duration: {
    type: Number, // in minutes
    required: true,
    min: 1,
    max: 480 // 8 hours max
  },
  totalQuestions: {
    type: Number,
    required: true,
    min: 1
  },
  totalPoints: {
    type: Number,
    required: true,
    min: 1
  },
  passingScore: {
    type: Number,
    required: true,
    min: 0
  },
  instructions: {
    type: String,
    trim: true,
    maxlength: 2000
  },
  settings: {
    shuffleQuestions: {
      type: Boolean,
      default: true
    },
    shuffleOptions: {
      type: Boolean,
      default: true
    },
    allowReview: {
      type: Boolean,
      default: true
    },
    showResults: {
      type: Boolean,
      default: true
    },
    timeLimit: {
      type: Boolean,
      default: true
    },
    allowMultipleAttempts: {
      type: Boolean,
      default: false
    },
    maxAttempts: {
      type: Number,
      default: 1
    }
  },
  schedule: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    timeZone: {
      type: String,
      default: 'UTC'
    }
  },
  access: {
    isPublic: {
      type: Boolean,
      default: false
    },
    allowedUsers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    allowedGroups: [{
      type: String
    }],
    requireApproval: {
      type: Boolean,
      default: false
    }
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'active', 'completed', 'archived'],
    default: 'draft'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  metadata: {
    version: {
      type: String,
      default: '1.0.0'
    },
    lastModified: {
      type: Date,
      default: Date.now
    }
  }
}, {
  timestamps: true
});

// Indexes for better query performance
examSchema.index({ subject: 1, category: 1 });
examSchema.index({ status: 1, 'schedule.startDate': 1 });
examSchema.index({ createdBy: 1, status: 1 });
examSchema.index({ tags: 1 });

// Virtual for exam duration in hours
examSchema.virtual('durationHours').get(function() {
  return (this.duration / 60).toFixed(2);
});

// Virtual for checking if exam is currently active
examSchema.virtual('isActive').get(function() {
  const now = new Date();
  return this.status === 'active' && 
         now >= this.schedule.startDate && 
         now <= this.schedule.endDate;
});

// Method to check if user can access exam
examSchema.methods.canUserAccess = function(userId, userRole) {
  if (this.access.isPublic) return true;
  if (userRole === 'admin') return true;
  if (this.access.allowedUsers.includes(userId)) return true;
  return false;
};

// Method to get exam summary
examSchema.methods.getSummary = function() {
  return {
    id: this._id,
    title: this.title,
    subject: this.subject,
    category: this.category,
    difficulty: this.difficulty,
    duration: this.duration,
    totalQuestions: this.totalQuestions,
    totalPoints: this.totalPoints,
    status: this.status,
    isActive: this.isActive,
    startDate: this.schedule.startDate,
    endDate: this.schedule.endDate
  };
};

module.exports = mongoose.model('Exam', examSchema);
