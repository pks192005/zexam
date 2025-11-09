# Fix for Duplicate CORS Headers

## Problem

Error: "The 'Access-Control-Allow-Origin' header contains multiple values 'http://zexam-frontend.s3-website.ap-south-1.amazonaws.com, http://zexam-frontend.s3-website.ap-south-1.amazonaws.com', but only one is allowed."

## Root Cause

Both Express CORS middleware and Lambda handler are setting CORS headers, causing duplicates.

## Solution

Updated Lambda handler to:
1. Check if CORS headers already exist before adding them
2. Only add headers if they're missing
3. Handle case-insensitive header names

## Changes Made

The Lambda handler now:
- Checks for existing CORS headers (case-insensitive)
- Only adds headers if they don't exist
- Replaces '*' with actual origin if credentials are used

## Next Steps

1. **Rebuild Lambda:**
   ```bash
   npm run build:lambda
   ```

2. **Redeploy:**
   ```bash
   aws lambda update-function-code \
     --function-name zexam-api \
     --zip-file fileb://lambda-deployment.zip \
     --region ap-south-1
   ```

3. **Test Registration** - Should work now!

## Verification

After redeploying, check:
- Browser console: No CORS errors
- Network tab: Single `Access-Control-Allow-Origin` header
- Registration should succeed

