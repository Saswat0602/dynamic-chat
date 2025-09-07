# 🗄️ AWS RDS Setup Guide for Dynamic Chat Server

## 📋 Overview
This guide will help you set up AWS RDS (PostgreSQL) for your Dynamic Chat Server and configure the necessary security groups and connections.

## 🚀 Step 1: Create RDS Instance

### 1.1 Access RDS Console
1. Go to **AWS Console** → **RDS**
2. Click **"Create database"**

### 1.2 Database Configuration
```
Engine type: PostgreSQL
Version: PostgreSQL 15.x (or latest)
Templates: Free tier (for testing) or Production
```

### 1.3 Settings
```
DB instance identifier: dynamic-chat-db
Master username: postgres
Master password: [Create a strong password]
```

### 1.4 Instance Configuration
```
DB instance class: db.t3.micro (free tier) or db.t3.small (production)
Storage type: General Purpose SSD (gp2)
Allocated storage: 20 GB (minimum)
```

### 1.5 Connectivity
```
VPC: Default VPC (or your custom VPC)
Subnet group: default
Public access: Yes (for EC2 access)
VPC security groups: Create new
Security group name: dynamic-chat-rds-sg
```

### 1.6 Additional Configuration
```
Initial database name: dynamic_chat
Backup retention: 7 days
Monitoring: Enhanced monitoring (optional)
```

## 🔒 Step 2: Configure Security Groups

### 2.1 RDS Security Group (Inbound Rules)
| Type | Protocol | Port | Source | Description |
|------|----------|------|--------|-------------|
| PostgreSQL | TCP | 5432 | EC2 Security Group ID | Allow EC2 access |
| PostgreSQL | TCP | 5432 | Your IP | Allow local access (optional) |

### 2.2 EC2 Security Group (Inbound Rules)
| Type | Protocol | Port | Source | Description |
|------|----------|------|--------|-------------|
| SSH | TCP | 22 | Your IP | SSH access |
| Custom TCP | TCP | 5050 | 0.0.0.0/0 | Your NestJS app |
| HTTP | TCP | 80 | 0.0.0.0/0 | HTTP traffic |
| HTTPS | TCP | 443 | 0.0.0.0/0 | HTTPS traffic |

### 2.3 How to Find Security Group IDs
```bash
# Find your EC2 instance's security group
1. Go to EC2 → Instances
2. Select your instance
3. Go to Security tab
4. Note the Security Group ID (e.g., sg-12345678)

# Find your RDS security group
1. Go to RDS → Databases
2. Select your database
3. Go to Connectivity & security tab
4. Note the Security Group ID
```

## 🔧 Step 3: Update Environment Variables

### 3.1 Get RDS Endpoint
1. Go to **RDS** → **Databases**
2. Select your database
3. Copy the **Endpoint** (e.g., `dynamic-chat-db.abc123.us-east-1.rds.amazonaws.com`)

### 3.2 Update .env File
```env
# RDS Database Configuration
DATABASE_URL="postgresql://postgres:your_password@dynamic-chat-db.abc123.us-east-1.rds.amazonaws.com:5432/dynamic_chat?schema=public"

# Alternative format
DB_HOST=dynamic-chat-db.abc123.us-east-1.rds.amazonaws.com
DB_PORT=5432
DB_NAME=dynamic_chat
DB_USER=postgres
DB_PASSWORD=your_password
```

## 🚀 Step 4: Update Deploy Script for RDS

### 4.1 Modify deploy.sh
Update the `setup_database()` function to skip local database setup:

```bash
# Function to setup database (skip for RDS)
setup_database() {
    print_status "Using RDS database - skipping local setup..."
    print_success "Database configuration will be handled by RDS"
}
```

### 4.2 Remove Local PostgreSQL Installation
Comment out or remove the PostgreSQL installation:

```bash
# install_postgresql  # Comment this out for RDS
```

## 🔍 Step 5: Test RDS Connection

### 5.1 Install PostgreSQL Client (on EC2)
```bash
# Install PostgreSQL client
sudo apt-get update
sudo apt-get install -y postgresql-client

# Test connection
psql -h your-rds-endpoint.amazonaws.com -U postgres -d dynamic_chat
```

### 5.2 Test from Your App
```bash
# Run Prisma commands to test connection
npx prisma db push
npx prisma generate
```

## 📊 Step 6: RDS Monitoring and Management

### 6.1 RDS Monitoring
```bash
# Check RDS status
aws rds describe-db-instances --db-instance-identifier dynamic-chat-db

# Check RDS logs
aws rds describe-db-log-files --db-instance-identifier dynamic-chat-db
```

### 6.2 Database Management
```bash
# Connect to RDS
psql -h your-rds-endpoint.amazonaws.com -U postgres -d dynamic_chat

# Run Prisma migrations
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate
```

## 🛡️ Step 7: Security Best Practices

### 7.1 RDS Security
- ✅ Use strong passwords
- ✅ Enable encryption at rest
- ✅ Use VPC security groups
- ✅ Regular backups
- ✅ Monitor access logs

### 7.2 Network Security
- ✅ Use private subnets for RDS (recommended)
- ✅ Restrict security group access
- ✅ Use SSL connections
- ✅ Regular security updates

## 🔧 Step 8: Troubleshooting

### 8.1 Connection Issues
```bash
# Check if RDS is accessible
telnet your-rds-endpoint.amazonaws.com 5432

# Check security group rules
aws ec2 describe-security-groups --group-ids sg-your-rds-sg-id

# Check VPC configuration
aws ec2 describe-vpcs
```

### 8.2 Common Errors
```bash
# Error: Connection refused
# Solution: Check security group rules

# Error: Authentication failed
# Solution: Verify username/password

# Error: Database does not exist
# Solution: Create database manually or check migrations
```

## 📋 Step 9: Production Considerations

### 9.1 RDS Configuration
- Use **Multi-AZ** for high availability
- Enable **automated backups**
- Set up **read replicas** for scaling
- Configure **parameter groups** for optimization

### 9.2 Monitoring
- Set up **CloudWatch alarms**
- Monitor **CPU, memory, and storage**
- Track **connection counts**
- Monitor **slow queries**

## 🎯 Step 10: Complete Deployment with RDS

### 10.1 Updated Deployment Process
```bash
# 1. Create RDS instance (follow steps 1-3)
# 2. Update .env file with RDS endpoint
# 3. Update security groups
# 4. Run deployment script
./deploy.sh

# 5. Test connection
./monitor.sh database
```

### 10.2 Environment Variables for RDS
```env
# RDS Configuration
DATABASE_URL="postgresql://postgres:your_password@your-rds-endpoint.amazonaws.com:5432/dynamic_chat?schema=public"

# Redis (still local or ElastiCache)
REDIS_URL=redis://localhost:6379

# Other configurations remain the same
JWT_SECRET=your_jwt_secret
EMAIL_USER=your_email
# ... etc
```

## 🚨 Important Notes

### ✅ Do This:
- Use strong passwords for RDS
- Configure security groups properly
- Enable encryption at rest
- Set up regular backups
- Monitor RDS performance

### ❌ Don't Do This:
- Don't use default passwords
- Don't open RDS to 0.0.0.0/0
- Don't skip security group configuration
- Don't forget to test connections

## 📞 Support

If you encounter issues:
1. Check RDS status in AWS Console
2. Verify security group rules
3. Test database connection
4. Check application logs: `./monitor.sh logs`
5. Review this guide for troubleshooting steps

Your Dynamic Chat Server will now use AWS RDS for database storage with proper security and scalability! 🚀
