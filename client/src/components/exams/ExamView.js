import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Edit, 
  Trash2, 
  Calendar, 
  Clock, 
  BookOpen, 
  Users, 
  Settings,
  CheckCircle,
  XCircle,
  AlertCircle,
  Target,
  FileText,
  Play,
  Upload
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { getApiUrl } from '../../utils/api';

const ExamView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchExamDetails();
    fetchQuestions();
  }, [id]);

  const fetchExamDetails = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        toast.error('Authentication required. Please log in.');
        navigate('/login');
        return;
      }

      const response = await fetch(getApiUrl(`/api/exams/${id}`), {
        headers: {
          'x-auth-token': token,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        
        if (response.status === 404) {
          toast.error(errorData.message || 'Exam not found');
          navigate('/exams');
          return;
        }
        
        if (response.status === 403) {
          toast.error(errorData.message || 'Access denied to this exam');
          navigate('/exams');
          return;
        }

        throw new Error(errorData.message || 'Failed to fetch exam');
      }

      const data = await response.json();
      setExam(data);
    } catch (error) {
      console.error('Fetch exam error:', error);
      toast.error(error.message || 'Failed to fetch exam details');
      // Don't navigate away immediately, let user see the error
    } finally {
      setIsLoading(false);
    }
  };

  const fetchQuestions = async () => {
    try {
      const response = await fetch(getApiUrl(`/api/questions?examId=${id}`), {
        headers: {
          'x-auth-token': localStorage.getItem('token') || ''
        }
      });

      if (response.ok) {
        const data = await response.json();
        setQuestions(data.questions || data || []);
      }
    } catch (error) {
      console.error('Failed to fetch questions:', error);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this exam? This action cannot be undone.')) {
      return;
    }

    setIsDeleting(true);
    try {
      const response = await fetch(getApiUrl(`/api/exams/${id}`), {
        method: 'DELETE',
        headers: {
          'x-auth-token': localStorage.getItem('token') || ''
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete exam');
      }

      toast.success('Exam deleted successfully');
      navigate('/exams');
    } catch (error) {
      toast.error(error.message || 'Failed to delete exam');
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePublish = async () => {
    try {
      const response = await fetch(getApiUrl(`/api/exams/${id}/publish`), {
        method: 'POST',
        headers: {
          'x-auth-token': localStorage.getItem('token') || '',
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to publish exam');
      }

      toast.success('Exam published successfully');
      fetchExamDetails();
    } catch (error) {
      toast.error(error.message || 'Failed to publish exam');
    }
  };

  const handleActivate = async () => {
    try {
      const response = await fetch(getApiUrl(`/api/exams/${id}/activate`), {
        method: 'POST',
        headers: {
          'x-auth-token': localStorage.getItem('token') || '',
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to activate exam');
      }

      toast.success('Exam activated successfully');
      fetchExamDetails();
    } catch (error) {
      toast.error(error.message || 'Failed to activate exam');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'published':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      case 'draft':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'completed':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
      case 'archived':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      return format(date, 'PPpp');
    } catch (error) {
      return dateString;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-300 dark:bg-gray-600 rounded w-1/3"></div>
            <div className="h-64 bg-gray-300 dark:bg-gray-600 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <AlertCircle className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
              Exam not found
            </h3>
            <Link
              to="/exams"
              className="mt-6 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Exams
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const canEdit = user?.role === 'teacher' || user?.role === 'admin' || exam.createdBy?._id === user?._id;
  const canDelete = user?.role === 'admin' || (canEdit && exam.status === 'draft');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <Link
            to="/exams"
            className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Exams
          </Link>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  {exam.title}
                </h1>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(exam.status)}`}>
                  {exam.status ? exam.status.charAt(0).toUpperCase() + exam.status.slice(1) : 'Draft'}
                </span>
              </div>
              <p className="text-gray-600 dark:text-gray-400">
                {exam.description || 'No description provided'}
              </p>
            </div>
            {canEdit && (
              <div className="mt-4 sm:mt-0 flex items-center space-x-2">
                {exam.status === 'draft' && (
                  <>
                    <button
                      onClick={handlePublish}
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Publish
                    </button>
                    {exam.status !== 'active' && (
                      <button
                        onClick={handleActivate}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                      >
                        <Play className="h-4 w-4 mr-2" />
                        Activate
                      </button>
                    )}
                  </>
                )}
                <Link
                  to={`/exams/${id}/edit`}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Link>
                {canDelete && (
                  <button
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    {isDeleting ? 'Deleting...' : 'Delete'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Exam Details */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Exam Details
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-1">
                    <FileText className="h-4 w-4 mr-2" />
                    Subject
                  </div>
                  <p className="text-gray-900 dark:text-white font-medium">{exam.subject}</p>
                </div>
                <div>
                  <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-1">
                    <BookOpen className="h-4 w-4 mr-2" />
                    Category
                  </div>
                  <p className="text-gray-900 dark:text-white font-medium">{exam.category}</p>
                </div>
                <div>
                  <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-1">
                    <Clock className="h-4 w-4 mr-2" />
                    Duration
                  </div>
                  <p className="text-gray-900 dark:text-white font-medium">{exam.duration} minutes</p>
                </div>
                <div>
                  <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-1">
                    <Target className="h-4 w-4 mr-2" />
                    Passing Score
                  </div>
                  <p className="text-gray-900 dark:text-white font-medium">{exam.passingScore} points</p>
                </div>
                <div>
                  <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-1">
                    <BookOpen className="h-4 w-4 mr-2" />
                    Total Questions
                  </div>
                  <p className="text-gray-900 dark:text-white font-medium">{exam.totalQuestions || questions.length}</p>
                </div>
                <div>
                  <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-1">
                    <Target className="h-4 w-4 mr-2" />
                    Total Points
                  </div>
                  <p className="text-gray-900 dark:text-white font-medium">{exam.totalPoints} points</p>
                </div>
                {exam.difficulty && (
                  <div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-1">
                      <AlertCircle className="h-4 w-4 mr-2" />
                      Difficulty
                    </div>
                    <p className="text-gray-900 dark:text-white font-medium capitalize">{exam.difficulty}</p>
                  </div>
                )}
                <div>
                  <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-1">
                    <Users className="h-4 w-4 mr-2" />
                    Created By
                  </div>
                  <p className="text-gray-900 dark:text-white font-medium">
                    {exam.createdBy?.firstName} {exam.createdBy?.lastName || exam.createdBy?.username}
                  </p>
                </div>
              </div>
            </div>

            {/* Schedule */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
                Schedule
              </h2>
              <div className="space-y-3">
                <div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Start Date</div>
                  <p className="text-gray-900 dark:text-white font-medium">
                    {formatDate(exam.schedule?.startDate)}
                  </p>
                </div>
                <div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">End Date</div>
                  <p className="text-gray-900 dark:text-white font-medium">
                    {formatDate(exam.schedule?.endDate)}
                  </p>
                </div>
                {exam.schedule?.timeZone && (
                  <div>
                    <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Time Zone</div>
                    <p className="text-gray-900 dark:text-white font-medium">{exam.schedule.timeZone}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Questions */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  Questions ({questions.length})
                </h2>
                {canEdit && (
                  <Link
                    to={`/questions/create?examId=${id}`}
                    className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
                  >
                    Add Question
                  </Link>
                )}
              </div>
              {questions.length === 0 ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No questions added yet</p>
                  {canEdit && (
                    <Link
                      to={`/questions/create?examId=${id}`}
                      className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                    >
                      Add First Question
                    </Link>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  {questions.map((question, index) => (
                    <div key={question._id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <span className="flex items-center justify-center w-8 h-8 bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-full font-medium text-sm">
                            {index + 1}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400 capitalize px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                            {question.questionType?.replace('-', ' ')}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {question.points} point{question.points !== 1 ? 's' : ''}
                          </span>
                        </div>
                        {canEdit && (
                          <Link
                            to={`/questions/${question._id}/edit`}
                            className="text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
                            title="Edit question"
                          >
                            <Edit className="h-4 w-4" />
                          </Link>
                        )}
                      </div>
                      <p className="text-gray-900 dark:text-white font-medium mb-3">
                        {question.questionText}
                      </p>
                      
                      {/* Options for Multiple Choice */}
                      {question.questionType === 'multiple-choice' && question.options && question.options.length > 0 && (
                        <div className="space-y-2 mb-3">
                          {question.options.map((option, optIndex) => (
                            <div
                              key={optIndex}
                              className={`flex items-center space-x-2 p-2 rounded ${
                                option.isCorrect
                                  ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                                  : 'bg-gray-50 dark:bg-gray-700/50'
                              }`}
                            >
                              <span className="text-sm font-medium text-gray-500 dark:text-gray-400 w-6">
                                {String.fromCharCode(65 + optIndex)}.
                              </span>
                              <span className={`flex-1 text-sm ${
                                option.isCorrect
                                  ? 'text-green-700 dark:text-green-300 font-medium'
                                  : 'text-gray-700 dark:text-gray-300'
                              }`}>
                                {option.text}
                              </span>
                              {option.isCorrect && (
                                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Correct Answer for True/False */}
                      {question.questionType === 'true-false' && question.correctAnswer && (
                        <div className="mb-3">
                          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Correct Answer:</div>
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300">
                            {question.correctAnswer}
                          </span>
                        </div>
                      )}

                      {/* Correct Answer for other types */}
                      {!['multiple-choice', 'true-false'].includes(question.questionType) && question.correctAnswer && (
                        <div className="mb-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded">
                          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Expected Answer:</div>
                          <p className="text-sm text-gray-900 dark:text-white">{question.correctAnswer}</p>
                        </div>
                      )}

                      {/* Explanation */}
                      {question.explanation && (
                        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Explanation:</div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{question.explanation}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Settings */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <Settings className="h-5 w-5 mr-2" />
                Settings
              </h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Shuffle Questions</span>
                  {exam.settings?.shuffleQuestions ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-gray-400" />
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Shuffle Options</span>
                  {exam.settings?.shuffleOptions ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-gray-400" />
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Allow Review</span>
                  {exam.settings?.allowReview ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-gray-400" />
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Show Results</span>
                  {exam.settings?.showResults ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-gray-400" />
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Time Limit</span>
                  {exam.settings?.timeLimit ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-gray-400" />
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Multiple Attempts</span>
                  {exam.settings?.allowMultipleAttempts ? (
                    <span className="text-sm text-gray-900 dark:text-white">
                      {exam.settings.maxAttempts || 'Unlimited'}
                    </span>
                  ) : (
                    <XCircle className="h-5 w-5 text-gray-400" />
                  )}
                </div>
              </div>
            </div>

            {/* Access Control */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Access Control
              </h2>
              <div className="space-y-3">
                <div>
                  <span className="text-sm text-gray-600 dark:text-gray-400">Visibility</span>
                  <p className="text-sm font-medium text-gray-900 dark:text-white mt-1">
                    {exam.access?.isPublic ? 'Public' : 'Private'}
                  </p>
                </div>
                {exam.access?.allowedUsers && exam.access.allowedUsers.length > 0 && (
                  <div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">Allowed Users</span>
                    <p className="text-sm text-gray-900 dark:text-white mt-1">
                      {exam.access.allowedUsers.length} user(s)
                    </p>
                  </div>
                )}
                {exam.access?.requireApproval && (
                  <div className="flex items-center text-sm text-yellow-600 dark:text-yellow-400">
                    <AlertCircle className="h-4 w-4 mr-2" />
                    Approval required
                  </div>
                )}
              </div>
            </div>

            {/* Instructions */}
            {exam.instructions && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  Instructions
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                  {exam.instructions}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExamView;
