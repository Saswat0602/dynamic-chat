#!/bin/bash

# Quick fix script for deployment issues
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_status "🔧 Fixing deployment issues..."

# Navigate to app directory
cd /home/ubuntu/dynamic-chat/server

# Clean install dependencies
print_status "🧹 Cleaning and reinstalling dependencies..."
rm -rf node_modules package-lock.json
npm install

# Install NestJS CLI if missing
print_status "📦 Installing NestJS CLI..."
npm install @nestjs/cli --save-dev

# Verify NestJS CLI
if [ -f "node_modules/.bin/nest" ]; then
    print_success "NestJS CLI installed successfully"
else
    print_error "NestJS CLI installation failed"
    exit 1
fi

# Generate Prisma client
print_status "🔧 Generating Prisma client..."
npx prisma generate

# Try building
print_status "🛠️ Building application..."
npm run build

# Verify build
if [ -f "dist/main.js" ]; then
    print_success "Build successful!"
else
    print_error "Build failed!"
    print_status "Trying alternative build method..."
    npx nest build
    
    if [ -f "dist/main.js" ]; then
        print_success "Alternative build successful!"
    else
        print_error "All build methods failed!"
        exit 1
    fi
fi

# Restart PM2 process
print_status "🚀 Restarting PM2 process..."
pm2 restart dynamic-chat-server || pm2 start dist/main.js --name dynamic-chat-server

print_success "✅ Deployment fix completed!"
print_status "Check status with: pm2 status"
print_status "Check logs with: pm2 logs dynamic-chat-server"
