# CORS Fix Guide for AWS Lambda Deployment

This guide explains how to fix CORS errors when your React app (deployed on S3) calls your Lambda function.

## Changes Made

### 1. Server Configuration (`server/index.js`)
- ✅ Moved CORS configuration **before** other middleware (critical!)
- ✅ Configured Helmet to not interfere with CORS
- ✅ Added explicit OPTIONS handler for preflight requests
- ✅ Added proper CORS headers (methods, allowed headers, credentials)

### 2. Lambda Handler (`server/lambda.js`)
- ✅ Added CORS headers to all Lambda responses
- ✅ Handles error responses with CORS headers
- ✅ Dynamically sets `Access-Control-Allow-Origin` based on request origin

## Additional AWS Configuration

### Option 1: Using Lambda Function URL

If you're using **Lambda Function URL** (simpler option):

1. **Enable CORS in Lambda Function URL:**
   - Go to AWS Lambda Console → Your Function
   - Click on "Configuration" → "Function URL"
   - Click "Edit"
   - Under "CORS", enable it with these settings:
     - **Allow origin**: `*` (or your specific S3/CloudFront URL)
     - **Allow methods**: `GET, POST, PUT, DELETE, PATCH, OPTIONS`
     - **Allow headers**: `Content-Type, Authorization, x-auth-token, X-Requested-With`
     - **Expose headers**: `x-auth-token`
     - **Max age**: `86400`
     - **Allow credentials**: ✅ (checked)

2. **Update your frontend `.env.production`:**
   ```
   REACT_APP_API_URL=https://your-function-url.lambda-url.us-east-1.on.aws
   ```

### Option 2: Using API Gateway

If you're using **API Gateway REST API**:

1. **Enable CORS in API Gateway:**
   - Go to API Gateway Console → Your API
   - Select your resource (e.g., `/` or `/{proxy+}`)
   - Click "Actions" → "Enable CORS"
   - Configure:
     - **Access-Control-Allow-Origin**: `*` (or your S3/CloudFront URL)
     - **Access-Control-Allow-Headers**: `Content-Type,Authorization,x-auth-token,X-Requested-With`
     - **Access-Control-Allow-Methods**: `GET,POST,PUT,DELETE,PATCH,OPTIONS`
     - **Access-Control-Allow-Credentials**: ✅ (checked)
   - Click "Enable CORS and replace existing CORS headers"
   - **Important**: Deploy your API after enabling CORS!

2. **Handle OPTIONS requests in API Gateway:**
   - Create an OPTIONS method on your resource
   - Integration type: "Mock"
   - Integration Response: Return 200 with CORS headers
   - Or let your Lambda handle it (which it now does)

3. **Update your frontend `.env.production`:**
   ```
   REACT_APP_API_URL=https://your-api-id.execute-api.us-east-1.amazonaws.com/prod
   ```

### Option 3: Using API Gateway HTTP API

If you're using **API Gateway HTTP API**:

1. **Enable CORS:**
   - Go to API Gateway Console → Your HTTP API
   - Click "CORS" in the left menu
   - Click "Configure"
   - Set:
     - **Access-Control-Allow-Origin**: `*` (or your specific origin)
     - **Access-Control-Allow-Methods**: `GET, POST, PUT, DELETE, PATCH, OPTIONS`
     - **Access-Control-Allow-Headers**: `Content-Type, Authorization, x-auth-token, X-Requested-With`
     - **Access-Control-Allow-Credentials**: ✅ (checked)
     - **Access-Control-Max-Age**: `86400`
   - Click "Save"

## Testing CORS

### 1. Test with curl:
```bash
# Test preflight request
curl -X OPTIONS https://your-api-url/api/auth/login \
  -H "Origin: https://your-s3-url.s3-website-us-east-1.amazonaws.com" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type,x-auth-token" \
  -v

# Should return CORS headers in response
```

### 2. Test in browser console:
```javascript
fetch('https://your-api-url/api/health', {
  method: 'GET',
  headers: {
    'Content-Type': 'application/json'
  },
  credentials: 'include'
})
.then(r => r.json())
.then(console.log)
.catch(console.error);
```

### 3. Check browser Network tab:
- Look for OPTIONS request (preflight)
- Check response headers for `Access-Control-Allow-Origin`
- Verify no CORS errors in console

## Common Issues & Solutions

### Issue 1: "No 'Access-Control-Allow-Origin' header"
**Solution**: 
- Ensure CORS is enabled in API Gateway or Lambda Function URL
- Verify CORS middleware is before other middleware in Express
- Check that Lambda handler adds CORS headers

### Issue 2: "Credentials flag is true, but Access-Control-Allow-Credentials is not 'true'"
**Solution**:
- Set `credentials: true` in CORS config (already done)
- Ensure API Gateway/Lambda Function URL allows credentials
- Don't use `*` for origin when using credentials - use specific origin

### Issue 3: "Preflight request doesn't pass"
**Solution**:
- Ensure OPTIONS method is handled (already added `app.options('*', cors())`)
- Verify API Gateway has OPTIONS method configured
- Check Lambda handler returns proper CORS headers for OPTIONS

### Issue 4: "CORS works locally but not in production"
**Solution**:
- Verify environment variables are set correctly in Lambda
- Check that API Gateway is deployed after CORS changes
- Ensure frontend is using correct API URL
- Check browser console for specific CORS error

## Security Best Practices

For production, consider:

1. **Restrict allowed origins** instead of using `*`:
   ```javascript
   const allowedOrigins = [
     'https://your-cloudfront-url.cloudfront.net',
     'https://your-custom-domain.com'
   ];
   ```

2. **Use environment variables** for allowed origins:
   ```javascript
   const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'];
   ```

3. **Set in Lambda environment variables**:
   ```
   ALLOWED_ORIGINS=https://your-frontend-url.com,https://another-url.com
   ```

## Redeploy After Changes

After making these changes:

1. **Package your Lambda:**
   ```bash
   # Create deployment package
   zip -r lambda-deployment.zip server/ node_modules/ package.json
   ```

2. **Update Lambda function:**
   ```bash
   aws lambda update-function-code \
     --function-name zexam-api \
     --zip-file fileb://lambda-deployment.zip
   ```

3. **If using API Gateway, redeploy:**
   - Go to API Gateway Console
   - Select your API
   - Click "Actions" → "Deploy API"
   - Select your stage (e.g., "prod")
   - Click "Deploy"

4. **Test the endpoint** to verify CORS is working

## Verification Checklist

- [ ] CORS middleware is before other middleware in `server/index.js`
- [ ] Helmet is configured to not block CORS
- [ ] Lambda handler adds CORS headers to responses
- [ ] API Gateway / Lambda Function URL has CORS enabled
- [ ] OPTIONS requests are handled
- [ ] Frontend `.env.production` has correct API URL
- [ ] Lambda function is redeployed with new code
- [ ] API Gateway is redeployed (if using)
- [ ] Tested with browser console
- [ ] No CORS errors in browser Network tab

