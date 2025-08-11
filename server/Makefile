# Makefile for production deployment
COMPOSE_FILE = docker-compose.prod.yml
PROJECT_NAME = giggle
DOCKER_COMPOSE = docker compose -p $(PROJECT_NAME) -f $(COMPOSE_FILE)

# Colors for output
GREEN = \033[0;32m
YELLOW = \033[1;33m
NC = \033[0m # No Color

.PHONY: help
help: ## Show this help message
	@echo "$(GREEN)Available commands:$(NC)"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "$(YELLOW)%-20s$(NC) %s\n", $$1, $$2}'

.PHONY: pull
pull: ## Pull latest changes from git
	@echo "$(GREEN)Pulling latest changes...$(NC)"
	git pull origin master

.PHONY: build
build: ## Build Docker images with cache
	@echo "$(GREEN)Building Docker images...$(NC)"
	DOCKER_BUILDKIT=1 $(DOCKER_COMPOSE) build

.PHONY: build-no-cache
build-no-cache: ## Build Docker images without cache
	@echo "$(GREEN)Building Docker images (no cache)...$(NC)"
	DOCKER_BUILDKIT=1 $(DOCKER_COMPOSE) build --no-cache

.PHONY: prod-build
prod-build: pull build ## Pull latest and build for production
	@echo "$(GREEN)Production build complete!$(NC)"

.PHONY: prod-build-clean
prod-build-clean: pull build-no-cache ## Pull latest and clean build for production
	@echo "$(GREEN)Clean production build complete!$(NC)"

.PHONY: up
up: ## Start all services
	@echo "$(GREEN)Starting services...$(NC)"
	$(DOCKER_COMPOSE) up -d
	@echo "$(GREEN)Services started!$(NC)"
	@make status

.PHONY: down
down: ## Stop all services
	@echo "$(YELLOW)Stopping services...$(NC)"
	$(DOCKER_COMPOSE) down

.PHONY: restart
restart: down up ## Restart all services
	@echo "$(GREEN)Services restarted!$(NC)"

.PHONY: deploy
deploy: prod-build up ## Full deployment (pull, build, start)
	@echo "$(GREEN)Deployment complete!$(NC)"

.PHONY: logs
logs: ## Show logs from all services
	$(DOCKER_COMPOSE) logs -f

.PHONY: logs-backend
logs-backend: ## Show logs from backend service only
	$(DOCKER_COMPOSE) logs -f backend

.PHONY: status
status: ## Show status of all services
	@echo "$(GREEN)Service Status:$(NC)"
	$(DOCKER_COMPOSE) ps

.PHONY: shell
shell: ## Open shell in backend container
	$(DOCKER_COMPOSE) exec backend sh

.PHONY: clean
clean: ## Remove stopped containers and unused images
	@echo "$(YELLOW)Cleaning up Docker resources...$(NC)"
	docker system prune -f
	@echo "$(GREEN)Cleanup complete!$(NC)"

.PHONY: clean-all
clean-all: down ## Deep clean - remove all containers, images, volumes
	@echo "$(YELLOW)Deep cleaning Docker resources...$(NC)"
	docker system prune -a --volumes -f
	@echo "$(GREEN)Deep cleanup complete!$(NC)"

.PHONY: health
health: ## Check health status of backend
	@echo "$(GREEN)Checking backend health...$(NC)"
	@curl -f http://localhost:5050/health || echo "$(YELLOW)Backend health check failed$(NC)"

.PHONY: rebuild-backend
rebuild-backend: ## Rebuild and restart backend only
	@echo "$(GREEN)Rebuilding backend...$(NC)"
	$(DOCKER_COMPOSE) stop backend
	DOCKER_BUILDKIT=1 $(DOCKER_COMPOSE) build backend
	$(DOCKER_COMPOSE) up -d backend
	@echo "$(GREEN)Backend rebuilt and restarted!$(NC)"

.PHONY: pm2-status
pm2-status: ## Check PM2 status inside container
	$(DOCKER_COMPOSE) exec backend pm2 status

.PHONY: pm2-logs
pm2-logs: ## Show PM2 logs
	$(DOCKER_COMPOSE) exec backend pm2 logs

.PHONY: pm2-reload
pm2-reload: ## Reload PM2 process
	$(DOCKER_COMPOSE) exec backend pm2 reload all

.PHONY: backup-env
backup-env: ## Backup environment file
	@echo "$(GREEN)Backing up .env file...$(NC)"
	cp .env .env.backup.$(shell date +%Y%m%d_%H%M%S)
	@echo "$(GREEN)Backup created!$(NC)"

.PHONY: docker-stats
docker-stats: ## Show Docker resource usage
	docker stats --no-stream $(shell docker compose -p $(PROJECT_NAME) ps -q)
