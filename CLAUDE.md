# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Development
```bash
npm start              # Start the server (production)
npm run debug          # Start with nodemon for development
npm test               # Run all tests (mocha with 15s timeout)
npm run coverage       # Run tests with coverage reports (nyc + mocha)
npm run lint           # Run eslint with auto-fix
```

### Docker
```bash
docker-compose up      # Start the app with MongoDB and Redis
```

## Environment Variables

Required `.env` file in project root:
- `DATABASE_URL` - MongoDB connection URL
- `HTTP_PORT` - Server port (defaults to 8080)
- `JWT_SECRET` - Secret for JWT token generation
- `REDIS_URL` - Redis connection URL for rate limiting

## Architecture Overview

This project implements **Clean Architecture** with **Dependency Injection** using a layered approach. The architecture ensures that business logic is decoupled from infrastructure concerns (database, HTTP framework, etc).

### Layered Structure

The application is organized into 4 distinct layers that depend on each other in one direction only:

```
Presentation Layer (HTTP/WebSockets)
         ↓
   Domain Layer (Business Logic)
         ↓
   Data Layer (Repositories)
         ↓
Infrastructure (Database, Redis, etc)
```

### Dependency Injection Pattern

All dependencies are wired up in `src/server.js` using factory functions with `.init()` methods. This is the **single point of instantiation** where the dependency graph is constructed:

1. Infrastructure layer is initialized first (db, redis)
2. Repositories are initialized with database schemas
3. Services are initialized with repositories
4. HTTP app and WebSocket server are initialized with services

Each module exports an `init()` function that receives its dependencies and returns an object with methods. This pattern enables:
- Easy unit testing by injecting mocks
- Clear dependency flow
- No circular dependencies

### Layer Responsibilities

#### Data Layer (`src/data/`)

**Repositories** abstract data sources and map between database schemas and domain models:
- `repositories/` - Factory functions that return data access methods
- `infrastructure/db/` - MongoDB connection and Mongoose schemas
- `mapper/` - Maps database documents to domain models

Key pattern: Repositories use `Object.create()` with prototype chain for methods and closures for schema access.

#### Domain Layer (`src/domain/`)

**Services** contain business logic and orchestrate repositories:
- Organized by entity: `auth/`, `posts/`, `users/`, `token/`
- Each has a `service.js` (business logic) and `model.js` (domain model)
- Services receive repositories via dependency injection
- Services are pure business logic - no HTTP or database concerns

#### Presentation Layer (`src/presentation/`)

**Controllers and Routes** handle HTTP requests and WebSocket connections:
- `http/routes/` - Express routers organized by entity
- `http/middleware/` - Validation, authentication middleware
- `websockets/` - Socket.io server setup

**Important Route Pattern**: Routes use middleware for validation and authentication, then call services as the final handler. Middlewares should NOT modify data passed to services (no `res.locals` pattern) - they only validate or reject requests.

### Authentication Flow

- JWT-based authentication using `express-jwt` middleware
- All routes except `/auth/register` and `/auth/login` require JWT token
- Token validation happens at app level in `src/presentation/http/app.js`
- Password hashing uses bcrypt via `authenticationRepository`
- Rate limiting for auth endpoints via Redis (`recourceLimiterRepository`)

### Testing Structure

Tests mirror the source structure:
- `tests/data/` - Repository tests
- `tests/domain/` - Service tests
- `tests/presentation/` - Route/controller tests
- Uses Mocha + Chai + Sinon + Supertest
- Mocked data available in `tests/mockedData.js`

### Key Files

- `src/server.js` - **Entry point**: DI container, clustering setup, graceful shutdown
- `src/configuration/index.js` - Environment variable configuration
- `src/presentation/http/app.js` - Express app setup, JWT middleware, routes mounting
- `src/swagger/index.js` - Swagger/OpenAPI documentation (available at `/docs`)

### Code Style

- Airbnb JavaScript style guide (enforced via ESLint)
- Factory functions with closures over ES6 classes
- Async/await over promises/callbacks
- Express async error handling via `@dimosbotsaris/express-async-handler`
