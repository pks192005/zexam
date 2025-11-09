# Detailed Fix for Network Error on Registration

## Problem Analysis

Based on your logs:
- ✅ Lambda is receiving the request
- ✅ Response is being generated (statusCode: 200, bodyLength: 568)
- ✅ User is being saved to MongoDB
- ❌ Frontend is getting "network error"

This indicates the response is being generated but not reaching the frontend, which is typically a **CORS issue**.

## Root Cause

The response is being sent from Lambda, but the browser is blocking it due to:
1. Missing or incorrect CORS headers
2. CORS headers not matching the request origin
3. Response format not compatible with Lambda Function URL

## Fixes Applied

### 1. Enhanced Lambda Handler Response Formatting

- ✅ Added explicit `Content-Type` header
- ✅ Added `Access-Control-Expose-Headers` for custom headers
- ✅ Enhanced logging to see all response headers
- ✅ Ensured proper header casing for Lambda Function URL

### 2. Improved Frontend Error Handling

- ✅ Added detailed logging for network errors
- ✅ Better error messages to identify CORS issues
- ✅ Logs API URL and request details

## Testing Steps

### 1. Rebuild and Redeploy Lambda

```bash
npm run build:lambda
aws lambda update-function-code \
  --function-name zexam-api \
  --zip-file fileb://lambda-deployment.zip \
  --region ap-south-1
```

### 2. Check Browser Console

After redeploying, try registering again and check the browser console. You should see:
- "Registering user: ..."
- "API URL: ..."
- Either "Registration response: ..." (success) or detailed error info

### 3. Check CloudWatch Logs

```bash
aws logs tail /aws/lambda/zexam-api --follow
```

Look for the new detailed logs:
- `headers: [...]` - Should include CORS headers
- `corsOrigin: ...` - Should match your frontend URL
- `bodyPreview: ...` - First 100 chars of response

### 4. Test with curl (to verify CORS)

```bash
curl -X POST https://iagkuhvkgv7ebhaigalcgidvwq0agnzn.lambda-url.ap-south-1.on.aws/api/auth/register \
  -H "Content-Type: application/json" \
  -H "Origin: https://your-frontend-url.com" \
  -d '{
    "username": "testuser2",
    "email": "test2@example.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "User"
  }' \
  -v
```

Look for CORS headers in the response:
- `Access-Control-Allow-Origin: ...`
- `Access-Control-Allow-Credentials: true`
- `Access-Control-Allow-Methods: ...`

### 5. Check Browser Network Tab

1. Open browser DevTools → Network tab
2. Try registering
3. Find the `/api/auth/register` request
4. Check:
   - **Status**: Should be 200 (not CORS error)
   - **Response Headers**: Should include CORS headers
   - **Request Headers**: Should include `Origin` header
   - **Response**: Should show the JSON response

## Common Issues

### Issue: Still Getting Network Error

**Check:**
1. **CORS Origin Mismatch**
   - Verify the `Origin` header in the request matches what Lambda allows
   - Check CloudWatch logs for `corsOrigin` value
   - Ensure frontend URL matches

2. **Function URL CORS Settings**
   - Go to Lambda → Configuration → Function URL
   - Verify CORS is enabled
   - Check "Allow origin" includes your frontend URL or `*`

3. **Response Headers**
   - Check CloudWatch logs for `headers: [...]`
   - Verify CORS headers are present
   - Ensure headers are properly formatted

### Issue: Response Headers Missing

If CloudWatch shows headers but browser doesn't:
- Lambda Function URL might be stripping headers
- Check Function URL CORS configuration
- Verify response format matches Lambda Function URL requirements

### Issue: CORS Preflight Failing

If you see an OPTIONS request failing:
- Ensure `app.options('*', cors())` is in server/index.js
- Check Lambda handler handles OPTIONS requests
- Verify CORS headers on OPTIONS response

## Verification

After fixes, you should see:

1. **Browser Console:**
   ```
   Registering user: {username: "...", email: "...", ...}
   API URL: https://your-lambda-url
   Registration response: 200 {token: "...", user: {...}}
   ```

2. **CloudWatch Logs:**
   ```
   Lambda response: {
     statusCode: 200,
     headers: ['Content-Type', 'Access-Control-Allow-Origin', ...],
     corsOrigin: 'https://your-frontend-url.com',
     bodyLength: 568,
     bodyPreview: '{"token":"...","user":{...}}'
   }
   ```

3. **Browser Network Tab:**
   - Status: 200 OK
   - Response: JSON with token and user
   - Response Headers: Include all CORS headers

## Next Steps

1. **Redeploy Lambda** with the updated code
2. **Check browser console** for detailed logs
3. **Check CloudWatch logs** for response details
4. **Verify CORS headers** in browser Network tab
5. **Test registration** again

If still not working, share:
- Browser console logs
- CloudWatch logs (especially the new detailed response log)
- Network tab screenshot showing the request/response

