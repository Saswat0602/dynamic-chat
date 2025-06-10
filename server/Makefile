# Project Makefile with chat-app project name

PROJECT=chat-app

# Docker Compose Commands
build:
	docker compose -p $(PROJECT) up --build -d

up:
	docker compose -p $(PROJECT) up -d

down:
	docker compose -p $(PROJECT) down

restart: down up

logs:
	docker compose -p $(PROJECT) logs -f

# Prisma commands (runs inside the backend container)
migrate:
	docker compose -p $(PROJECT) exec backend npx prisma migrate dev --name init

generate:
	docker compose -p $(PROJECT) exec backend npx prisma generate

studio:
	docker compose -p $(PROJECT) exec backend npx prisma studio

seed:
	docker compose -p $(PROJECT) exec backend npx prisma db seed

# Access the backend container shell
shell:
	docker compose -p $(PROJECT) exec backend sh
