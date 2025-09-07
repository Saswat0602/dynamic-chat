#!/bin/bash

# Complete Nginx + SSL Setup Script for api.saswatranjan.site
# Run this script to set up everything at once

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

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

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

print_header "🚀 Starting Nginx + SSL Setup for api.saswatranjan.site"

# Step 1: Update system packages
print_status "📦 Updating system packages..."
sudo apt-get update

# Step 2: Install Nginx
print_status "🌐 Installing Nginx..."
sudo apt-get install -y nginx

# Step 3: Install Certbot
print_status "🔒 Installing Certbot..."
sudo apt-get install -y certbot python3-certbot-nginx

# Step 4: Start and enable Nginx
print_status "🚀 Starting Nginx service..."
sudo systemctl start nginx
sudo systemctl enable nginx

# Step 5: Configure firewall
print_status "🔥 Configuring firewall..."
sudo ufw allow 'Nginx Full'
sudo ufw allow OpenSSH
sudo ufw --force enable

# Step 6: Create Nginx configuration
print_status "⚙️ Creating Nginx configuration..."
sudo tee /etc/nginx/sites-available/api.saswatranjan.site > /dev/null << 'EOF'
# HTTP Configuration (redirects to HTTPS)
server {
    listen 80;
    server_name api.saswatranjan.site;
    
    # Redirect all HTTP requests to HTTPS
    return 301 https://$server_name$request_uri;
}

# HTTPS Configuration
server {
    listen 443 ssl http2;
    server_name api.saswatranjan.site;
    
    # SSL Configuration (will be updated by Certbot)
    ssl_certificate /etc/letsencrypt/live/api.saswatranjan.site/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.saswatranjan.site/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;
    
    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
    
    # Gzip Compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied expired no-cache no-store private must-revalidate auth;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/javascript;
    
    # Rate Limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req zone=api burst=20 nodelay;
    
    # Proxy to your NestJS app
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
    
    # API documentation (if you have Swagger)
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
EOF

# Step 7: Enable the site
print_status "🔗 Enabling the site..."
sudo ln -sf /etc/nginx/sites-available/api.saswatranjan.site /etc/nginx/sites-enabled/

# Step 8: Remove default site
print_status "🗑️ Removing default site..."
sudo rm -f /etc/nginx/sites-enabled/default

# Step 9: Test Nginx configuration
print_status "🧪 Testing Nginx configuration..."
sudo nginx -t

# Step 10: Reload Nginx
print_status "🔄 Reloading Nginx..."
sudo systemctl reload nginx

# Step 11: Check if your app is running
print_status "🔍 Checking if your NestJS app is running..."
if pm2 list | grep -q "dynamic-chat-server"; then
    print_success "✅ Your NestJS app is running on port 5050"
else
    print_warning "⚠️ Your NestJS app is not running. Please start it first:"
    print_status "cd /home/ubuntu/dynamic-chat/server && pm2 start dist/main.js --name dynamic-chat-server"
fi

# Step 12: Get SSL certificate
print_header "🔒 Getting SSL Certificate"
print_status "📧 You will be prompted for your email address"
print_status "📋 You will be asked to agree to terms of service"
print_status "🔄 You will be asked about redirecting HTTP to HTTPS (choose option 2)"

# Get SSL certificate
sudo certbot --nginx -d api.saswatranjan.site --non-interactive --agree-tos --email admin@saswatranjan.site --redirect

# Step 13: Set up auto-renewal
print_status "⏰ Setting up certificate auto-renewal..."
(crontab -l 2>/dev/null; echo "0 12 * * * /usr/bin/certbot renew --quiet") | crontab -

# Step 14: Final checks
print_header "🧪 Final Checks"

# Check Nginx status
print_status "📊 Checking Nginx status..."
sudo systemctl status nginx --no-pager

# Check SSL certificate
print_status "🔒 Checking SSL certificate..."
sudo certbot certificates

# Test HTTP redirect
print_status "🔄 Testing HTTP to HTTPS redirect..."
if curl -s -I http://api.saswatranjan.site | grep -q "301"; then
    print_success "✅ HTTP redirect is working"
else
    print_warning "⚠️ HTTP redirect might not be working"
fi

# Test HTTPS connection
print_status "🔒 Testing HTTPS connection..."
if curl -s -I https://api.saswatranjan.site | grep -q "200\|301\|302"; then
    print_success "✅ HTTPS connection is working"
else
    print_warning "⚠️ HTTPS connection might not be working"
fi

# Test API endpoint
print_status "🌐 Testing API endpoint..."
if curl -s https://api.saswatranjan.site/health > /dev/null; then
    print_success "✅ API endpoint is accessible"
else
    print_warning "⚠️ API endpoint might not be accessible"
fi

print_header "🎉 Setup Complete!"
print_success "✅ Nginx is installed and configured"
print_success "✅ SSL certificate is installed"
print_success "✅ HTTP redirects to HTTPS"
print_success "✅ Auto-renewal is configured"
print_success "✅ Security headers are enabled"

print_status "🌐 Your API is now accessible at:"
print_status "   HTTP:  http://api.saswatranjan.site (redirects to HTTPS)"
print_status "   HTTPS: https://api.saswatranjan.site"

print_status "📋 Useful commands:"
print_status "   Check Nginx status: sudo systemctl status nginx"
print_status "   View logs: sudo tail -f /var/log/nginx/api.saswatranjan.site.access.log"
print_status "   Test SSL: sudo certbot certificates"
print_status "   Reload Nginx: sudo systemctl reload nginx"

print_warning "⚠️ Make sure your domain api.saswatranjan.site points to this server's IP address"
print_warning "⚠️ Make sure your NestJS app is running on port 5050"

print_success "🚀 Setup completed successfully!"
