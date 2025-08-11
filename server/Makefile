# Project Makefile with giggle project name

PROJECT=giggle

# Development Commands (using docker-compose.yml)
dev:
	docker compose -p $(PROJECT) -f docker-compose.yml up -d

dev-build:
	docker compose -p $(PROJECT) -f docker-compose.yml build --no-cache
	docker compose -p $(PROJECT) -f docker-compose.yml up -d

dev-down:
	docker compose -p $(PROJECT) -f docker-compose.yml down

dev-restart: dev-down dev

dev-logs:
	docker compose -p $(PROJECT) -f docker-compose.yml logs -f

# Production Commands (using docker-compose.prod.yml)
# Production now only runs the backend service. Use AWS ALB or CloudFront for proxying and SSL.
prod:
	docker compose -p $(PROJECT) -f docker-compose.prod.yml up -d

prod-build:
	git pull origin master
	docker compose -p $(PROJECT) -f docker-compose.prod.yml build --no-cache
	docker compose -p $(PROJECT) -f docker-compose.prod.yml up -d

prod-down:
	docker compose -p $(PROJECT) -f docker-compose.prod.yml down

prod-restart: prod-down prod

prod-logs:
	docker compose -p $(PROJECT) -f docker-compose.prod.yml logs -f

# Default commands (development)
build: dev-build
up: dev
down: dev-down
restart: dev-restart
logs: dev-logs

# Prisma commands (runs inside the backend container)
# Development (local Postgres/Redis)
dev-generate:
	docker compose -p $(PROJECT) -f docker-compose.yml exec backend npx prisma generate

dev-migrate:
	docker compose -p $(PROJECT) -f docker-compose.yml exec backend npx prisma migrate dev --name init

dev-reset:
	docker compose -p $(PROJECT) -f docker-compose.yml exec backend npx prisma migrate reset --force

dev-deploy:
	docker compose -p $(PROJECT) -f docker-compose.yml exec backend npx prisma migrate deploy

dev-status:
	docker compose -p $(PROJECT) -f docker-compose.yml exec backend npx prisma migrate status

dev-studio:
	docker compose -p $(PROJECT) -f docker-compose.yml exec backend npx prisma studio

dev-seed:
	docker compose -p $(PROJECT) -f docker-compose.yml exec backend npx prisma db seed

dev-shell:
	docker compose -p $(PROJECT) -f docker-compose.yml exec backend sh

# Production (NeonDB as external database)
# These commands will run against the NeonDB instance configured in your .env file (DATABASE_URL)
prod-generate:
	docker compose -p $(PROJECT) -f docker-compose.prod.yml exec backend npx prisma generate

prod-migrate:
	docker compose -p $(PROJECT) -f docker-compose.prod.yml exec backend npx prisma migrate deploy

prod-status:
	docker compose -p $(PROJECT) -f docker-compose.prod.yml exec backend npx prisma migrate status

prod-seed:
	docker compose -p $(PROJECT) -f docker-compose.prod.yml exec backend npx prisma db seed

prod-shell:
	docker compose -p $(PROJECT) -f docker-compose.prod.yml exec backend sh

# Default prisma commands (development)
generate: dev-generate
migrate: dev-migrate
migrate-reset: dev-reset
migrate-deploy: dev-deploy
migrate-status: dev-status
studio: dev-studio
seed: dev-seed
shell: dev-shell

# Utility commands
clean:
	docker compose -p $(PROJECT) -f docker-compose.yml down -v
	docker compose -p $(PROJECT) -f docker-compose.prod.yml down -v
	docker system prune -f

clean-dev:
	docker compose -p $(PROJECT) -f docker-compose.yml down -v
	docker system prune -f

clean-prod:
	docker compose -p $(PROJECT) -f docker-compose.prod.yml down -v
	docker system prune -f
