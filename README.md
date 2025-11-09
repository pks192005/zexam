# ZExam - Exam Management Application

A comprehensive, modern exam management system built with the MERN stack (MongoDB, Express.js, React, Node.js) and integrated with AWS Amplify for cloud services.

## 🚀 Features

### Core Functionality
- **User Management**: Role-based access control (Student, Teacher, Admin)
- **Exam Creation**: Rich exam builder with multiple question types
- **Question Management**: Support for various question formats
- **Exam Taking**: Secure, timed exam interface
- **Results & Analytics**: Comprehensive performance tracking
- **Real-time Updates**: Live notifications and updates

### Question Types Supported
- Multiple Choice (Single/Multiple answers)
- True/False
- Fill in the Blank
- Essay Questions
- Matching Questions
- Ordering Questions

### Security Features
- JWT-based authentication
- Role-based access control
- Rate limiting
- Input validation
- Secure file uploads
- Exam integrity protection

### User Experience
- Responsive design (mobile-first)
- Dark/Light theme support
- Real-time progress tracking
- Intuitive navigation
- Accessibility features

## 🛠️ Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **Express Validator** for input validation
- **Multer** for file uploads
- **Helmet** for security headers
- **Rate Limiting** for API protection

### Frontend
- **React 18** with Hooks
- **React Router** for navigation
- **React Query** for data fetching
- **React Hook Form** for forms
- **Tailwind CSS** for styling
- **Lucide React** for icons
- **Framer Motion** for animations

### Cloud Integration
- **AWS Amplify** for cloud services
- **AWS S3** for file storage
- **AWS Cognito** for authentication (optional)
- **AWS AppSync** for GraphQL (optional)

## 📋 Prerequisites

Before running this application, make sure you have:

- **Node.js** (v16 or higher)
- **MongoDB** (local installation or MongoDB Atlas)
- **npm** or **yarn** package manager
- **Git** for version control

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd zexam
```

### 2. Install Dependencies

```bash
# Install server dependencies
npm install

# Install client dependencies
cd client
npm install
cd ..
```

### 3. Environment Configuration

Create a `.env` file in the root directory:

```env
# Server Configuration
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/zexamdb

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# AWS Configuration (Optional)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_S3_BUCKET=your-exam-bucket-name
```

### 4. Start the Application

```bash
# Start both server and client (development)
npm run dev

# Or start them separately:
npm run server    # Backend server
npm run client    # Frontend client
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

## 🗄️ Database Setup

### MongoDB Local Installation

1. Install MongoDB Community Edition
2. Start MongoDB service
3. Create database: `zexamdb`

### MongoDB Atlas (Cloud)

1. Create account at [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create a new cluster
3. Get connection string
4. Update `MONGODB_URI` in `.env`

## ☁️ AWS Amplify Setup

### 1. Install AWS CLI

```bash
npm install -g @aws-amplify/cli
```

### 2. Configure AWS

```bash
aws configure
```

### 3. Initialize Amplify

```bash
cd client
amplify init
```

### 4. Add Services

```bash
# Add authentication
amplify add auth

# Add storage
amplify add storage

# Push changes
amplify push
```

## 👥 User Roles & Permissions

### Student
- View available exams
- Take exams
- View personal results
- Update profile

### Teacher
- Create and manage exams
- Add/edit questions
- View student results
- Manage exam schedules

### Admin
- All teacher permissions
- User management
- System analytics
- Global settings

## 📱 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - User logout

### Exams
- `GET /api/exams` - List exams
- `POST /api/exams` - Create exam
- `GET /api/exams/:id` - Get exam details
- `PUT /api/exams/:id` - Update exam
- `DELETE /api/exams/:id` - Delete exam

### Questions
- `GET /api/questions` - List questions
- `POST /api/questions` - Create question
- `PUT /api/questions/:id` - Update question
- `DELETE /api/questions/:id` - Delete question

### Analytics
- `GET /api/analytics/dashboard` - Dashboard statistics
- `GET /api/analytics/exam/:id` - Exam-specific analytics

## 🔧 Development

### Project Structure

```
zexam/
├── server/                 # Backend server
│   ├── models/            # Database models
│   ├── routes/            # API routes
│   ├── middleware/        # Custom middleware
│   └── index.js           # Server entry point
├── client/                # Frontend React app
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── contexts/      # React contexts
│   │   ├── hooks/         # Custom hooks
│   │   └── utils/         # Utility functions
│   └── package.json
├── package.json           # Root package.json
└── README.md
```

### Available Scripts

```bash
# Development
npm run dev              # Start both server and client
npm run server           # Start backend server only
npm run client           # Start frontend client only

# Production
npm run build            # Build client for production
npm start                # Start production server

# Installation
npm run install-all      # Install all dependencies
npm run install-server   # Install server dependencies
npm run install-client   # Install client dependencies
```

## 🧪 Testing

```bash
# Run client tests
cd client
npm test

# Run server tests (if configured)
npm run test:server
```

## 🚀 Deployment

### Heroku

1. Create Heroku app
2. Set environment variables
3. Deploy:

```bash
git push heroku main
```

### AWS

1. Build client: `npm run build`
2. Deploy to AWS S3 + CloudFront
3. Deploy backend to AWS Lambda or EC2

### Docker

```bash
# Build image
docker build -t zexam .

# Run container
docker run -p 5000:5000 zexam
```

## 🔒 Security Considerations

- Change default JWT secret
- Use HTTPS in production
- Implement proper CORS policies
- Regular security updates
- Input validation and sanitization
- Rate limiting implementation

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -am 'Add feature'`
4. Push branch: `git push origin feature-name`
5. Submit pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:

- Create an issue in the repository
- Check the documentation
- Review the code examples

## 🙏 Acknowledgments

- React team for the amazing framework
- Tailwind CSS for the utility-first CSS framework
- MongoDB team for the database
- AWS team for cloud services
- All contributors and maintainers

---

**Note**: This is a demo application. For production use, ensure proper security measures, environment configuration, and testing are implemented.
