#!/bin/bash

# Improved deployment script for dynamic-chat server
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m'

print_header() {
    echo -e "${PURPLE}===========================================${NC}"
    echo -e "${PURPLE}$1${NC}"
    echo -e "${PURPLE}===========================================${NC}"
}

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

# Configuration
APP_DIR="/home/ubuntu/dynamic-chat/server"
APP_NAME="dynamic-chat-server"
BACKUP_DIR="/home/ubuntu/backups"
LOG_FILE="/var/log/deployment.log"

# Create backup directory if it doesn't exist
mkdir -p $BACKUP_DIR

print_header "🚀 Starting Deployment Process"

# Navigate to app directory
print_status "📁 Navigating to app directory..."
cd $APP_DIR

# Check if we're in a git repository
if [ ! -d ".git" ]; then
    print_warning "Not a git repository. Skipping git pull..."
else
    # Pull latest changes
    print_status "📥 Pulling latest changes from git..."
    git pull origin main || git pull origin master
    
    # Show current commit
    print_status "📋 Current commit: $(git log --oneline -1)"
fi

# Check if package.json changed (for smart dependency installation)
if [ -f "package-lock.json" ]; then
    if [ "package-lock.json" -nt "node_modules" ] || [ ! -d "node_modules" ]; then
        print_status "📦 Package dependencies changed. Installing..."
        npm ci --production=false
    else
        print_status "✅ Dependencies are up to date. Skipping npm install."
    fi
else
    print_status "📦 No package-lock.json found. Installing dependencies..."
    npm install
fi

# Generate Prisma client
print_status "🔧 Generating Prisma client..."
npx prisma generate

# Run database migrations (if any)
print_status "🗄️ Running database migrations..."
npx prisma migrate deploy || print_warning "No migrations to run or migration failed"

# Create backup of current build
if [ -f "dist/main.js" ]; then
    print_status "💾 Creating backup of current build..."
    cp -r dist $BACKUP_DIR/dist-$(date +%Y%m%d-%H%M%S)
fi

# Build the application
print_status "🛠️ Building application..."
npm run build

# Verify build
if [ -f "dist/main.js" ]; then
    print_success "✅ Build successful!"
else
    print_error "❌ Build failed!"
    print_status "Trying alternative build method..."
    npx nest build
    
    if [ -f "dist/main.js" ]; then
        print_success "✅ Alternative build successful!"
    else
        print_error "❌ All build methods failed!"
        print_status "Restoring from backup..."
        if [ -d "$BACKUP_DIR/dist-$(date +%Y%m%d-%H%M%S)" ]; then
            cp -r $BACKUP_DIR/dist-$(date +%Y%m%d-%H%M%S) dist
            print_warning "Restored from backup"
        fi
        exit 1
    fi
fi

# Check if PM2 process exists
if pm2 list | grep -q $APP_NAME; then
    print_status "🔄 Restarting existing PM2 process..."
    pm2 restart $APP_NAME
else
    print_status "🚀 Starting new PM2 process..."
    pm2 start dist/main.js --name $APP_NAME
fi

# Wait a moment for the app to start
sleep 3

# Health check
print_status "🏥 Performing health check..."
if curl -f -s http://localhost:5050/health > /dev/null; then
    print_success "✅ Health check passed!"
else
    print_warning "⚠️ Health check failed. App might still be starting..."
    print_status "Checking PM2 status..."
    pm2 status $APP_NAME
fi

# Show final status
print_header "📊 Deployment Summary"
print_status "PM2 Status:"
pm2 status $APP_NAME

print_status "Recent logs:"
pm2 logs $APP_NAME --lines 10

print_success "🎉 Deployment completed!"
print_status "📋 Useful commands:"
print_status "   Check status: pm2 status"
print_status "   View logs: pm2 logs $APP_NAME"
print_status "   Monitor: pm2 monit"
print_status "   Restart: pm2 restart $APP_NAME"
