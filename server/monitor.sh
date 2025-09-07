#!/bin/bash

# Exit on any error
set -e

# === CONFIG ===
APP_NAME="dynamic-chat-server"
LOG_LINES=50
LOG_DIR="$HOME/.pm2/logs"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Function to print colored output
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

print_separator() {
    echo -e "${CYAN}-------------------------------------------${NC}"
}

# Function to check if PM2 is installed
check_pm2() {
    if ! command -v pm2 &> /dev/null; then
        print_error "PM2 is not installed or not in PATH"
        exit 1
    fi
}

# Function to check if app is running
check_app_status() {
    if ! pm2 list | grep -q "$APP_NAME"; then
        print_error "App '$APP_NAME' is not running in PM2"
        print_status "Available PM2 processes:"
        pm2 list
        exit 1
    fi
}

# Function to show app status
show_app_status() {
    print_header "APP STATUS"
    pm2 status
    print_separator
}

# Function to show recent logs
show_recent_logs() {
    print_header "RECENT LOGS (Last $LOG_LINES lines)"
    pm2 logs "$APP_NAME" --lines "$LOG_LINES" --nostream
    print_separator
}

# Function to show error logs only
show_error_logs() {
    print_header "ERROR LOGS (Last $LOG_LINES lines)"
    pm2 logs "$APP_NAME" --err --lines "$LOG_LINES" --nostream
    print_separator
}

# Function to show output logs only
show_output_logs() {
    print_header "OUTPUT LOGS (Last $LOG_LINES lines)"
    pm2 logs "$APP_NAME" --out --lines "$LOG_LINES" --nostream
    print_separator
}

# Function to show live logs
show_live_logs() {
    print_header "LIVE LOGS (Press Ctrl+C to exit)"
    print_status "Showing live logs for $APP_NAME..."
    pm2 logs "$APP_NAME" --follow
}

# Function to show system resources
show_system_resources() {
    print_header "SYSTEM RESOURCES"
    echo -e "${BLUE}CPU Usage:${NC}"
    top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1
    echo -e "${BLUE}Memory Usage:${NC}"
    free -h
    echo -e "${BLUE}Disk Usage:${NC}"
    df -h /
    print_separator
}

# Function to show PM2 process details
show_process_details() {
    print_header "PROCESS DETAILS"
    pm2 show "$APP_NAME"
    print_separator
}

# Function to show log file locations
show_log_locations() {
    print_header "LOG FILE LOCATIONS"
    echo -e "${BLUE}PM2 Log Directory:${NC} $LOG_DIR"
    echo -e "${BLUE}Error Log:${NC} $LOG_DIR/${APP_NAME}-error.log"
    echo -e "${BLUE}Output Log:${NC} $LOG_DIR/${APP_NAME}-out.log"
    echo -e "${BLUE}Combined Log:${NC} $LOG_DIR/${APP_NAME}-combined.log"
    print_separator
}

# Function to search logs for specific patterns
search_logs() {
    local pattern="$1"
    if [ -z "$pattern" ]; then
        print_error "Please provide a search pattern"
        print_status "Usage: $0 search 'error'"
        exit 1
    fi
    
    print_header "SEARCHING LOGS FOR: '$pattern'"
    pm2 logs "$APP_NAME" --nostream | grep -i "$pattern" | tail -20
    print_separator
}

# Function to show database connection status
show_database_status() {
    print_header "DATABASE CONNECTION STATUS"
    if command -v psql &> /dev/null; then
        if sudo -u postgres psql -c "SELECT 1;" &> /dev/null; then
            print_success "PostgreSQL is running"
        else
            print_error "PostgreSQL is not accessible"
        fi
    else
        print_warning "PostgreSQL client not found"
    fi
    print_separator
}

# Function to show Redis status
show_redis_status() {
    print_header "REDIS STATUS"
    if command -v redis-cli &> /dev/null; then
        if redis-cli ping &> /dev/null; then
            print_success "Redis is running"
            redis-cli info server | grep redis_version
        else
            print_error "Redis is not accessible"
        fi
    else
        print_warning "Redis client not found"
    fi
    print_separator
}

# Function to show network connections
show_network_status() {
    print_header "NETWORK CONNECTIONS"
    echo -e "${BLUE}Port 5050 (App):${NC}"
    netstat -tlnp | grep :5050 || echo "Port 5050 not listening"
    echo -e "${BLUE}Port 5432 (PostgreSQL):${NC}"
    netstat -tlnp | grep :5432 || echo "Port 5432 not listening"
    echo -e "${BLUE}Port 6379 (Redis):${NC}"
    netstat -tlnp | grep :6379 || echo "Port 6379 not listening"
    print_separator
}

# Function to show recent errors with context
show_error_context() {
    print_header "RECENT ERRORS WITH CONTEXT"
    pm2 logs "$APP_NAME" --err --lines 100 --nostream | tail -20
    print_separator
}

# Function to restart app and show logs
restart_and_monitor() {
    print_header "RESTARTING APP AND MONITORING"
    print_status "Restarting $APP_NAME..."
    pm2 restart "$APP_NAME"
    sleep 2
    print_status "Showing logs after restart..."
    pm2 logs "$APP_NAME" --lines 20 --nostream
    print_separator
}

# Function to show help
show_help() {
    echo -e "${PURPLE}Dynamic Chat Server Monitor${NC}"
    echo -e "${BLUE}Usage: $0 [command]${NC}"
    echo ""
    echo -e "${GREEN}Commands:${NC}"
    echo -e "  ${YELLOW}status${NC}        - Show app status"
    echo -e "  ${YELLOW}logs${NC}          - Show recent logs"
    echo -e "  ${YELLOW}errors${NC}        - Show error logs only"
    echo -e "  ${YELLOW}output${NC}        - Show output logs only"
    echo -e "  ${YELLOW}live${NC}          - Show live logs (follow mode)"
    echo -e "  ${YELLOW}resources${NC}     - Show system resources"
    echo -e "  ${YELLOW}details${NC}       - Show process details"
    echo -e "  ${YELLOW}locations${NC}     - Show log file locations"
    echo -e "  ${YELLOW}search <pattern>${NC} - Search logs for pattern"
    echo -e "  ${YELLOW}database${NC}      - Check database status"
    echo -e "  ${YELLOW}redis${NC}         - Check Redis status"
    echo -e "  ${YELLOW}network${NC}       - Show network connections"
    echo -e "  ${YELLOW}restart${NC}       - Restart app and show logs"
    echo -e "  ${YELLOW}full${NC}          - Show comprehensive status"
    echo -e "  ${YELLOW}help${NC}          - Show this help"
    echo ""
    echo -e "${GREEN}Examples:${NC}"
    echo -e "  $0 logs                    # Show recent logs"
    echo -e "  $0 live                    # Follow live logs"
    echo -e "  $0 search 'database'       # Search for database errors"
    echo -e "  $0 full                    # Show everything"
}

# Function to show full status
show_full_status() {
    show_app_status
    show_system_resources
    show_database_status
    show_redis_status
    show_network_status
    show_log_locations
    show_recent_logs
    show_error_logs
}

# Main function
main() {
    # Check if PM2 is available
    check_pm2
    
    # Get command from first argument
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
        "errors")
            check_app_status
            show_error_logs
            ;;
        "output")
            check_app_status
            show_output_logs
            ;;
        "live")
            check_app_status
            show_live_logs
            ;;
        "resources")
            show_system_resources
            ;;
        "details")
            check_app_status
            show_process_details
            ;;
        "locations")
            show_log_locations
            ;;
        "search")
            check_app_status
            search_logs "$2"
            ;;
        "database")
            show_database_status
            ;;
        "redis")
            show_redis_status
            ;;
        "network")
            show_network_status
            ;;
        "restart")
            check_app_status
            restart_and_monitor
            ;;
        "full")
            check_app_status
            show_full_status
            ;;
        "help"|*)
            show_help
            ;;
    esac
}

# Run main function with all arguments
main "$@"
