#!/bin/bash

# Exit on any error
set -e

# === CONFIG ===
APP_NAME="nest-app"                             # PM2 process name
APP_DIR="/home/ubuntu/your-nest-app"           # Path to your NestJS app
ENTRY_FILE="dist/main.js"                      # Compiled entry file
BRANCH="master"                                # Git branch to pull from

echo "📁 Navigating to $APP_DIR..."
cd $APP_DIR

# === GIT PULL ===
echo "📥 Pulling latest code from Git branch '$BRANCH'..."
git pull origin $BRANCH --no-rebase

# === LOAD .env ===
if [ -f ".env" ]; then
  echo "🔐 Loading environment variables from .env..."
  export $(grep -v '^#' .env | xargs)
else
  echo "⚠️  .env file not found, skipping..."
fi

# === INSTALL DEPENDENCIES ===
echo "📦 Installing dependencies..."
npm install

# === BUILD THE PROJECT ===
echo "🛠️ Building NestJS app..."
npm run build

# === INSTALL PM2 ===
echo "🚀 Installing PM2 globally..."
sudo npm install -g pm2

# === START OR RESTART PM2 PROCESS ===
if pm2 list | grep -q "$APP_NAME"; then
  echo "🔁 Restarting existing PM2 process..."
  pm2 restart $APP_NAME
else
  echo "🚀 Starting new PM2 process..."
  pm2 start $ENTRY_FILE --name $APP_NAME
fi

# === PM2 SETUP ===
echo "💾 Saving PM2 process list..."
pm2 save

echo "🔁 Setting up PM2 to auto-start on reboot..."
pm2 startup | tail -n 1 | bash

echo "✅ Deployment complete! App '$APP_NAME' is running."
pm2 status
