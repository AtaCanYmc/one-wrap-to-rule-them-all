.DEFAULT_GOAL := help

.PHONY: help install ci dev build preview typecheck test test-integration test-e2e clean clean-all

help: ## Show available targets
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

install: ## Install npm dependencies
	npm install

ci: ## Install exact dependencies from package-lock.json
	npm ci

dev: ## Start Vite development server
	npm run dev

build: ## Run TypeScript check and production Vite + PWA build
	npm run build

preview: ## Preview production build locally
	npm run preview

typecheck: ## Run TypeScript compiler without emitting files
	npx tsc --noEmit

test: ## Run Vitest unit test suite
	npm test

test-integration: ## Run live API integration tests (loads .env if present)
	@if [ -f .env ]; then set -a && . ./.env && set +a; fi; npm run test:integration

test-e2e: ## Run Playwright responsive E2E tests
	npm run test:e2e

clean: ## Remove build output and Vite cache
	rm -rf dist node_modules/.vite

clean-all: clean ## Remove build output, Vite cache, and node_modules
	rm -rf node_modules
