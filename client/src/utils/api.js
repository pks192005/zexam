// API Configuration
// This file centralizes API base URL configuration for both axios and fetch calls

// Get API base URL from environment variable, default to localhost for development
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Remove trailing slash if present
const baseURL = API_BASE_URL.replace(/\/$/, '');

// Export for use in other files
export const API_URL = baseURL;

// Helper function to build full API endpoint URL
export const getApiUrl = (endpoint) => {
  // Remove leading slash from endpoint if present
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  return `${baseURL}/${cleanEndpoint}`;
};

// Default export for convenience
export default {
  API_URL: baseURL,
  getApiUrl
};

