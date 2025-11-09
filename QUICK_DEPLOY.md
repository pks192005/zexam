# Quick Lambda Deployment Reference

## Quick Build & Deploy

```bash
# 1. Build Lambda package
npm run build:lambda

# 2. Upload to Lambda (using AWS CLI)
aws lambda update-function-code \
  --function-name zexam-api \
  --zip-file fileb://lambda-deployment.zip

# 3. Or upload via AWS Console
# Lambda → Your Function → Code → Upload from → .zip file
```

## First-Time Setup

### 1. Create Lambda Function

**Via Console:**
- Lambda → Create function
- Name: `zexam-api`
- Runtime: Node.js 18.x
- Handler: `server/lambda.handler`

**Via CLI:**
```bash
aws lambda create-function \
  --function-name zexam-api \
  --runtime nodejs18.x \
  --role arn:aws:iam::ACCOUNT:role/lambda-role \
  --handler server/lambda.handler \
  --zip-file fileb://lambda-deployment.zip
```

### 2. Set Environment Variables

**Required:**
```
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/dbname
JWT_SECRET=your-super-secret-key
NODE_ENV=production
```

**Optional:**
```
CLIENT_URL=https://your-frontend-url.com
FRONTEND_URL=https://your-frontend-url.com
```

### 3. Configure Function Settings

- **Timeout**: 30 seconds
- **Memory**: 512 MB
- **Handler**: `server/lambda.handler`

### 4. Set Up Access

**Option A: Lambda Function URL**
- Configuration → Function URL → Create
- Enable CORS
- Copy URL

**Option B: API Gateway**
- Create REST API
- Create `{proxy+}` resource
- Connect to Lambda
- Enable CORS
- Deploy

## Update Frontend

```bash
# Set API URL in .env.production
REACT_APP_API_URL=https://your-lambda-url

# Rebuild
cd client
npm run build

# Deploy to S3
aws s3 sync build/ s3://your-bucket --delete
```

## Test

```bash
# Health check
curl https://your-lambda-url/api/health

# Should return: {"status":"OK","message":"ZExam API is running"}
```

## Common Commands

```bash
# View logs
aws logs tail /aws/lambda/zexam-api --follow

# Update function code
aws lambda update-function-code \
  --function-name zexam-api \
  --zip-file fileb://lambda-deployment.zip

# Update environment variables
aws lambda update-function-configuration \
  --function-name zexam-api \
  --environment Variables="{MONGODB_URI=...,JWT_SECRET=...}"

# Get function URL
aws lambda get-function-url-config \
  --function-name zexam-api
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Module not found | Run `npm ci --production` in build |
| Handler error | Check handler is `server/lambda.handler` |
| Timeout | Increase timeout in Lambda config |
| CORS error | Enable CORS in Function URL/API Gateway |
| DB connection | Check MONGODB_URI and network access |

## File Structure in Zip

```
lambda-deployment.zip
├── server/
│   ├── index.js
│   ├── lambda.js
│   ├── middleware/
│   ├── models/
│   └── routes/
├── node_modules/ (production only)
└── package.json
```

## Package Size

- **Max size**: 50MB (zipped), 250MB (unzipped)
- **Current**: Check with `ls -lh lambda-deployment.zip`
- **If too large**: Use Lambda Layers for node_modules

