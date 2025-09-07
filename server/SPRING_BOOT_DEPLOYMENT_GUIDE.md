# ☕ Spring Boot EC2 Deployment Guide with PM2

## 📋 Overview
This guide covers deploying a Spring Boot application on AWS EC2 using PM2 as a process manager, including database setup, security configurations, and monitoring.

## 🚀 Step 1: Prerequisites
- EC2 instance running Ubuntu 20.04+ or 22.04+
- SSH access to your EC2 instance
- Spring Boot application (JAR file)
- Java 17+ (recommended) or Java 11+

## 🔧 Step 2: Create Deployment Script

### 2.1 Create `deploy-springboot.sh`
```bash
#!/bin/bash

# Exit on any error
set -e

# === CONFIG ===
APP_NAME="spring-boot-app"                    # PM2 process name
APP_DIR="/home/ubuntu/spring-boot-app"        # Path to your Spring Boot app
JAR_FILE="app.jar"                           # Your JAR file name
BRANCH="main"                                # Git branch to pull from
GIT_REPO="https://github.com/yourusername/your-spring-boot-repo.git"
JAVA_VERSION="17"                            # Java version
PORT="8080"                                  # Application port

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

# Function to install Java
install_java() {
    if ! command_exists java; then
        print_status "Installing Java $JAVA_VERSION..."
        sudo apt-get update
        sudo apt-get install -y openjdk-${JAVA_VERSION}-jdk
        print_success "Java installed successfully"
    else
        print_status "Java is already installed: $(java --version | head -n 1)"
    fi
}

# Function to install Maven (if needed)
install_maven() {
    if ! command_exists mvn; then
        print_status "Installing Maven..."
        sudo apt-get install -y maven
        print_success "Maven installed successfully"
    else
        print_status "Maven is already installed: $(mvn --version | head -n 1)"
    fi
}

# Function to install PostgreSQL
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

# Function to install PM2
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
    sudo -u postgres psql -c "CREATE DATABASE spring_boot_app;" 2>/dev/null || print_warning "Database might already exist"
    
    # Create user if it doesn't exist
    sudo -u postgres psql -c "CREATE USER spring_user WITH PASSWORD 'your_secure_password';" 2>/dev/null || print_warning "User might already exist"
    
    # Grant privileges
    sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE spring_boot_app TO spring_user;"
    sudo -u postgres psql -c "ALTER USER spring_user CREATEDB;"
    
    print_success "Database setup completed"
}

# Function to clone repository
clone_repository() {
    if [ ! -d "$APP_DIR" ]; then
        print_status "Cloning repository..."
        sudo mkdir -p $(dirname $APP_DIR)
        sudo git clone $GIT_REPO $APP_DIR
        sudo chown -R $USER:$USER $APP_DIR
        print_success "Repository cloned successfully"
    else
        print_status "Repository already exists"
    fi
}

# Function to build Spring Boot app
build_spring_boot() {
    print_status "Building Spring Boot application..."
    
    # Check if it's a Maven project
    if [ -f "pom.xml" ]; then
        print_status "Maven project detected. Building with Maven..."
        mvn clean package -DskipTests
        
        # Find the JAR file
        JAR_FILE=$(find target -name "*.jar" -not -name "*sources.jar" -not -name "*javadoc.jar" | head -n 1)
        if [ -z "$JAR_FILE" ]; then
            print_error "JAR file not found in target directory"
            exit 1
        fi
        print_success "Maven build completed. JAR: $JAR_FILE"
        
    # Check if it's a Gradle project
    elif [ -f "build.gradle" ] || [ -f "build.gradle.kts" ]; then
        print_status "Gradle project detected. Building with Gradle..."
        ./gradlew clean build -x test
        
        # Find the JAR file
        JAR_FILE=$(find build/libs -name "*.jar" -not -name "*sources.jar" -not -name "*javadoc.jar" | head -n 1)
        if [ -z "$JAR_FILE" ]; then
            print_error "JAR file not found in build/libs directory"
            exit 1
        fi
        print_success "Gradle build completed. JAR: $JAR_FILE"
        
    else
        print_error "No build file found (pom.xml or build.gradle)"
        exit 1
    fi
}

# Main deployment function
main() {
    print_status "🚀 Starting deployment of Spring Boot application..."
    
    # Update system packages
    print_status "Updating system packages..."
    sudo apt-get update
    
    # Install required software
    install_java
    install_maven
    install_postgresql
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
    
    # Check for application.properties or application.yml
    if [ ! -f "src/main/resources/application.properties" ] && [ ! -f "src/main/resources/application.yml" ]; then
        print_warning "No application.properties or application.yml found"
        print_status "Make sure to configure your database and other settings"
    fi
    
    # Build the application
    build_spring_boot
    
    # Stop existing PM2 process if running
    if pm2 list | grep -q "$APP_NAME"; then
        print_status "🛑 Stopping existing PM2 process..."
        pm2 stop $APP_NAME
        pm2 delete $APP_NAME
    fi
    
    # Start PM2 process
    print_status "🚀 Starting PM2 process..."
    pm2 start "java -jar $JAR_FILE" --name $APP_NAME
    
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
```

## 🔧 Step 3: Create Monitor Script

### 3.1 Create `monitor-springboot.sh`
```bash
#!/bin/bash

# Exit on any error
set -e

# === CONFIG ===
APP_NAME="spring-boot-app"
LOG_LINES=50

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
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

# Function to check if app is running
check_app_status() {
    if ! pm2 list | grep -q "$APP_NAME"; then
        print_error "App '$APP_NAME' is not running in PM2"
        pm2 list
        exit 1
    fi
}

# Function to show app status
show_app_status() {
    print_header "SPRING BOOT APP STATUS"
    pm2 status
    echo ""
    print_status "Java Process Details:"
    ps aux | grep java | grep -v grep
}

# Function to show recent logs
show_recent_logs() {
    print_header "RECENT LOGS (Last $LOG_LINES lines)"
    pm2 logs "$APP_NAME" --lines "$LOG_LINES" --nostream
}

# Function to show live logs
show_live_logs() {
    print_header "LIVE LOGS (Press Ctrl+C to exit)"
    pm2 logs "$APP_NAME" --follow
}

# Function to show system resources
show_system_resources() {
    print_header "SYSTEM RESOURCES"
    echo -e "${BLUE}Java Version:${NC}"
    java --version
    echo -e "${BLUE}Memory Usage:${NC}"
    free -h
    echo -e "${BLUE}Disk Usage:${NC}"
    df -h /
    echo -e "${BLUE}Java Process Memory:${NC}"
    ps aux | grep java | grep -v grep | awk '{print $6/1024 " MB"}'
}

# Function to show database status
show_database_status() {
    print_header "DATABASE STATUS"
    if command -v psql &> /dev/null; then
        if sudo -u postgres psql -c "SELECT 1;" &> /dev/null; then
            print_success "PostgreSQL is running"
            sudo -u postgres psql -c "SELECT datname FROM pg_database WHERE datname = 'spring_boot_app';"
        else
            print_error "PostgreSQL is not accessible"
        fi
    else
        print_warning "PostgreSQL client not found"
    fi
}

# Function to show network connections
show_network_status() {
    print_header "NETWORK CONNECTIONS"
    echo -e "${BLUE}Port 8080 (Spring Boot):${NC}"
    netstat -tlnp | grep :8080 || echo "Port 8080 not listening"
    echo -e "${BLUE}Port 5432 (PostgreSQL):${NC}"
    netstat -tlnp | grep :5432 || echo "Port 5432 not listening"
}

# Function to restart app
restart_app() {
    print_header "RESTARTING SPRING BOOT APP"
    pm2 restart $APP_NAME
    sleep 3
    pm2 logs $APP_NAME --lines 10 --nostream
}

# Function to show help
show_help() {
    echo -e "${PURPLE}Spring Boot Monitor${NC}"
    echo -e "${BLUE}Usage: $0 [command]${NC}"
    echo ""
    echo -e "${GREEN}Commands:${NC}"
    echo -e "  ${YELLOW}status${NC}        - Show app status"
    echo -e "  ${YELLOW}logs${NC}          - Show recent logs"
    echo -e "  ${YELLOW}live${NC}          - Show live logs"
    echo -e "  ${YELLOW}resources${NC}     - Show system resources"
    echo -e "  ${YELLOW}database${NC}      - Check database status"
    echo -e "  ${YELLOW}network${NC}       - Show network connections"
    echo -e "  ${YELLOW}restart${NC}       - Restart app"
    echo -e "  ${YELLOW}help${NC}          - Show this help"
}

# Main function
main() {
    command="${1:-help}"
    
    case "$command" in
        "status")
            check_app_status
            show_app_status
            ;;
        "logs")
            check_app_status
            show_recent_logs
            ;;
        "live")
            check_app_status
            show_live_logs
            ;;
        "resources")
            show_system_resources
            ;;
        "database")
            show_database_status
            ;;
        "network")
            show_network_status
            ;;
        "restart")
            check_app_status
            restart_app
            ;;
        "help"|*)
            show_help
            ;;
    esac
}

main "$@"
```

## 📝 Step 4: Application Configuration

### 4.1 Create `application.properties`
```properties
# Server Configuration
server.port=8080
server.servlet.context-path=/

# Database Configuration
spring.datasource.url=jdbc:postgresql://localhost:5432/spring_boot_app
spring.datasource.username=spring_user
spring.datasource.password=your_secure_password
spring.datasource.driver-class-name=org.postgresql.Driver

# JPA Configuration
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=false
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.PostgreSQLDialect

# Logging Configuration
logging.level.com.yourpackage=INFO
logging.level.org.springframework.web=INFO
logging.pattern.console=%d{yyyy-MM-dd HH:mm:ss} - %msg%n

# Actuator (for health checks)
management.endpoints.web.exposure.include=health,info,metrics
management.endpoint.health.show-details=always
```

### 4.2 Create `application.yml` (Alternative)
```yaml
server:
  port: 8080
  servlet:
    context-path: /

spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/spring_boot_app
    username: spring_user
    password: your_secure_password
    driver-class-name: org.postgresql.Driver
  
  jpa:
    hibernate:
      ddl-auto: update
    show-sql: false
    properties:
      hibernate:
        dialect: org.hibernate.dialect.PostgreSQLDialect

logging:
  level:
    com.yourpackage: INFO
    org.springframework.web: INFO
  pattern:
    console: "%d{yyyy-MM-dd HH:mm:ss} - %msg%n"

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics
  endpoint:
    health:
      show-details: always
```

## 🚀 Step 5: Deployment Process

### 5.1 Initial Setup
```bash
# Connect to EC2
ssh -i your-key.pem ubuntu@your-ec2-ip

# Clone your repository
git clone https://github.com/yourusername/your-spring-boot-repo.git
cd your-spring-boot-repo

# Make scripts executable
chmod +x deploy-springboot.sh
chmod +x monitor-springboot.sh
```

### 5.2 Configure Application
```bash
# Edit application properties
nano src/main/resources/application.properties

# Update database configuration
# Update server port if needed
# Add any other configurations
```

### 5.3 Run Deployment
```bash
# Run the deployment script
./deploy-springboot.sh
```

## 🔒 Step 6: Security Group Configuration

### 6.1 EC2 Security Group (Inbound Rules)
| Type | Protocol | Port | Source | Description |
|------|----------|------|--------|-------------|
| SSH | TCP | 22 | Your IP | SSH access |
| HTTP | TCP | 80 | 0.0.0.0/0 | HTTP traffic |
| HTTPS | TCP | 443 | 0.0.0.0/0 | HTTPS traffic |
| Custom TCP | TCP | 8080 | 0.0.0.0/0 | Spring Boot app |
| PostgreSQL | TCP | 5432 | Your IP | Database access |

## 📊 Step 7: Monitoring and Management

### 7.1 Basic Commands
```bash
# Check app status
pm2 status

# View logs
pm2 logs spring-boot-app

# Restart app
pm2 restart spring-boot-app

# Stop app
pm2 stop spring-boot-app

# Monitor resources
pm2 monit
```

### 7.2 Using Monitor Script
```bash
# Check status
./monitor-springboot.sh status

# View logs
./monitor-springboot.sh logs

# Live logs
./monitor-springboot.sh live

# System resources
./monitor-springboot.sh resources

# Database status
./monitor-springboot.sh database
```

## 🧪 Step 8: Testing

### 8.1 Health Check
```bash
# Test health endpoint
curl http://localhost:8080/actuator/health

# Test from external
curl http://your-ec2-ip:8080/actuator/health
```

### 8.2 API Testing
```bash
# Test your API endpoints
curl http://localhost:8080/api/your-endpoint

# Test with external IP
curl http://your-ec2-ip:8080/api/your-endpoint
```

## 🔧 Step 9: Troubleshooting

### 9.1 Common Issues
```bash
# Java not found
sudo apt-get install openjdk-17-jdk

# Maven not found
sudo apt-get install maven

# Database connection issues
sudo systemctl status postgresql
sudo systemctl restart postgresql

# Port already in use
sudo netstat -tlnp | grep :8080
sudo kill -9 <PID>
```

### 9.2 Log Analysis
```bash
# View application logs
pm2 logs spring-boot-app

# View system logs
sudo journalctl -u postgresql

# View Java process details
ps aux | grep java
```

## 📋 Step 10: Production Considerations

### 10.1 JVM Tuning
```bash
# Add JVM options to PM2
pm2 start "java -Xms512m -Xmx1024m -jar app.jar" --name spring-boot-app
```

### 10.2 Environment Variables
```bash
# Set environment variables
export SPRING_PROFILES_ACTIVE=production
export DATABASE_URL=jdbc:postgresql://localhost:5432/spring_boot_app
```

### 10.3 SSL/HTTPS Setup
```bash
# Use nginx as reverse proxy
sudo apt-get install nginx
# Configure nginx for SSL termination
```

## 🎯 Key Differences from Node.js

| Aspect | Node.js | Spring Boot |
|--------|---------|-------------|
| **Runtime** | Node.js | Java JVM |
| **Build Tool** | npm | Maven/Gradle |
| **Package** | JavaScript files | JAR file |
| **Start Command** | `node app.js` | `java -jar app.jar` |
| **Memory** | V8 heap | JVM heap |
| **Monitoring** | PM2 + Node tools | PM2 + JVM tools |

## 🚀 Quick Start Commands

```bash
# 1. Deploy
./deploy-springboot.sh

# 2. Monitor
./monitor-springboot.sh status

# 3. Test
curl http://localhost:8080/actuator/health

# 4. View logs
pm2 logs spring-boot-app
```

Your Spring Boot application is now deployed and running on EC2 with PM2! 🎉
