# Project Makefile with chat-app project name

PROJECT=chat-app

# Docker Compose Commands
# build:
# 	docker compose -p $(PROJECT) up --build
build:
	docker compose -p $(PROJECT) build --no-cache
	docker compose -p $(PROJECT) up -d
up:
	docker compose -p $(PROJECT) up -d

down:
	docker compose -p $(PROJECT) down

restart: down up

logs:
	docker compose -p $(PROJECT) logs -f

# Prisma commands (runs inside the backend container)
generate:
	docker compose -p $(PROJECT) exec backend npx prisma generate

migrate:
	docker compose -p $(PROJECT) exec backend npx prisma migrate dev --name init

migrate-reset:
	docker compose -p $(PROJECT) exec backend npx prisma migrate reset --force

migrate-deploy:
	docker compose -p $(PROJECT) exec backend npx prisma migrate deploy

migrate-status:
	docker compose -p $(PROJECT) exec backend npx prisma migrate status

migrate-dev:
	docker compose -p $(PROJECT) exec backend npx prisma migrate dev

studio:
	docker compose -p $(PROJECT) exec backend npx prisma studio

# migrate-reset:
	# docker compose -p $(PROJECT) exec backend npx prisma migrate reset --force

seed:
	docker compose -p $(PROJECT) exec backend npx prisma db seed

# Access the backend container shell
shell:
	docker compose -p $(PROJECT) exec backend sh
