import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import { 
  BookOpen, 
  Users, 
  FileText, 
  BarChart3, 
  Plus, 
  Clock, 
  TrendingUp,
  Calendar,
  Award,
  Target
} from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { API_URL } from '../../utils/api';

// Configure axios base URL for this component (in case it's not already set)
if (!axios.defaults.baseURL) {
  axios.defaults.baseURL = API_URL;
}

const Dashboard = () => {
  const { user, isTeacher, isAdmin } = useAuth();
  const { theme } = useTheme();

  // Fetch dashboard data
  const { data: dashboardData, isLoading } = useQuery('dashboard', async () => {
    const response = await axios.get('/api/analytics/dashboard');
    return response.data;
  });

  // Fetch recent exams
  const { data: recentExams } = useQuery('recentExams', async () => {
    const response = await axios.get('/api/exams?limit=5&status=active');
    return response.data;
  });

  // Stats cards data
  const statsCards = [
    {
      title: 'Total Exams',
      value: dashboardData?.totalExams || 0,
      icon: BookOpen,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50 dark:bg-blue-900/20'
    },
    {
      title: 'Active Students',
      value: dashboardData?.activeStudents || 0,
      icon: Users,
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50 dark:bg-green-900/20'
    },
    {
      title: 'Questions Created',
      value: dashboardData?.totalQuestions || 0,
      icon: FileText,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50 dark:bg-purple-900/20'
    },
    {
      title: 'Pass Rate',
      value: `${dashboardData?.passRate || 0}%`,
      icon: TrendingUp,
      color: 'from-orange-500 to-orange-600',
      bgColor: 'bg-orange-50 dark:bg-orange-900/20'
    }
  ];

  // Quick actions based on user role
  const quickActions = [
    ...(isTeacher || isAdmin ? [
      {
        title: 'Create Exam',
        description: 'Design a new exam with questions',
        icon: Plus,
        link: '/exams/create',
        color: 'from-blue-500 to-blue-600'
      },
      {
        title: 'Add Questions',
        description: 'Create new questions for exams',
        icon: FileText,
        link: '/questions/create',
        color: 'from-green-500 to-green-600'
      }
    ] : []),
    {
      title: 'Take Exam',
      description: 'Start an available exam',
      icon: BookOpen,
      link: '/exams',
      color: 'from-purple-500 to-purple-600'
    },
    {
      title: 'View Results',
      description: 'Check your exam performance',
      icon: BarChart3,
      link: '/results',
      color: 'from-orange-500 to-orange-600'
    }
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">
              Welcome back, {user?.firstName}!
            </h1>
            <p className="text-blue-100 mt-1">
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </p>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <span className="text-3xl font-bold">{user?.firstName?.charAt(0)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((stat, index) => (
          <div
            key={index}
            className={`${stat.bgColor} rounded-xl p-6 border border-gray-200 dark:border-gray-700`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  {stat.title}
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {stat.value}
                </p>
              </div>
              <div className={`p-3 rounded-lg bg-gradient-to-r ${stat.color}`}>
                <stat.icon className="h-6 w-6 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions and Recent Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Quick Actions
          </h2>
          <div className="space-y-3">
            {quickActions.map((action, index) => (
              <Link
                key={index}
                to={action.link}
                className="flex items-center p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 transition-all duration-200 hover:shadow-sm"
              >
                <div className={`p-2 rounded-lg bg-gradient-to-r ${action.color} mr-3`}>
                  <action.icon className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900 dark:text-white">
                    {action.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {action.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Exams */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Recent Exams
          </h2>
          <div className="space-y-3">
            {recentExams?.exams?.length > 0 ? (
              recentExams.exams.map((exam) => (
                <div
                  key={exam._id}
                  className="flex items-center p-3 rounded-lg border border-gray-200 dark:border-gray-700"
                >
                  <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/20 mr-3">
                    <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900 dark:text-white">
                      {exam.title}
                    </h3>
                    <div className="flex items-center text-sm text-gray-600 dark:text-gray-400 mt-1">
                      <Clock className="h-4 w-4 mr-1" />
                      {exam.duration} min
                      <span className="mx-2">•</span>
                      <Target className="h-4 w-4 mr-1" />
                      {exam.totalPoints} pts
                    </div>
                  </div>
                  <Link
                    to={`/exams/${exam._id}`}
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-medium"
                  >
                    View
                  </Link>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No recent exams available</p>
              </div>
            )}
          </div>
          <div className="mt-4">
            <Link
              to="/exams"
              className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-medium"
            >
              View all exams →
            </Link>
          </div>
        </div>
      </div>

      {/* Performance Overview */}
      {(isTeacher || isAdmin) && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Performance Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <Award className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {dashboardData?.averageScore || 0}%
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Average Score</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <Calendar className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {dashboardData?.examsThisMonth || 0}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Exams This Month</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <Users className="h-8 w-8 text-purple-600 dark:text-purple-400" />
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {dashboardData?.totalSubmissions || 0}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Submissions</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
