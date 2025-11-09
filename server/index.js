const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Trust proxy for proper IP detection
app.set('trust proxy', 1);

// CORS configuration - Must be before other middleware
// Only apply CORS in Express when NOT running in Lambda (Lambda handler will handle CORS)
if (!process.env.AWS_LAMBDA_FUNCTION_NAME) {
  const allowedOrigins = [
    process.env.CLIENT_URL || 'http://localhost:3000',
    process.env.FRONTEND_URL, // Add your S3/CloudFront URL here
    'http://localhost:3000',
    'http://localhost:5000',
    // Add your actual S3 website URL
    // 'http://your-bucket-name.s3-website-us-east-1.amazonaws.com',
    // Add your CloudFront URL if using
    // 'https://your-cloudfront-id.cloudfront.net'
  ];

  // Configure CORS with proper options (only for local development)
  app.use(cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) {
        return callback(null, true);
      }
      
      // In production, you might want to restrict this
      // For now, allow all origins to fix CORS issues
      // You can uncomment the check below to restrict to specific origins
      if (allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
        callback(null, true);
      } else {
        // In production, you can restrict to specific origins
        // For Lambda, allowing all for now - adjust as needed
        callback(null, true);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token', 'X-Requested-With'],
    exposedHeaders: ['x-auth-token'],
    maxAge: 86400 // 24 hours
  }));

  // Handle preflight requests explicitly
  app.options('*', cors());
}

// Security middleware - Configure helmet to not interfere with CORS
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginEmbedderPolicy: false
}));
app.use(compression());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Database connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/zexamdb', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected successfully');
  } catch (err) {
    console.error('MongoDB connection error:', err);
  }
};

// Only connect if not in Lambda (Lambda will reconnect on each invocation)
if (!process.env.AWS_LAMBDA_FUNCTION_NAME) {
  connectDB();
}

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/exams', require('./routes/exams'));
app.use('/api/questions', require('./routes/questions'));
app.use('/api/submissions', require('./routes/submissions'));
app.use('/api/analytics', require('./routes/analytics'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'ZExam API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Only listen if not in Lambda
if (!process.env.AWS_LAMBDA_FUNCTION_NAME) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`JWT_SECRET: ${process.env.JWT_SECRET ? 'SET' : 'NOT_SET'}`);
    console.log(`MONGODB_URI: ${process.env.MONGODB_URI ? 'SET' : 'NOT_SET'}`);
  });
}

// Export for Lambda
module.exports = app;