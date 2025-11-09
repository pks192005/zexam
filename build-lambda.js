#!/usr/bin/env node

/**
 * Build script for Lambda deployment
 * This script creates a deployment package for AWS Lambda
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 Building Lambda deployment package...\n');

// Configuration
const BUILD_DIR = path.join(__dirname, 'lambda-build');
const DEPLOYMENT_ZIP = path.join(__dirname, 'lambda-deployment.zip');

// Files and directories to include
const INCLUDES = [
  'server',
  'package.json',
  'package-lock.json'
];

// Files and directories to exclude
const EXCLUDES = [
  'node_modules',
  '.git',
  '.env',
  'client',
  'website',
  'README.md',
  'CORS_FIX_GUIDE.md',
  'build-lambda.js',
  'lambda-build',
  'lambda-deployment.zip',
  '.gitignore',
  '*.md'
];

// Clean previous build
if (fs.existsSync(BUILD_DIR)) {
  console.log('📦 Cleaning previous build...');
  fs.rmSync(BUILD_DIR, { recursive: true, force: true });
}

if (fs.existsSync(DEPLOYMENT_ZIP)) {
  console.log('🗑️  Removing old deployment zip...');
  fs.unlinkSync(DEPLOYMENT_ZIP);
}

// Create build directory
fs.mkdirSync(BUILD_DIR, { recursive: true });
console.log('✅ Created build directory\n');

// Copy files
console.log('📋 Copying files...');
INCLUDES.forEach(item => {
  const src = path.join(__dirname, item);
  const dest = path.join(BUILD_DIR, item);
  
  if (fs.existsSync(src)) {
    if (fs.statSync(src).isDirectory()) {
      copyDirectory(src, dest);
    } else {
      fs.copyFileSync(src, dest);
    }
    console.log(`   ✓ Copied ${item}`);
  } else {
    console.log(`   ⚠️  Warning: ${item} not found`);
  }
});

// Install production dependencies
console.log('\n📥 Installing production dependencies...');
process.chdir(BUILD_DIR);
execSync('npm ci --production', { stdio: 'inherit' });
console.log('✅ Dependencies installed\n');

// Create zip file
console.log('📦 Creating deployment package...');
process.chdir(__dirname);

// Use native zip command or provide instructions
let zipCommand;
if (process.platform === 'win32') {
  // Windows PowerShell
  const buildPath = path.resolve(BUILD_DIR).replace(/\\/g, '/');
  const zipPath = path.resolve(DEPLOYMENT_ZIP).replace(/\\/g, '/');
  zipCommand = `powershell -Command "Compress-Archive -Path '${buildPath}\\*' -DestinationPath '${zipPath}' -Force"`;
} else {
  // Linux/Mac
  zipCommand = `cd ${BUILD_DIR} && zip -r ${DEPLOYMENT_ZIP} . -q`;
}

try {
  execSync(zipCommand, { stdio: 'inherit', shell: true });
  console.log('✅ Deployment package created!\n');
} catch (error) {
  console.error('❌ Error creating zip file. Please create it manually:');
  if (process.platform === 'win32') {
    console.error(`   PowerShell: Compress-Archive -Path "${BUILD_DIR}\\*" -DestinationPath "${DEPLOYMENT_ZIP}" -Force`);
  } else {
    console.error(`   cd ${BUILD_DIR}`);
    console.error('   zip -r ../lambda-deployment.zip .');
  }
  console.error('\n   Or use a tool like 7-Zip or WinRAR to zip the lambda-build folder.\n');
  process.exit(1);
}

// Display package info
const stats = fs.statSync(DEPLOYMENT_ZIP);
const sizeInMB = (stats.size / (1024 * 1024)).toFixed(2);
console.log('📊 Package Information:');
console.log(`   File: ${DEPLOYMENT_ZIP}`);
console.log(`   Size: ${sizeInMB} MB`);
console.log('\n✨ Build complete! Ready for Lambda deployment.\n');

// Helper function to copy directory
function copyDirectory(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  
  const entries = fs.readdirSync(src, { withFileTypes: true });
  
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    // Skip excluded files
    if (EXCLUDES.some(exclude => {
      if (exclude.includes('*')) {
        const pattern = exclude.replace('*', '');
        return entry.name.endsWith(pattern);
      }
      return entry.name === exclude || srcPath.includes(exclude);
    })) {
      continue;
    }
    
    if (entry.isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

