/* const serverless = require('serverless-http');
const app = require('./index');

// Export the Express app wrapped in serverless-http
module.exports.handler = serverless(app, {
  binary: ['image/*', 'application/pdf', 'application/zip']
}); 
*/
const serverless = require('serverless-http');
const mongoose = require('mongoose');
const app = require('./index');

let cachedConnection = null;

const connectDB = async () => {
  if (cachedConnection && mongoose.connection.readyState === 1) {
    return cachedConnection;
  }
  
  try {
    cachedConnection = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    return cachedConnection;
  } catch (error) {
    console.error('Database connection error:', error);
    throw error;
  }
};

module.exports.handler = async (event, context) => {
  // Reuse database connection across invocations
  context.callbackWaitsForEmptyEventLoop = false;
  
  // Log incoming event for debugging (remove in production if needed)
  console.log('Lambda event received:', {
    httpMethod: event.requestContext?.http?.method || event.httpMethod,
    path: event.requestContext?.http?.path || event.path,
    headers: event.headers ? Object.keys(event.headers) : 'no headers'
  });
  
  // Connect to database if not connected (skip for health check to avoid delays)
  const isHealthCheck = (event.requestContext?.http?.path || event.path || '').includes('/api/health');
  if (!isHealthCheck && mongoose.connection.readyState !== 1) {
    try {
      await connectDB();
    } catch (error) {
      console.error('Database connection failed:', error.message);
      // Continue anyway - some endpoints might not need DB
    }
  }
  
  // Wrap Express app with serverless-http
  const serverlessHandler = serverless(app, {
    binary: ['image/*', 'application/pdf', 'application/zip']
  });
  
  try {
    const result = await serverlessHandler(event, context);
    
    // Ensure CORS headers are present in the response
    // Get origin from request (case-insensitive)
    const origin = event.headers?.origin || 
                   event.headers?.Origin || 
                   event.headers?.['origin'] || 
                   event.headers?.['Origin'] || 
                   '*';
    
    // Ensure headers object exists
    if (!result.headers) {
      result.headers = {};
    }
    
    // Ensure Content-Type is set
    if (!result.headers['Content-Type'] && !result.headers['content-type']) {
      result.headers['Content-Type'] = 'application/json';
    }
    
    // Remove ALL existing CORS headers to avoid duplicates
    // Lambda Function URL might have CORS enabled, or Express might have set them
    // We need to remove them completely before setting new ones
    if (result.headers) {
      const headerKeys = Object.keys(result.headers);
      headerKeys.forEach(key => {
        const lowerKey = key.toLowerCase();
        if (lowerKey.startsWith('access-control-') || lowerKey === 'vary') {
          delete result.headers[key];
        }
      });
    }
    
    // Now set CORS headers cleanly (Lambda handler is the single source of truth)
    // Use consistent casing
    result.headers['access-control-allow-origin'] = origin;
    result.headers['access-control-allow-credentials'] = 'true';
    result.headers['access-control-allow-methods'] = 'GET, POST, PUT, DELETE, PATCH, OPTIONS';
    result.headers['access-control-allow-headers'] = 'Content-Type, Authorization, x-auth-token, X-Requested-With';
    result.headers['access-control-max-age'] = '86400';
    result.headers['access-control-expose-headers'] = 'x-auth-token';
    
    // Ensure body is a string for Lambda Function URL
    if (result.body && typeof result.body !== 'string') {
      result.body = JSON.stringify(result.body);
    }
    
    // Log full response for debugging
    console.log('Lambda response:', {
      statusCode: result.statusCode,
      headers: Object.keys(result.headers || {}),
      corsOrigin: origin,
      bodyLength: result.body ? result.body.length : 0,
      bodyPreview: result.body ? result.body.substring(0, 100) : 'no body'
    });
    
    return result;
  } catch (error) {
    console.error('Lambda handler error:', error);
    
    // Return error response with CORS headers
    const origin = event.headers?.origin || event.headers?.Origin || '*';
    return {
      statusCode: 500,
      headers: {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-auth-token, X-Requested-With',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      })
    };
  }
};