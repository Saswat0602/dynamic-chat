#!/bin/bash

set -e  # Exit on any error

APP_NAME="nest-app"            # PM2 process name
APP_DIR="/home/ubuntu/your-nest-app"  # Change to your app path
BRANCH="master"                # Git branch to deploy
ENTRY_FILE="dist/main.js"      # Compiled app entry point

echo "📁 Navigating to app directory..."
cd $APP_DIR

echo "📥 Pulling latest code from Git ($BRANCH)..."
git pull origin $BRANCH --no-rebase

echo "🔐 Loading environment variables from .env if exists..."
if [ -f ".env" ]; then
  export $(grep -v '^#' .env | xargs)
fi

echo "📦 Installing dependencies..."
npm install

echo "🛠 Building the NestJS app..."
npm run build

echo "🚀 Installing PM2 globally if missing..."
if ! command -v pm2 &> /dev/null; then
  sudo npm install -g pm2
fi

echo "🔁 Starting or restarting PM2 process..."
if pm2 list | grep -q "$APP_NAME"; then
  pm2 restart $APP_NAME
else
  pm2 start $ENTRY_FILE --name $APP_NAME
fi

echo "💾 Saving PM2 process list and setting startup..."
pm2 save
pm2 startup | tail -n 1 | bash

echo "✅ Deployment complete! PM2 status:"
pm2 status
