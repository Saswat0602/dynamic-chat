# 🚀 Dynamic Chat Server - EC2 Deployment Guide

## 📋 Prerequisites
- EC2 instance running Ubuntu 20.04+ or 22.04+
- SSH access to your EC2 instance
- Your GitHub repository: `https://github.com/Saswat0602/dynamic-chat.git`

## 🎯 Step-by-Step Deployment Process

### Step 1: Connect to Your EC2 Instance
```bash
# Connect to your EC2 instance
ssh -i your-key.pem ubuntu@your-ec2-ip-address

# Example:
# ssh -i my-key.pem ubuntu@3.15.123.45
```

### Step 2: Clone the Repository
```bash
# Clone your repository
git clone https://github.com/Saswat0602/dynamic-chat.git

# Navigate to the server directory
cd dynamic-chat/server

# Make the deployment script executable
chmod +x deploy.sh
chmod +x monitor.sh
```

### Step 3: Create Environment File
```bash
# Create .env file from template
cp .env.example .env

# Edit the .env file with your actual values
nano .env
```

### Step 4: Configure Environment Variables
**IMPORTANT:** Update these critical values in your `.env` file:

```env
# Database Configuration
DATABASE_URL="postgresql://dynamic_chat_user:your_secure_password@localhost:5432/dynamic_chat?schema=public"

# JWT Secrets (Generate strong random strings)
JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random
JWT_REFRESH_SECRET=your_super_secret_refresh_jwt_key_here

# Email Configuration (for OTP)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Cloudinary (for image uploads)
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# CORS Origins (your frontend domains)
CORS_ORIGINS=http://localhost:3000,https://your-frontend-domain.com
```

### Step 5: Run the Deployment Script
```bash
# Run the automated deployment script
./deploy.sh
```

**What the script does automatically:**
- ✅ Installs Node.js 22 LTS
- ✅ Installs PostgreSQL and creates database
- ✅ Installs Redis
- ✅ Installs PM2 globally
- ✅ Sets up database user and permissions
- ✅ Runs Prisma migrations
- ✅ Builds your NestJS app
- ✅ Starts your app with PM2

### Step 6: Verify Deployment
```bash
# Check if your app is running
pm2 status

# View recent logs
./monitor.sh logs

# Check for any errors
./monitor.sh errors
```

### Step 7: Configure Security Group
**In AWS Console:**
1. Go to EC2 → Security Groups
2. Find your instance's security group
3. Add inbound rule:
   - Type: Custom TCP
   - Port: 5050
   - Source: 0.0.0.0/0 (or your specific IP)

### Step 8: Test Your Deployment
```bash
# Test locally on the server
curl http://localhost:5050

# Test from external (replace with your EC2 IP)
curl http://your-ec2-ip:5050
```

## 🔧 Post-Deployment Commands

### Monitor Your App
```bash
# View live logs
./monitor.sh live

# Check app status
./monitor.sh status

# View system resources
./monitor.sh resources

# Check database connection
./monitor.sh database

# Check Redis connection
./monitor.sh redis

# Show comprehensive status
./monitor.sh full
```

### Manage Your App
```bash
# Restart app
pm2 restart dynamic-chat-server

# Stop app
pm2 stop dynamic-chat-server

# Start app
pm2 start dynamic-chat-server

# View logs
pm2 logs dynamic-chat-server

# Monitor in real-time
pm2 monit
```

## 🚨 Troubleshooting

### Common Issues and Solutions

#### 1. App Not Starting
```bash
# Check logs for errors
./monitor.sh errors

# Check if all services are running
./monitor.sh full

# Restart the app
pm2 restart dynamic-chat-server
```

#### 2. Database Connection Issues
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Check database connection
./monitor.sh database

# Restart PostgreSQL
sudo systemctl restart postgresql
```

#### 3. Redis Connection Issues
```bash
# Check Redis status
sudo systemctl status redis-server

# Check Redis connection
./monitor.sh redis

# Restart Redis
sudo systemctl restart redis-server
```

#### 4. Port Already in Use
```bash
# Check what's using port 5050
sudo netstat -tlnp | grep :5050

# Kill the process if needed
sudo kill -9 <PID>
```

#### 5. Environment Variables Not Loading
```bash
# Check if .env file exists
ls -la .env

# Verify .env file content
cat .env

# Restart app after .env changes
pm2 restart dynamic-chat-server
```

## 📊 Monitoring Commands Reference

| Command | Description |
|---------|-------------|
| `./monitor.sh status` | Show app status |
| `./monitor.sh logs` | Show recent logs |
| `./monitor.sh errors` | Show error logs only |
| `./monitor.sh live` | Show live logs (follow mode) |
| `./monitor.sh resources` | Show system resources |
| `./monitor.sh database` | Check database status |
| `./monitor.sh redis` | Check Redis status |
| `./monitor.sh network` | Show network connections |
| `./monitor.sh full` | Show comprehensive status |
| `./monitor.sh search 'error'` | Search logs for pattern |
| `./monitor.sh restart` | Restart app and show logs |

## 🔄 Updating Your App

### For Code Updates
```bash
# Pull latest changes
git pull origin main

# Restart the app (PM2 will auto-reload)
pm2 restart dynamic-chat-server

# Check logs
./monitor.sh logs
```

### For Environment Changes
```bash
# Edit .env file
nano .env

# Restart app to load new environment
pm2 restart dynamic-chat-server

# Check logs
./monitor.sh logs
```

## 🛡️ Security Best Practices

1. **Use strong passwords** in your .env file
2. **Limit CORS origins** to your actual domains
3. **Use HTTPS** in production (set up nginx + SSL)
4. **Regular updates** of system packages
5. **Monitor logs** regularly for suspicious activity

## 📱 Access Your App

- **API Endpoint:** `http://your-ec2-ip:5050`
- **API Documentation:** `http://your-ec2-ip:5050/api` (if Swagger is enabled)
- **Health Check:** `http://your-ec2-ip:5050/health`

## 🎉 Success!

Your Dynamic Chat Server is now deployed and running on EC2! 

The app will:
- ✅ Start automatically on server reboot
- ✅ Restart automatically if it crashes
- ✅ Run in the background (independent of terminal)
- ✅ Be accessible from anywhere on the internet

## 📞 Need Help?

If you encounter any issues:
1. Check the logs: `./monitor.sh logs`
2. Check for errors: `./monitor.sh errors`
3. Verify all services: `./monitor.sh full`
4. Check the troubleshooting section above
