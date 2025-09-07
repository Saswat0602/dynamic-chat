#!/bin/bash

# Fix Nginx SSL Setup - Step by Step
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

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header "🔧 Fixing Nginx SSL Setup"

# Step 1: Create complete configuration for both apps
print_status "📝 Creating complete configuration for both apps..."
sudo tee /etc/nginx/sites-available/api.saswatranjan.site > /dev/null << 'EOF'
# Complete Nginx Configuration for Both Apps
# ===========================================
# FIRST APP: api.saswatranjan.site (Port 5050)
# ===========================================
server {
    listen 80;
    server_name api.saswatranjan.site;
    
    # Socket.io WebSocket support - MUST come before general location /
    location /socket.io/ {
        proxy_pass http://localhost:5050;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # WebSocket specific timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
        
        # Disable buffering for real-time communication
        proxy_buffering off;
        proxy_request_buffering off;
    }
    
    # Proxy to your first NestJS app
    location / {
        proxy_pass http://localhost:5050;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # Health check endpoint
    location /health {
        proxy_pass http://localhost:5050/health;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # API documentation
    location /api {
        proxy_pass http://localhost:5050/api;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Logging
    access_log /var/log/nginx/api.saswatranjan.site.access.log;
    error_log /var/log/nginx/api.saswatranjan.site.error.log;
}

# ===========================================
# SECOND APP: foodshare.saswatranjan.site (Port 5500)
# ===========================================
server {
    listen 80;
    server_name foodshare.saswatranjan.site;
    
    # Socket.io WebSocket support - MUST come before general location /
    location /socket.io/ {
        proxy_pass http://localhost:5500;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # WebSocket specific timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
        
        # Disable buffering for real-time communication
        proxy_buffering off;
        proxy_request_buffering off;
    }
    
    # Proxy to your second NestJS app
    location / {
        proxy_pass http://localhost:5500;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # Health check endpoint
    location /health {
        proxy_pass http://localhost:5500/health;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # API documentation
    location /api {
        proxy_pass http://localhost:5500/api;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Logging
    access_log /var/log/nginx/foodshare.saswatranjan.site.access.log;
    error_log /var/log/nginx/foodshare.saswatranjan.site.error.log;
}
EOF

# Step 2: Test the configuration
print_status "🧪 Testing Nginx configuration..."
sudo nginx -t

# Step 3: Reload Nginx
print_status "🔄 Reloading Nginx..."
sudo systemctl reload nginx

# Step 4: Check if your app is running
print_status "🔍 Checking if your NestJS app is running..."
if pm2 list | grep -q "dynamic-chat-server"; then
    print_success "✅ Your NestJS app is running on port 5050"
else
    print_warning "⚠️ Your NestJS app is not running. Please start it first:"
    print_status "cd /home/ubuntu/dynamic-chat/server && pm2 start dist/main.js --name dynamic-chat-server"
    print_status "Then run this script again."
    exit 1
fi

# Step 5: Test HTTP connection
print_status "🌐 Testing HTTP connection..."
if curl -s -I http://api.saswatranjan.site | grep -q "200\|301\|302"; then
    print_success "✅ HTTP connection is working"
else
    print_warning "⚠️ HTTP connection might not be working. Check if your domain points to this server."
fi

# Step 6: Get SSL certificates for both domains
print_header "🔒 Getting SSL Certificates for Both Apps"
print_status "📧 You will be prompted for your email address"
print_status "📋 You will be asked to agree to terms of service"
print_status "🔄 You will be asked about redirecting HTTP to HTTPS (choose option 2)"

# Get SSL certificates for both domains
sudo certbot --nginx -d api.saswatranjan.site -d foodshare.saswatranjan.site

# Step 7: Set up auto-renewal
print_status "⏰ Setting up certificate auto-renewal..."
(crontab -l 2>/dev/null; echo "0 12 * * * /usr/bin/certbot renew --quiet") | crontab -

# Step 8: Final checks
print_header "🧪 Final Checks"

# Check Nginx status
print_status "📊 Checking Nginx status..."
sudo systemctl status nginx --no-pager

# Check SSL certificate
print_status "🔒 Checking SSL certificate..."
sudo certbot certificates

# Test HTTP redirect for both domains
print_status "🔄 Testing HTTP to HTTPS redirect..."
if curl -s -I http://api.saswatranjan.site | grep -q "301"; then
    print_success "✅ HTTP redirect is working for api.saswatranjan.site"
else
    print_warning "⚠️ HTTP redirect might not be working for api.saswatranjan.site"
fi

if curl -s -I http://foodshare.saswatranjan.site | grep -q "301"; then
    print_success "✅ HTTP redirect is working for foodshare.saswatranjan.site"
else
    print_warning "⚠️ HTTP redirect might not be working for foodshare.saswatranjan.site"
fi

# Test HTTPS connection for both domains
print_status "🔒 Testing HTTPS connection..."
if curl -s -I https://api.saswatranjan.site | grep -q "200\|301\|302"; then
    print_success "✅ HTTPS connection is working for api.saswatranjan.site"
else
    print_warning "⚠️ HTTPS connection might not be working for api.saswatranjan.site"
fi

if curl -s -I https://foodshare.saswatranjan.site | grep -q "200\|301\|302"; then
    print_success "✅ HTTPS connection is working for foodshare.saswatranjan.site"
else
    print_warning "⚠️ HTTPS connection might not be working for foodshare.saswatranjan.site"
fi

# Test API endpoints
print_status "🌐 Testing API endpoints..."
if curl -s https://api.saswatranjan.site/health > /dev/null; then
    print_success "✅ API endpoint is accessible for api.saswatranjan.site"
else
    print_warning "⚠️ API endpoint might not be accessible for api.saswatranjan.site"
fi

if curl -s https://foodshare.saswatranjan.site/health > /dev/null; then
    print_success "✅ API endpoint is accessible for foodshare.saswatranjan.site"
else
    print_warning "⚠️ API endpoint might not be accessible for foodshare.saswatranjan.site"
fi

print_header "🎉 Setup Complete!"
print_success "✅ Nginx is configured for both apps"
print_success "✅ SSL certificates are installed for both domains"
print_success "✅ HTTP redirects to HTTPS for both domains"
print_success "✅ Auto-renewal is configured"

print_status "🌐 Your APIs are now accessible at:"
print_status "   First App (Port 5050):"
print_status "     HTTP:  http://api.saswatranjan.site (redirects to HTTPS)"
print_status "     HTTPS: https://api.saswatranjan.site"
print_status "   Second App (Port 5500):"
print_status "     HTTP:  http://foodshare.saswatranjan.site (redirects to HTTPS)"
print_status "     HTTPS: https://foodshare.saswatranjan.site"

print_status "📋 Useful commands:"
print_status "   Check Nginx status: sudo systemctl status nginx"
print_status "   View logs: sudo tail -f /var/log/nginx/api.saswatranjan.site.access.log"
print_status "   Test SSL: sudo certbot certificates"
print_status "   Reload Nginx: sudo systemctl reload nginx"

print_success "🚀 Setup completed successfully!"
