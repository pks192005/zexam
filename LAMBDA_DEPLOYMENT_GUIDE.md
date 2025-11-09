# Lambda Deployment Guide

Complete guide for building and deploying your backend to AWS Lambda.

## Prerequisites

- AWS CLI installed and configured
- Node.js 16+ installed
- AWS account with Lambda access
- MongoDB Atlas connection string (or other MongoDB instance)

## Step 1: Install Dependencies

First, ensure all dependencies are installed:

```bash
npm install
```

## Step 2: Build Lambda Package

### Option A: Using the Build Script (Recommended)

```bash
npm run build:lambda
```

This will:
- Create a `lambda-build` directory
- Copy necessary files
- Install production dependencies only
- Create `lambda-deployment.zip`

### Option B: Manual Build

#### For Windows (PowerShell):

```powershell
# Create build directory
New-Item -ItemType Directory -Force -Path lambda-build

# Copy server files
Copy-Item -Path server -Destination lambda-build\server -Recurse
Copy-Item -Path package.json -Destination lambda-build\
Copy-Item -Path package-lock.json -Destination lambda-build\

# Install production dependencies
cd lambda-build
npm ci --production
cd ..

# Create zip file
Compress-Archive -Path lambda-build\* -DestinationPath lambda-deployment.zip -Force
```

#### For Linux/Mac:

```bash
# Create build directory
mkdir -p lambda-build

# Copy server files
cp -r server lambda-build/
cp package.json package-lock.json lambda-build/

# Install production dependencies
cd lambda-build
npm ci --production
cd ..

# Create zip file
cd lambda-build
zip -r ../lambda-deployment.zip .
cd ..
```

## Step 3: Create Lambda Function

### Using AWS Console:

1. **Go to Lambda Console**
   - Navigate to AWS Lambda → Functions → Create function

2. **Configure Function**
   - **Function name**: `zexam-api`
   - **Runtime**: Node.js 18.x or 20.x
   - **Architecture**: x86_64
   - **Execution role**: Create a new role with basic Lambda permissions
   - Click "Create function"

3. **Upload Code**
   - Scroll to "Code source"
   - Click "Upload from" → ".zip file"
   - Select `lambda-deployment.zip`
   - Click "Save"

4. **Configure Handler**
   - Scroll to "Runtime settings"
   - Click "Edit"
   - **Handler**: `server/lambda.handler`
   - Click "Save"

5. **Set Environment Variables**
   - Go to "Configuration" → "Environment variables"
   - Click "Edit" → "Add environment variable"
   - Add the following:
     ```
     NODE_ENV=production
     MONGODB_URI=your-mongodb-atlas-connection-string
     JWT_SECRET=your-super-secret-jwt-key-change-this
     CLIENT_URL=https://your-frontend-url.com
     FRONTEND_URL=https://your-frontend-url.com
     ```
   - Click "Save"

6. **Configure Timeout and Memory**
   - Go to "Configuration" → "General configuration"
   - Click "Edit"
   - **Timeout**: 30 seconds (or more if needed)
   - **Memory**: 512 MB (or more for better performance)
   - Click "Save"

### Using AWS CLI:

```bash
# Create Lambda function
aws lambda create-function \
  --function-name zexam-api \
  --runtime nodejs18.x \
  --role arn:aws:iam::YOUR_ACCOUNT_ID:role/lambda-execution-role \
  --handler server/lambda.handler \
  --zip-file fileb://lambda-deployment.zip \
  --timeout 30 \
  --memory-size 512 \
  --environment Variables="{
    NODE_ENV=production,
    MONGODB_URI=your-mongodb-uri,
    JWT_SECRET=your-jwt-secret,
    CLIENT_URL=https://your-frontend-url.com
  }"
```

## Step 4: Set Up API Access

### Option A: Lambda Function URL (Simpler)

1. **Create Function URL**
   - Go to Lambda → Your Function → Configuration → Function URL
   - Click "Create function URL"
   - **Auth type**: NONE (or AWS_IAM for security)
   - **CORS**: Enable with these settings:
     - Allow origin: `*` (or your specific frontend URL)
     - Allow methods: `GET, POST, PUT, DELETE, PATCH, OPTIONS`
     - Allow headers: `Content-Type, Authorization, x-auth-token, X-Requested-With`
     - Allow credentials: ✅
   - Click "Save"

2. **Get Function URL**
   - Copy the Function URL (e.g., `https://xxxxx.lambda-url.us-east-1.on.aws`)

### Option B: API Gateway (More Control)

1. **Create REST API**
   - Go to API Gateway → Create API → REST API → Build
   - **Protocol**: REST
   - **Create new API**: New API
   - **API name**: `zexam-api`
   - Click "Create API"

2. **Create Resource**
   - Click "Actions" → "Create Resource"
   - **Resource Name**: `{proxy+}`
   - **Resource Path**: `{proxy+}`
   - ✅ Enable API Gateway CORS
   - Click "Create Resource"

3. **Create Method**
   - Select `{proxy+}` resource
   - Click "Actions" → "Create Method" → "ANY"
   - **Integration type**: Lambda Function
   - ✅ Use Lambda Proxy integration
   - **Lambda Function**: `zexam-api`
   - Click "Save" → "OK"

4. **Enable CORS**
   - Select `{proxy+}` resource
   - Click "Actions" → "Enable CORS"
   - Configure CORS settings
   - Click "Enable CORS and replace existing CORS headers"

5. **Deploy API**
   - Click "Actions" → "Deploy API"
   - **Deployment stage**: `prod` (or create new)
   - Click "Deploy"
   - Copy the Invoke URL

## Step 5: Update Frontend

Update your frontend `.env.production` or build with:

```bash
# For Lambda Function URL
REACT_APP_API_URL=https://your-function-url.lambda-url.us-east-1.on.aws

# For API Gateway
REACT_APP_API_URL=https://your-api-id.execute-api.us-east-1.amazonaws.com/prod
```

Then rebuild and redeploy frontend:

```bash
cd client
npm run build
aws s3 sync build/ s3://your-bucket-name --delete
```

## Step 6: Test Deployment

### Test Health Endpoint:

```bash
# Using curl
curl https://your-lambda-url/api/health
curl https://iagkuhvkgv7ebhaigalcgidvwq0agnzn.lambda-url.ap-south-1.on.aws/api/health

# Should return:
# {"status":"OK","message":"ZExam API is running"}
```

### Test from Browser:

Open browser console and run:

```javascript
fetch('https://your-lambda-url/api/health')
  .then(r => r.json())
  .then(console.log)
  .catch(console.error);
```

## Updating Lambda Function

When you make changes to your code:

1. **Rebuild package:**
   ```bash
   npm run build:lambda
   ```

2. **Update Lambda function:**
   ```bash
   aws lambda update-function-code \
     --function-name zexam-api \
     --zip-file fileb://lambda-deployment.zip
   ```

   Or via Console:
   - Lambda → Your Function → Code → Upload from → .zip file
   - Select `lambda-deployment.zip`
   - Click "Save"

## Package Size Optimization

If your package exceeds 50MB (uncompressed) or 250MB (unzipped):

1. **Exclude dev dependencies** (already done with `--production`)
2. **Use Lambda Layers** for large dependencies:
   ```bash
   # Create layer for node_modules
   mkdir -p layer/nodejs
   cp -r node_modules layer/nodejs/
   zip -r layer.zip layer/
   
   # Upload as Lambda Layer
   aws lambda publish-layer-version \
     --layer-name zexam-dependencies \
     --zip-file fileb://layer.zip \
     --compatible-runtimes nodejs18.x
   ```

3. **Remove unnecessary files** from package

## Environment Variables Best Practices

### For Production:

1. **Use AWS Systems Manager Parameter Store:**
   ```bash
   # Store secrets
   aws ssm put-parameter \
     --name /zexam/jwt-secret \
     --value "your-secret" \
     --type SecureString
   ```

2. **Update Lambda to read from Parameter Store:**
   ```javascript
   // In lambda.js, add at the top
   const AWS = require('aws-sdk');
   const ssm = new AWS.SSM();
   
   // Load secrets at cold start
   const getSecret = async (name) => {
     const param = await ssm.getParameter({
       Name: name,
       WithDecryption: true
     }).promise();
     return param.Parameter.Value;
   };
   ```

3. **Grant Lambda permission:**
   - IAM Role → Add permission → SSM Read access

## Monitoring and Debugging

1. **View Logs:**
   ```bash
   aws logs tail /aws/lambda/zexam-api --follow
   ```

2. **CloudWatch Metrics:**
   - Go to Lambda → Your Function → Monitor
   - View invocations, errors, duration, throttles

3. **Test in Console:**
   - Lambda → Your Function → Test
   - Create test event:
     ```json
     {
       "httpMethod": "GET",
       "path": "/api/health",
       "headers": {
         "origin": "https://your-frontend-url.com"
       }
     }
     ```

## Troubleshooting

### Issue: "Cannot find module"
- **Solution**: Ensure all dependencies are in the zip file
- Check that `npm ci --production` ran successfully

### Issue: "Handler not found"
- **Solution**: Verify handler is `server/lambda.handler`
- Check file structure in zip

### Issue: "Timeout"
- **Solution**: Increase Lambda timeout
- Optimize database queries
- Check MongoDB connection

### Issue: "Out of memory"
- **Solution**: Increase Lambda memory
- Memory affects CPU allocation too

### Issue: "Database connection failed"
- **Solution**: 
  - Verify MongoDB Atlas allows connections from anywhere (0.0.0.0/0)
  - Check MONGODB_URI environment variable
  - Ensure Lambda has internet access (not in VPC)

## Security Checklist

- [ ] JWT_SECRET is strong and unique
- [ ] MongoDB connection string uses strong password
- [ ] CORS is configured with specific origins (not `*` in production)
- [ ] Lambda function has minimal IAM permissions
- [ ] Environment variables don't contain sensitive data in plain text
- [ ] API Gateway has authentication if needed
- [ ] Rate limiting is configured
- [ ] HTTPS is enforced (via CloudFront or API Gateway)

## Cost Optimization

- **Provisioned Concurrency**: Only if needed (reduces cold starts)
- **Memory**: Start with 512MB, adjust based on metrics
- **Timeout**: Set appropriate timeout (don't use max)
- **Reserved Concurrency**: Limit concurrent executions if needed

## Next Steps

1. Set up CloudWatch Alarms for errors
2. Configure API Gateway custom domain
3. Set up CI/CD pipeline for automatic deployments
4. Add API Gateway throttling
5. Implement request validation

---

**Need Help?** Check the logs in CloudWatch or test locally with:
```bash
# Test locally with serverless-offline
npm install -g serverless-offline
serverless offline
```

