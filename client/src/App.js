import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { Toaster } from 'react-hot-toast';
// import { Amplify } from 'aws-amplify';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import PublicRoute from './components/auth/PublicRoute';

// Layout Components
import Layout from './components/layout/Layout';
import Sidebar from './components/layout/Sidebar';

// Auth Components
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import ForgotPassword from './components/auth/ForgotPassword';

// Dashboard Components
import Dashboard from './components/dashboard/Dashboard';
import ExamList from './components/exams/ExamList';
import ExamCreate from './components/exams/ExamCreate';
import ExamEdit from './components/exams/ExamEdit';
import ExamView from './components/exams/ExamView';
import ExamTake from './components/exams/ExamTake';

// Question Components
import QuestionList from './components/questions/QuestionList';
import QuestionCreate from './components/questions/QuestionCreate';
import QuestionEdit from './components/questions/QuestionEdit';

// User Components
import Profile from './components/user/Profile';
import UserList from './components/user/UserList';
import UserEdit from './components/user/UserEdit';

// Analytics Components
import Analytics from './components/analytics/Analytics';
import ExamResults from './components/analytics/ExamResults';

// AWS Amplify Configuration
// import awsconfig from './aws-exports';

// Initialize Amplify
// Amplify.configure(awsconfig);

// Create React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Main App Component
function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        } />
        <Route path="/register" element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        } />
        <Route path="/forgot-password" element={
          <PublicRoute>
            <ForgotPassword />
          </PublicRoute>
        } />

        {/* Protected Routes */}
        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          
          {/* Exam Routes */}
          <Route path="exams">
            <Route index element={<ExamList />} />
            <Route path="create" element={<ExamCreate />} />
            <Route path=":id" element={<ExamView />} />
            <Route path=":id/edit" element={<ExamEdit />} />
            <Route path=":id/take" element={<ExamTake />} />
          </Route>

          {/* Question Routes */}
          <Route path="questions">
            <Route index element={<QuestionList />} />
            <Route path="create" element={<QuestionCreate />} />
            <Route path=":id/edit" element={<QuestionEdit />} />
          </Route>

          {/* User Routes */}
          <Route path="profile" element={<Profile />} />
          <Route path="users">
            <Route index element={<UserList />} />
            <Route path=":id/edit" element={<UserEdit />} />
          </Route>

          {/* Analytics Routes */}
          <Route path="analytics" element={<Analytics />} />
          <Route path="results" element={<ExamResults />} />
        </Route>

        {/* 404 Route */}
        <Route path="*" element={
          <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
            <div className="text-center">
              <h1 className="text-6xl font-bold text-gray-400">404</h1>
              <p className="text-xl text-gray-600 dark:text-gray-400 mt-4">
                Page not found
              </p>
              <button
                onClick={() => window.history.back()}
                className="mt-6 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Go Back
              </button>
            </div>
          </div>
        } />
      </Routes>
    </Router>
  );
}

// Root App Component
function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <AppContent />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                iconTheme: {
                  primary: '#10B981',
                  secondary: '#fff',
                },
              },
              error: {
                duration: 5000,
                iconTheme: {
                  primary: '#EF4444',
                  secondary: '#fff',
                },
              },
            }}
          />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
