# Run `make` for the list of targets.
.DEFAULT_GOAL := help
SHELL := /bin/bash

# compose reads .env itself; make reads it too so messages show the same port.
-include .env

COMPOSE ?= docker compose
WEB_PORT ?= 8080

.PHONY: help
help: ## Show this help
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z_-]+:.*## / {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2} /^##@/ {printf "\n\033[1m%s\033[0m\n", substr($$0, 5)}' $(MAKEFILE_LIST)

##@ Local (Node 22)

node_modules: package-lock.json
	npm ci
	@touch node_modules

.PHONY: install
install: node_modules ## Install dependencies (npm ci)

.PHONY: dev
dev: node_modules ## Vite dev server, /api proxied to the backend
	npm run dev

.PHONY: mock
mock: node_modules ## Vite dev server with the in-browser mock backend
	npm run dev:mock

.PHONY: check
check: node_modules ## Everything CI runs: lint, format, types, tests, build
	npm run lint
	npm run format:check
	npm run typecheck
	npm test
	npm run build

.PHONY: fmt
fmt: node_modules ## Format the code
	npm run format

.PHONY: api
api: node_modules ## Sync openapi.json from ../backend and regenerate the client
	npm run api

##@ Docker

.PHONY: build
build: ## Build the production image
	$(COMPOSE) build web

.PHONY: up
up: ## Build and start the production build on WEB_PORT, default 8080
	$(COMPOSE) up -d --build web
	@echo "LeadRadar: http://localhost:$(WEB_PORT)"

.PHONY: demo
demo: ## Production image with the mock backend built in, no API needed
	VITE_MODE=mock $(COMPOSE) up -d --build web
	@echo "LeadRadar demo: http://localhost:$(WEB_PORT)  (admin@leadradar.ai / admin12345!)"

.PHONY: down
down: ## Stop and remove the containers
	$(COMPOSE) --profile dev down --remove-orphans

.PHONY: restart
restart: down up ## Rebuild and restart

.PHONY: logs
logs: ## Follow the logs
	$(COMPOSE) --profile dev logs -f

.PHONY: ps
ps: ## Container status
	$(COMPOSE) --profile dev ps

.PHONY: sh
sh: ## Shell in the running web container
	$(COMPOSE) exec web sh

.PHONY: docker-dev
docker-dev: ## Vite with HMR inside Docker on http://localhost:5173
	$(COMPOSE) --profile dev up --build --renew-anon-volumes dev

.PHONY: clean
clean: ## Remove containers, images and volumes of this project, and dist/
	$(COMPOSE) --profile dev down --rmi local --volumes --remove-orphans
	rm -rf dist
