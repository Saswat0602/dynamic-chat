# 🌐 Nginx + SSL Setup Guide for EC2

## 📋 Overview
This guide will help you set up Nginx as a reverse proxy with SSL certificates for your API domain `https://api.saswatranjan.site/`

## 🔍 Step 1: Check Current Nginx Setup

### 1.1 Check if Nginx is Installed
```bash
# Check if Nginx is installed
nginx -v

# Check Nginx status
sudo systemctl status nginx

# Check if Nginx is running
sudo systemctl is-active nginx
```

### 1.2 Check Current Nginx Configuration
```bash
# Check Nginx configuration files
ls -la /etc/nginx/

# Check main configuration
cat /etc/nginx/nginx.conf

# Check sites-available
ls -la /etc/nginx/sites-available/

# Check sites-enabled
ls -la /etc/nginx/sites-enabled/

# Check current configuration syntax
sudo nginx -t
```

### 1.3 Check Current Ports and Processes
```bash
# Check what's running on port 80 and 443
sudo netstat -tlnp | grep :80
sudo netstat -tlnp | grep :443

# Check Nginx processes
ps aux | grep nginx
```

## 🚀 Step 2: Install Nginx (if not installed)

### 2.1 Install Nginx
```bash
# Update package list
sudo apt-get update

# Install Nginx
sudo apt-get install -y nginx

# Start and enable Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Check status
sudo systemctl status nginx
```

### 2.2 Configure Firewall
```bash
# Allow HTTP and HTTPS traffic
sudo ufw allow 'Nginx Full'
sudo ufw allow OpenSSH
sudo ufw enable

# Check firewall status
sudo ufw status
```

## 🔧 Step 3: Configure Nginx for Your API

### 3.1 Create Nginx Configuration
```bash
# Create configuration file for your API
sudo nano /etc/nginx/sites-available/api.saswatranjan.site
```

### 3.2 Add Configuration Content
```nginx
# HTTP Configuration (will redirect to HTTPS)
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
    
    # Static files (if any)
    location /static/ {
        alias /var/www/static/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # Logging
    access_log /var/log/nginx/api.saswatranjan.site.access.log;
    error_log /var/log/nginx/api.saswatranjan.site.error.log;
}
```

### 3.3 Enable the Site
```bash
# Create symbolic link to enable the site
sudo ln -s /etc/nginx/sites-available/api.saswatranjan.site /etc/nginx/sites-enabled/

# Remove default site (optional)
sudo rm /etc/nginx/sites-enabled/default

# Test Nginx configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

## 🔒 Step 4: Install and Configure Certbot

### 4.1 Install Certbot
```bash
# Install Certbot and Nginx plugin
sudo apt-get install -y certbot python3-certbot-nginx

# Verify installation
certbot --version
```

### 4.2 Obtain SSL Certificate
```bash
# Get SSL certificate for your domain
sudo certbot --nginx -d api.saswatranjan.site

# Follow the prompts:
# - Enter email address
# - Agree to terms
# - Choose whether to share email with EFF
# - Choose redirect option (recommended: redirect HTTP to HTTPS)
```

### 4.3 Verify Certificate
```bash
# Check certificate status
sudo certbot certificates

# Test certificate renewal
sudo certbot renew --dry-run
```

## 🔧 Step 5: Configure Auto-Renewal

### 5.1 Set up Cron Job
```bash
# Edit crontab
sudo crontab -e

# Add this line to renew certificates automatically
0 12 * * * /usr/bin/certbot renew --quiet
```

### 5.2 Test Renewal
```bash
# Test the renewal process
sudo certbot renew --dry-run
```

## 🧪 Step 6: Test Your Setup

### 6.1 Test HTTP to HTTPS Redirect
```bash
# Test HTTP redirect
curl -I http://api.saswatranjan.site

# Should return 301 redirect to HTTPS
```

### 6.2 Test HTTPS Connection
```bash
# Test HTTPS connection
curl -I https://api.saswatranjan.site

# Test your API endpoint
curl https://api.saswatranjan.site/health
```

### 6.3 Test SSL Certificate
```bash
# Check SSL certificate details
openssl s_client -connect api.saswatranjan.site:443 -servername api.saswatranjan.site

# Check certificate expiration
echo | openssl s_client -servername api.saswatranjan.site -connect api.saswatranjan.site:443 2>/dev/null | openssl x509 -noout -dates
```

## 🔍 Step 7: Monitoring and Logs

### 7.1 Check Nginx Logs
```bash
# Access logs
sudo tail -f /var/log/nginx/api.saswatranjan.site.access.log

# Error logs
sudo tail -f /var/log/nginx/api.saswatranjan.site.error.log

# General Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### 7.2 Monitor Nginx Status
```bash
# Check Nginx status
sudo systemctl status nginx

# Check Nginx processes
ps aux | grep nginx

# Check configuration
sudo nginx -t
```

## 🛠️ Step 8: Troubleshooting

### 8.1 Common Issues and Solutions

#### Issue: Nginx won't start
```bash
# Check configuration syntax
sudo nginx -t

# Check for port conflicts
sudo netstat -tlnp | grep :80
sudo netstat -tlnp | grep :443

# Check error logs
sudo tail -f /var/log/nginx/error.log
```

#### Issue: SSL certificate not working
```bash
# Check certificate files
sudo ls -la /etc/letsencrypt/live/api.saswatranjan.site/

# Verify certificate
sudo certbot certificates

# Test renewal
sudo certbot renew --dry-run
```

#### Issue: API not accessible
```bash
# Check if your app is running
pm2 status

# Check if app is listening on port 5050
sudo netstat -tlnp | grep :5050

# Test local connection
curl http://localhost:5050
```

## 📊 Step 9: Performance Optimization

### 9.1 Nginx Performance Tuning
```bash
# Edit main Nginx configuration
sudo nano /etc/nginx/nginx.conf
```

Add these optimizations:
```nginx
# Add to http block
worker_processes auto;
worker_connections 1024;

# Enable gzip compression
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

# Enable caching
open_file_cache max=1000 inactive=20s;
open_file_cache_valid 30s;
open_file_cache_min_uses 2;
open_file_cache_errors on;
```

### 9.2 Reload Configuration
```bash
# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

## 🚀 Step 10: Complete Setup Commands

### 10.1 One-Command Setup (if starting fresh)
```bash
# Complete setup script
sudo apt-get update && \
sudo apt-get install -y nginx certbot python3-certbot-nginx && \
sudo systemctl start nginx && \
sudo systemctl enable nginx && \
sudo ufw allow 'Nginx Full' && \
sudo ufw allow OpenSSH && \
sudo ufw enable && \
echo "Nginx and Certbot installed successfully!"
```

### 10.2 Quick Health Check
```bash
# Check everything is working
echo "=== Nginx Status ===" && \
sudo systemctl status nginx --no-pager && \
echo "=== SSL Certificate ===" && \
sudo certbot certificates && \
echo "=== Test HTTPS ===" && \
curl -I https://api.saswatranjan.site
```

## 📋 Step 11: Security Checklist

### 11.1 Security Headers (already included in config)
- ✅ X-Frame-Options
- ✅ X-XSS-Protection
- ✅ X-Content-Type-Options
- ✅ Referrer-Policy
- ✅ Content-Security-Policy

### 11.2 Additional Security
```bash
# Hide Nginx version
sudo nano /etc/nginx/nginx.conf
# Add: server_tokens off;

# Set up fail2ban for Nginx
sudo apt-get install -y fail2ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

## 🎯 Quick Reference Commands

```bash
# Check Nginx status
sudo systemctl status nginx

# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx

# Check SSL certificates
sudo certbot certificates

# Renew certificates
sudo certbot renew

# View logs
sudo tail -f /var/log/nginx/api.saswatranjan.site.access.log

# Test API
curl https://api.saswatranjan.site/health
```

Your API will now be accessible at `https://api.saswatranjan.site/` with SSL encryption! 🚀🔒
