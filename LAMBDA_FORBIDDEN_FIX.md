# Fixing "Forbidden" Error on Lambda Function URL

## Common Causes

The "forbidden" error typically occurs due to:

1. **Function URL Auth Type** - Set to AWS_IAM instead of NONE
2. **Resource-based Policy** - Lambda function policy blocking access
3. **Handler Configuration** - Incorrect handler path

## Solution 1: Check Function URL Auth Type

### Via AWS Console:

1. Go to **Lambda Console** → Your Function
2. Click **Configuration** → **Function URL**
3. Click **Edit**
4. Check **Auth type**:
   - Should be: **NONE** (for public access)
   - If it's **AWS_IAM**, change it to **NONE**
5. Click **Save**

### Via AWS CLI:

```bash
# Check current configuration
aws lambda get-function-url-config \
  --function-name zexam-api

# Update to NONE (public access)
aws lambda update-function-url-config \
  --function-name zexam-api \
  --auth-type NONE
```

## Solution 2: Check Resource-based Policy

The Lambda function might have a resource-based policy blocking access:

### Via AWS Console:

1. Go to **Lambda Console** → Your Function
2. Click **Configuration** → **Permissions**
3. Scroll to **Resource-based policy statements**
4. Check if there are any policies blocking access
5. If needed, add a policy to allow public access:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": "*",
      "Action": "lambda:InvokeFunctionUrl",
      "Resource": "arn:aws:lambda:ap-south-1:YOUR_ACCOUNT:function:zexam-api",
      "Condition": {
        "StringEquals": {
          "lambda:FunctionUrlAuthType": "NONE"
        }
      }
    }
  ]
}
```

### Via AWS CLI:

```bash
# Add resource-based policy for public access
aws lambda add-permission \
  --function-name zexam-api \
  --statement-id FunctionURLAllowPublicAccess \
  --action lambda:InvokeFunctionUrl \
  --principal "*" \
  --function-url-auth-type NONE
```

## Solution 3: Verify Handler Configuration

Ensure the handler is correctly set:

1. Go to **Lambda Console** → Your Function
2. Click **Configuration** → **Runtime settings**
3. Verify **Handler** is: `server/lambda.handler`
4. If incorrect, click **Edit** and update it

## Solution 4: Test with Verbose curl

Try with verbose output to see the exact error:

```bash
curl -v https://iagkuhvkgv7ebhaigalcgidvwq0agnzn.lambda-url.ap-south-1.on.aws/api/health
```

Look for:
- HTTP status code (403 = Forbidden)
- Response headers
- Any error messages

## Solution 5: Check CloudWatch Logs

View Lambda logs to see what's happening:

```bash
aws logs tail /aws/lambda/zexam-api --follow
```

Or via Console:
- Lambda → Your Function → Monitor → View CloudWatch logs

## Solution 6: Test with AWS CLI

Test the function directly:

```bash
# Invoke function directly (bypasses Function URL)
aws lambda invoke \
  --function-name zexam-api \
  --payload '{"httpMethod":"GET","path":"/api/health","headers":{}}' \
  response.json

cat response.json
```

## Quick Fix Checklist

- [ ] Function URL Auth Type is set to **NONE**
- [ ] Resource-based policy allows public access
- [ ] Handler is set to `server/lambda.handler`
- [ ] Function is deployed with latest code
- [ ] No VPC configuration blocking internet access
- [ ] Environment variables are set correctly

## Step-by-Step Fix

1. **Update Function URL Auth:**
   ```bash
   aws lambda update-function-url-config \
     --function-name zexam-api \
     --auth-type NONE \
     --region ap-south-1
   ```

2. **Add Public Access Policy:**
   ```bash
   aws lambda add-permission \
     --function-name zexam-api \
     --statement-id FunctionURLAllowPublicAccess \
     --action lambda:InvokeFunctionUrl \
     --principal "*" \
     --function-url-auth-type NONE \
     --region ap-south-1
   ```

3. **Test Again:**
   ```bash
   curl https://iagkuhvkgv7ebhaigalcgidvwq0agnzn.lambda-url.ap-south-1.on.aws/api/health
   ```

## Expected Response

After fixing, you should get:

```json
{"status":"OK","message":"ZExam API is running"}
```

## If Still Getting Forbidden

1. **Check IAM Role** - Ensure Lambda execution role has proper permissions
2. **Check VPC** - If Lambda is in VPC, ensure it has internet access
3. **Check Region** - Ensure you're using the correct region (ap-south-1)
4. **Redeploy Function** - Sometimes a redeploy fixes issues

```bash
# Rebuild and redeploy
npm run build:lambda
aws lambda update-function-code \
  --function-name zexam-api \
  --zip-file fileb://lambda-deployment.zip \
  --region ap-south-1
```

