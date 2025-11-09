# Fixing Network Error on Registration

## Problem

Getting "network error" when trying to register a user, even though Lambda function is being invoked (logs show it).

## Root Causes

1. **JWT Callback Issue** - Using `jwt.sign()` with callbacks can cause Lambda to return before the response is sent
2. **Response Format** - Lambda Function URL needs proper response formatting
3. **CORS Headers** - Missing or incorrect CORS headers on error responses
4. **Database Connection** - Database connection might be failing silently

## Fixes Applied

### 1. Changed JWT Signing to Synchronous

**Before (Callback-based):**
```javascript
jwt.sign(payload, secret, options, (err, token) => {
  if (err) throw err;
  res.json({ token, user });
});
```

**After (Synchronous):**
```javascript
const token = jwt.sign(payload, secret, options);
res.json({ token, user });
```

This ensures the response is sent before Lambda returns.

### 2. Enhanced Lambda Handler

- Added response body validation (ensures it's a string)
- Added better logging for debugging
- Improved error handling

### 3. Database Connection Handling

- Skip database connection for health checks
- Continue even if DB connection fails (for endpoints that don't need it)

## Testing

### 1. Check CloudWatch Logs

```bash
aws logs tail /aws/lambda/zexam-api --follow
```

Look for:
- "Lambda event received" - confirms request reached Lambda
- "Lambda response" - confirms response was generated
- Any error messages

### 2. Test Registration Endpoint

```bash
curl -X POST https://your-lambda-url/api/auth/register \
  -H "Content-Type: application/json" \
  -H "Origin: https://your-frontend-url.com" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "User"
  }' \
  -v
```

### 3. Test from Browser Console

```javascript
fetch('https://your-lambda-url/api/auth/register', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    username: 'testuser',
    email: 'test@example.com',
    password: 'password123',
    firstName: 'Test',
    lastName: 'User'
  })
})
.then(r => {
  console.log('Status:', r.status);
  console.log('Headers:', [...r.headers.entries()]);
  return r.json();
})
.then(data => console.log('Response:', data))
.catch(err => console.error('Error:', err));
```

## Common Issues & Solutions

### Issue: "Network Error" in Browser

**Possible Causes:**
1. CORS not configured properly
2. Response timeout
3. Invalid response format

**Solutions:**
- Check browser Network tab for actual error
- Verify CORS headers in response
- Check Lambda timeout (should be at least 30 seconds)
- Verify response format matches Lambda Function URL requirements

### Issue: "Failed to fetch"

**Possible Causes:**
1. CORS preflight failing
2. Invalid request format
3. Lambda error

**Solutions:**
- Check OPTIONS request in Network tab
- Verify request headers
- Check CloudWatch logs for errors

### Issue: Request succeeds but no response

**Possible Causes:**
1. JWT callback not completing
2. Response sent after Lambda returned
3. Database operation hanging

**Solutions:**
- Use synchronous JWT signing (already fixed)
- Ensure all async operations complete before response
- Check database connection timeout

## Verification Checklist

After deploying the fix:

- [ ] Rebuild Lambda package: `npm run build:lambda`
- [ ] Upload to Lambda
- [ ] Test health endpoint: `curl https://your-url/api/health`
- [ ] Test registration with curl
- [ ] Test registration from browser
- [ ] Check CloudWatch logs for errors
- [ ] Verify user was created in database
- [ ] Check CORS headers in response

## Next Steps

1. **Rebuild and Redeploy:**
   ```bash
   npm run build:lambda
   aws lambda update-function-code \
     --function-name zexam-api \
     --zip-file fileb://lambda-deployment.zip \
     --region ap-south-1
   ```

2. **Monitor Logs:**
   ```bash
   aws logs tail /aws/lambda/zexam-api --follow
   ```

3. **Test Registration:**
   - Try registering from your frontend
   - Check browser Network tab
   - Verify response in CloudWatch logs

## Additional Debugging

If still getting errors, add more logging:

```javascript
// In server/routes/auth.js, add at the start of register route:
console.log('Registration request received:', {
  body: req.body,
  headers: req.headers
});
```

Then check CloudWatch logs to see what's happening.

