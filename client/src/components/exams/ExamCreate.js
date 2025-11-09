import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { Plus, Trash2, Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import { getApiUrl } from '../../utils/api';

const ExamCreate = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: '',
      description: '',
      subject: '',
      category: '',
      duration: 60,
      totalQuestions: 1,
      totalPoints: 100,
      passingScore: 50,
      startDate: new Date().toISOString().slice(0, 16), // Current date/time in datetime-local format
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16), // 30 days from now
      isActive: true,
      allowRetake: false,
      questions: [
        {
          question: '',
          type: 'multiple-choice',
          options: ['', '', '', ''],
          correctAnswer: '',
          marks: 1,
          explanation: ''
        }
      ]
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'questions'
  });

  const addQuestion = () => {
    append({
      question: '',
      type: 'multiple-choice',
      options: ['', '', '', ''],
      correctAnswer: '',
      marks: 1,
      explanation: ''
    });
  };

  const removeQuestion = (index) => {
    if (fields.length > 1) {
      remove(index);
    }
  };

  const onSubmit = async (data) => {
    if (!user || (user.role !== 'teacher' && user.role !== 'admin')) {
      toast.error('You do not have permission to create exams');
      return;
    }

    // Get token from localStorage
    const token = localStorage.getItem('token');
    console.log('Token found:', !!token, 'User:', user);
    if (!token) {
      toast.error('Authentication token not found. Please log in again.');
      return;
    }

    setIsLoading(true);
    try {
      // Transform the data to match backend schema
      const { startDate, endDate, questions, ...restData } = data;
      
      // Filter out empty questions and prepare question data
      const validQuestions = questions.filter(q => q.question && q.question.trim() !== '');
      
      const requestBody = {
        ...restData,
        schedule: {
          startDate: startDate ? new Date(startDate) : new Date(),
          endDate: endDate ? new Date(endDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Default to 30 days from now
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
        },
        questions: validQuestions.map((q, index) => {
          const questionData = {
            questionText: q.question,
            questionType: q.type === 'short-answer' ? 'fill-blank' : q.type === 'essay' ? 'essay' : q.type,
            points: parseInt(q.marks) || 1,
            explanation: q.explanation || '',
            correctAnswer: q.correctAnswer || '',
            order: index
          };

          // For multiple-choice, convert options array to the backend format
          if (q.type === 'multiple-choice' && q.options && Array.isArray(q.options)) {
            const correctIndex = parseInt(q.correctAnswer);
            questionData.options = q.options
              .filter(opt => opt && opt.trim() !== '')
              .map((opt, idx) => ({
                text: opt.trim(),
                isCorrect: idx === correctIndex,
                points: idx === correctIndex ? parseInt(q.marks) || 1 : 0
              }));
          }

          return questionData;
        })
      };
      
      console.log('Sending request:', {
        headers: { 'Content-Type': 'application/json', 'x-auth-token': token ? '***' : 'NOT_FOUND' },
        body: requestBody,
        tokenLength: token ? token.length : 0
      });

      const response = await fetch(getApiUrl('/api/exams'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('Server response error:', error);
        throw new Error(error.message || 'Failed to create exam');
      }

      const result = await response.json();
      toast.success('Exam created successfully!');
      navigate(`/exams/${result._id}`);
    } catch (error) {
      toast.error(error.message || 'Failed to create exam');
    } finally {
      setIsLoading(false);
    }
  };

  if (!user || (user.role !== 'teacher' && user.role !== 'admin')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Access Denied
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            You do not have permission to create exams.
          </p>
          <div className="mt-4 text-sm text-gray-500">
            User: {user ? `${user.firstName} ${user.lastName} (${user.role})` : 'Not logged in'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Create New Exam
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Set up a new exam with questions and settings
          </p>
          {/* Debug info */}
          <div className="mt-4 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <strong>User:</strong> {user?.firstName} {user?.lastName} ({user?.role})
              </div>
              <div>
                <strong>Token:</strong> {localStorage.getItem('token') ? 'Found' : 'Not found'}
              </div>
              <div>
                <strong>User ID:</strong> {user?._id || 'Not set'}
              </div>
              <div>
                <strong>Authentication:</strong> {user ? 'Authenticated' : 'Not authenticated'}
              </div>
              <div>
                <strong>Token Preview:</strong> {localStorage.getItem('token') ? localStorage.getItem('token').substring(0, 20) + '...' : 'N/A'}
              </div>
              <div>
                <strong>AuthContext Token:</strong> {localStorage.getItem('token') ? 'Available' : 'Missing'}
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          {/* Basic Exam Information */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Basic Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Exam Title *
                </label>
                <input
                  {...register('title', { required: 'Exam title is required' })}
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="Enter exam title"
                />
                {errors.title && (
                  <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Subject *
                </label>
                <input
                  {...register('subject', { required: 'Subject is required' })}
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="e.g., Mathematics, Science, History"
                />
                {errors.subject && (
                  <p className="mt-1 text-sm text-red-600">{errors.subject.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category *
                </label>
                <input
                  {...register('category', { required: 'Category is required' })}
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="e.g., Quiz, Midterm, Final"
                />
                {errors.category && (
                  <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Duration (minutes) *
                </label>
                <input
                  {...register('duration', { 
                    required: 'Duration is required',
                    min: { value: 1, message: 'Duration must be at least 1 minute' }
                  })}
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="60"
                />
                {errors.duration && (
                  <p className="mt-1 text-sm text-red-600">{errors.duration.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Total Questions *
                </label>
                <input
                  {...register('totalQuestions', { 
                    required: 'Total questions is required',
                    min: { value: 1, message: 'Total questions must be at least 1' }
                  })}
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="1"
                />
                {errors.totalQuestions && (
                  <p className="mt-1 text-sm text-red-600">{errors.totalQuestions.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Total Points *
                </label>
                <input
                  {...register('totalPoints', { 
                    required: 'Total points is required',
                    min: { value: 1, message: 'Total points must be at least 1' }
                  })}
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="100"
                />
                {errors.totalPoints && (
                  <p className="mt-1 text-sm text-red-600">{errors.totalPoints.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Passing Score *
                </label>
                <input
                  {...register('passingScore', { 
                    required: 'Passing score is required',
                    min: { value: 0, message: 'Passing score must be at least 0' }
                  })}
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="50"
                />
                {errors.passingScore && (
                  <p className="mt-1 text-sm text-red-600">{errors.passingScore.message}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  {...register('description')}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="Enter exam description"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Start Date *
                </label>
                <input
                  {...register('startDate', { required: 'Start date is required' })}
                  type="datetime-local"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
                {errors.startDate && (
                  <p className="mt-1 text-sm text-red-600">{errors.startDate.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  End Date *
                </label>
                <input
                  {...register('endDate', { required: 'End date is required' })}
                  type="datetime-local"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
                {errors.endDate && (
                  <p className="mt-1 text-sm text-red-600">{errors.endDate.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Questions */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Questions ({fields.length})
              </h2>
              <button
                type="button"
                onClick={addQuestion}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Question
              </button>
            </div>

            <div className="space-y-6">
              {fields.map((field, questionIndex) => (
                <div key={field.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                      Question {questionIndex + 1}
                    </h3>
                    <button
                      type="button"
                      onClick={() => removeQuestion(questionIndex)}
                      disabled={fields.length === 1}
                      className="text-red-600 hover:text-red-800 disabled:text-gray-400 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Question Text *
                      </label>
                      <textarea
                        {...register(`questions.${questionIndex}.question`, { 
                          required: 'Question text is required' 
                        })}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="Enter your question here"
                      />
                      {errors.questions?.[questionIndex]?.question && (
                        <p className="mt-1 text-sm text-red-600">
                          {errors.questions[questionIndex].question.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Question Type *
                      </label>
                      <select
                        {...register(`questions.${questionIndex}.type`, { 
                          required: 'Question type is required' 
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      >
                        <option value="multiple-choice">Multiple Choice</option>
                        <option value="true-false">True/False</option>
                        <option value="short-answer">Short Answer</option>
                        <option value="essay">Essay</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Marks *
                      </label>
                      <input
                        {...register(`questions.${questionIndex}.marks`, { 
                          required: 'Marks is required',
                          min: { value: 1, message: 'Marks must be at least 1' }
                        })}
                        type="number"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="1"
                      />
                      {errors.questions?.[questionIndex]?.marks && (
                        <p className="mt-1 text-sm text-red-600">
                          {errors.questions[questionIndex].marks.message}
                        </p>
                      )}
                    </div>

                    {/* Options for Multiple Choice */}
                    {watch(`questions.${questionIndex}.type`) === 'multiple-choice' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Options *
                        </label>
                        <div className="space-y-2">
                          {[0, 1, 2, 3].map((optionIndex) => (
                            <div key={optionIndex} className="flex items-center space-x-2">
                              <input
                                type="radio"
                                {...register(`questions.${questionIndex}.correctAnswer`)}
                                value={optionIndex}
                                className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                              />
                              <input
                                {...register(`questions.${questionIndex}.options.${optionIndex}`, {
                                  required: 'Option text is required'
                                })}
                                type="text"
                                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                placeholder={`Option ${optionIndex + 1}`}
                              />
                            </div>
                          ))}
                        </div>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Select the radio button next to the correct answer
                        </p>
                      </div>
                    )}

                    {/* Correct Answer for True/False */}
                    {watch(`questions.${questionIndex}.type`) === 'true-false' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Correct Answer *
                        </label>
                        <select
                          {...register(`questions.${questionIndex}.correctAnswer`, {
                            required: 'Correct answer is required'
                          })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        >
                          <option value="">Select answer</option>
                          <option value="true">True</option>
                          <option value="false">False</option>
                        </select>
                      </div>
                    )}

                    {/* Correct Answer for Short Answer/Essay */}
                    {(['short-answer', 'essay'].includes(watch(`questions.${questionIndex}.type`))) && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Expected Answer (for grading reference)
                        </label>
                        <textarea
                          {...register(`questions.${questionIndex}.correctAnswer`)}
                          rows={3}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                          placeholder="Enter the expected answer or key points"
                        />
                      </div>
                    )}

                    {/* Explanation */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Explanation
                      </label>
                      <textarea
                        {...register(`questions.${questionIndex}.explanation`)}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="Explain why this answer is correct (optional)"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={() => navigate('/exams')}
              className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center px-6 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Save className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Create Exam
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ExamCreate;
