const jwt = require('jsonwebtoken');

module.exports = function(req, res, next) {
  // Get token from header
  const token = req.header('x-auth-token');
  
  console.log('Auth middleware - Token received:', !!token);
  console.log('Auth middleware - JWT_SECRET:', process.env.JWT_SECRET ? 'SET' : 'NOT_SET');

  // Check if no token
  if (!token) {
    console.log('Auth middleware - No token provided');
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    console.log('Auth middleware - Token decoded successfully:', { userId: decoded.user?.id, userRole: decoded.user?.role });
    
    // Set user data on request object
    req.user = {
      id: decoded.user.id,
      role: decoded.user.role
    };
    
    console.log('Auth middleware - req.user set:', req.user);
    next();
  } catch (err) {
    console.log('Auth middleware - Token verification failed:', err.message);
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// Middleware to check if user has specific role
module.exports.requireRole = function(roles) {
  return function(req, res, next) {
    if (!req.user) {
      return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    if (typeof roles === 'string') {
      roles = [roles];
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: 'Access denied. Insufficient permissions.' 
      });
    }

    next();
  };
};

// Middleware to check if user is admin
module.exports.requireAdmin = function(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({ 
      message: 'Access denied. Admin privileges required.' 
    });
  }

  next();
};

// Middleware to check if user is teacher or admin
module.exports.requireTeacher = function(req, res, next) {
  console.log('requireTeacher middleware - req.user:', req.user);
  console.log('requireTeacher middleware - req.user.role:', req.user?.role);
  console.log('requireTeacher middleware - req.user.id:', req.user?.id);
  console.log('requireTeacher middleware - typeof req.user:', typeof req.user);
  
  if (!req.user) {
    console.log('requireTeacher middleware - No user found');
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  if (!['teacher', 'admin'].includes(req.user.role)) {
    console.log('requireTeacher middleware - Insufficient role:', req.user.role);
    return res.status(403).json({ 
      message: 'Access denied. Teacher or admin privileges required.' 
    });
  }

  console.log('requireTeacher middleware - Access granted for role:', req.user.role);
  next();
};

// Middleware to check if user owns resource or is admin
module.exports.requireOwnership = function(modelName) {
  return async function(req, res, next) {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Access denied. No token provided.' });
      }

      // Admin can access everything
      if (req.user.role === 'admin') {
        return next();
      }

      const resourceId = req.params.id || req.body.id;
      if (!resourceId) {
        return res.status(400).json({ message: 'Resource ID is required' });
      }

      // Import the model dynamically
      const Model = require(`../models/${modelName}`);
      const resource = await Model.findById(resourceId);

      if (!resource) {
        return res.status(404).json({ message: 'Resource not found' });
      }

      // Check if user owns the resource
      if (resource.createdBy && resource.createdBy.toString() === req.user.id) {
        return next();
      }

      // For exams, check if user is in allowed users list
      if (modelName === 'Exam' && resource.access && resource.access.allowedUsers) {
        if (resource.access.allowedUsers.includes(req.user.id)) {
          return next();
        }
      }

      res.status(403).json({ 
        message: 'Access denied. You do not own this resource.' 
      });
    } catch (error) {
      console.error('Ownership check error:', error);
      res.status(500).json({ message: 'Server error during ownership check' });
    }
  };
};
