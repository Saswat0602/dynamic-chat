#!/bin/bash

set -e  # Exit on any error

# === CONFIG ===
APP_NAME="dynamic-chat-server"                 # PM2 process name
APP_DIR="/home/ubuntu/dynamic-chat/server"     # Path to your NestJS app
ENTRY_FILE="dist/main.js"                      # Compiled entry file
BRANCH="main"                                  # Git branch to pull from
GIT_REPO="https://github.com/Saswat0602/dynamic-chat.git"
NODE_VERSION="22"                              # Node.js version
PORT="5050"                                    # Application port

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to install Node.js if not present
install_nodejs() {
    if ! command_exists node; then
        print_status "Installing Node.js $NODE_VERSION..."
        curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | sudo -E bash -
        sudo apt-get install -y nodejs
        print_success "Node.js installed successfully"
    else
        print_status "Node.js is already installed: $(node --version)"
    fi
}

# Function to install PostgreSQL if not present
install_postgresql() {
    if ! command_exists psql; then
        print_status "Installing PostgreSQL..."
        sudo apt-get update
        sudo apt-get install -y postgresql postgresql-contrib
        sudo systemctl start postgresql
        sudo systemctl enable postgresql
        print_success "PostgreSQL installed successfully"
    else
        print_status "PostgreSQL is already installed"
    fi
}

# Function to install Redis if not present
install_redis() {
    if ! command_exists redis-server; then
        print_status "Installing Redis..."
        sudo apt-get update
        sudo apt-get install -y redis-server
        sudo systemctl start redis-server
        sudo systemctl enable redis-server
        print_success "Redis installed successfully"
    else
        print_status "Redis is already installed"
    fi
}

# Function to install PM2 if not present
install_pm2() {
    if ! command_exists pm2; then
        print_status "Installing PM2 globally..."
        sudo npm install -g pm2
        print_success "PM2 installed successfully"
    else
        print_status "PM2 is already installed: $(pm2 --version)"
    fi
}

# Function to setup database
setup_database() {
    print_status "Setting up database..."
    
    # Create database if it doesn't exist
    sudo -u postgres psql -c "CREATE DATABASE dynamic_chat;" 2>/dev/null || print_warning "Database might already exist"
    
    # Create user if it doesn't exist
    sudo -u postgres psql -c "CREATE USER dynamic_chat_user WITH PASSWORD 'your_secure_password';" 2>/dev/null || print_warning "User might already exist"
    
    # Grant privileges
    sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE dynamic_chat TO dynamic_chat_user;"
    sudo -u postgres psql -c "ALTER USER dynamic_chat_user CREATEDB;"
    
    print_success "Database setup completed"
}

# Function to clone repository if it doesn't exist
clone_repository() {
    if [ ! -d "$APP_DIR" ]; then
        print_status "Cloning repository..."
        sudo mkdir -p $(dirname $APP_DIR)
        sudo git clone $GIT_REPO $(dirname $APP_DIR)
        sudo chown -R $USER:$USER $(dirname $APP_DIR)
        print_success "Repository cloned successfully"
    else
        print_status "Repository already exists"
    fi
}

# Main deployment function
main() {
    print_status "🚀 Starting deployment of Dynamic Chat Server..."
    
    # Update system packages
    print_status "Updating system packages..."
    sudo apt-get update
    
    # Install required software
    install_nodejs
    install_postgresql
    install_redis
    install_pm2
    
    # Setup database
    setup_database
    
    # Clone repository if needed
    clone_repository
    
    # Navigate to app directory
    print_status "📁 Navigating to $APP_DIR..."
    cd $APP_DIR
    
    # Pull latest code
    print_status "📥 Pulling latest code from Git branch '$BRANCH'..."
    git fetch origin
    git reset --hard origin/$BRANCH
    
    # Check for .env file
    if [ ! -f ".env" ]; then
        print_error ".env file not found!"
        print_warning "Please create .env file with required environment variables"
        print_status "You can copy .env.example and modify it:"
        print_status "cp .env.example .env"
        print_status "nano .env"
        exit 1
    fi
    
    # Load environment variables
    print_status "🔐 Loading environment variables from .env..."
    export $(grep -v '^#' .env | xargs)
    
    # Install dependencies
    print_status "📦 Installing dependencies..."
    npm install
    
    # Verify NestJS CLI is installed
    if [ ! -f "node_modules/.bin/nest" ]; then
        print_error "NestJS CLI not found. Installing @nestjs/cli..."
        npm install @nestjs/cli --save-dev
    fi
    
    # Generate Prisma client
    print_status "🔧 Generating Prisma client..."
    npx prisma generate
    
    # Run database migrations
    print_status "🗄️ Running database migrations..."
    npx prisma migrate deploy
    
    # Build the project
    print_status "🛠️ Building NestJS app..."
    npm run build
    
    # Verify build was successful
    if [ ! -f "dist/main.js" ]; then
        print_error "Build failed! dist/main.js not found"
        print_status "Trying alternative build method..."
        npx nest build
    fi
    
    # Stop existing PM2 process if running
    if pm2 list | grep -q "$APP_NAME"; then
        print_status "🛑 Stopping existing PM2 process..."
        pm2 stop $APP_NAME
        pm2 delete $APP_NAME
    fi
    
    # Start PM2 process
    print_status "🚀 Starting PM2 process..."
    pm2 start $ENTRY_FILE --name $APP_NAME --node-args="--max-old-space-size=2048"
    
    # Save PM2 configuration
    print_status "💾 Saving PM2 process list..."
    pm2 save
    
    # Setup PM2 startup
    print_status "🔁 Setting up PM2 to auto-start on reboot..."
    pm2 startup | tail -n 1 | bash
    
    # Show PM2 status
    print_success "✅ Deployment complete! App '$APP_NAME' is running."
    pm2 status
    
    # Show application logs
    print_status "📋 Recent application logs:"
    pm2 logs $APP_NAME --lines 20
    
    print_success "🎉 Deployment completed successfully!"
    print_status "Your app is running on port $PORT"
    print_status "Check logs with: pm2 logs $APP_NAME"
    print_status "Restart app with: pm2 restart $APP_NAME"
}

# Run main function
main "$@"
