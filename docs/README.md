# Documentation du Projet

Bienvenue dans la documentation complète du projet **nodejs-api-showcase**.

## 📚 Documents Disponibles

### [ARCHITECTURE.md](./ARCHITECTURE.md)
**Guide complet de l'architecture du projet**

Contenu :
- Vue d'ensemble de l'Architecture Propre (Clean Architecture)
- Explication détaillée de l'Injection de Dépendances
- Description des 4 couches (Infrastructure, Data, Domain, Presentation)
- Flux de données avec exemples concrets
- Patterns et conventions utilisés
- Authentification et sécurité (JWT, rate limiting, bcrypt)
- Tests et clustering
- Points clés pour les développeurs

**À lire en premier** pour comprendre les principes architecturaux.

### [STRUCTURE_FICHIERS.md](./STRUCTURE_FICHIERS.md)
**Référence détaillée de tous les fichiers et répertoires**

Contenu :
- Arborescence complète avec descriptions
- Détail de chaque fichier important
- Responsabilités et API de chaque module
- Méthodes exposées par les services et repositories
- Configuration des routes et middlewares
- Conventions de nommage
- Flux d'import et dépendances

**À utiliser comme référence** lors du développement.

## 🚀 Démarrage Rapide

### Prérequis

- Node.js (v14+)
- MongoDB
- Redis
- npm ou yarn

### Installation

```bash
# Cloner le repository
git clone https://github.com/eldimious/nodejs-api-showcase.git
cd nodejs-api-showcase

# Installer les dépendances
npm install

# Créer le fichier .env
cp .env.example .env
# Puis éditer .env avec vos valeurs
```

### Configuration `.env`

```env
DATABASE_URL=mongodb://localhost:27017/nodejs-api
HTTP_PORT=5555
JWT_SECRET=your-super-secret-key-change-this
REDIS_URL=redis://localhost:6379
```

### Démarrage avec Docker

```bash
# Démarre MongoDB + Redis + App
docker-compose up
```

### Démarrage Manuel

```bash
# Développement (avec nodemon)
npm run debug

# Production
npm start
```

## 📖 Commandes Utiles

```bash
# Tests
npm test                  # Lance tous les tests
npm run coverage          # Tests avec rapport de couverture

# Qualité du code
npm run lint              # ESLint avec auto-fix

# Documentation API
# Swagger UI disponible à http://localhost:5555/docs
```

## 🏗️ Architecture en Bref

```
Client HTTP
    ↓
Presentation Layer (Routes + Middlewares)
    ↓
Domain Layer (Services - Business Logic)
    ↓
Data Layer (Repositories)
    ↓
Infrastructure (MongoDB, Redis)
```

**Principe clé** : Chaque couche ne dépend que de la couche en dessous. Les dépendances sont injectées via le pattern Factory Function avec `.init()`.

## 📂 Structure Simplifiée

```
src/
├── server.js              # Point d'entrée - DI Container
├── configuration/         # Variables d'environnement
├── common/                # Code partagé (errors, logging, utils)
├── data/                  # Couche Données
│   ├── infrastructure/    #   - Connexions DB/Redis
│   ├── mapper/            #   - Conversion DB ↔ Domain
│   └── repositories/      #   - Abstraction accès données
├── domain/                # Couche Domaine (Business Logic)
│   ├── auth/             #   - Authentification
│   ├── posts/            #   - Gestion des posts
│   └── users/            #   - Gestion des utilisateurs
└── presentation/          # Couche Présentation
    ├── http/             #   - Express (routes, middlewares)
    └── websockets/       #   - Socket.io
```

## 🔐 Authentification

L'API utilise **JWT (JSON Web Tokens)** :

1. **Register** : `POST /auth/register` - Crée un utilisateur
2. **Login** : `POST /auth/login` - Retourne un JWT token
3. **Requêtes authentifiées** : Ajouter header `Authorization: Bearer <token>`

**Sécurité** :
- Passwords hashés avec bcrypt (10 salt rounds)
- Rate limiting sur les tentatives de login (max 5 échecs)
- Validation de complexité des passwords
- JWT avec expiration

## 🛣️ Endpoints Principaux

### Auth
- `POST /auth/register` - Création compte
- `POST /auth/login` - Authentification

### Users
- `GET /users/:userId` - Profil utilisateur (requiert JWT)

### Posts
- `GET /users/:userId/posts` - Liste des posts (requiert JWT)
- `POST /users/:userId/posts` - Créer un post (requiert JWT)
- `GET /users/:userId/posts/:postId` - Détail d'un post (requiert JWT)

Documentation complète : http://localhost:5555/docs (Swagger UI)

## 🧪 Tests

```bash
# Tous les tests
npm test

# Avec couverture de code
npm run coverage

# Tests spécifiques
npx mocha tests/domain/services/auth.test.js
```

Organisation des tests :
- `tests/data/` - Tests des repositories
- `tests/domain/` - Tests des services
- `tests/presentation/` - Tests d'intégration HTTP

## 🔧 Développement

### Ajouter une Nouvelle Fonctionnalité

1. **Créer le schéma** (si nouvelle entité) dans `data/infrastructure/db/schemas/`
2. **Créer le repository** dans `data/repositories/`
3. **Créer le service** dans `domain/`
4. **Créer les routes** dans `presentation/http/routes/`
5. **Câbler dans** `server.js`

Voir [ARCHITECTURE.md](./ARCHITECTURE.md) pour les détails.

### Pattern d'Injection de Dépendances

Chaque module exporte une fonction `init()` :

```javascript
// my-module/index.js
module.exports.init = (dependencies) => {
  // Utiliser les dépendances
  const { someRepository } = dependencies;

  // Retourner les méthodes publiques
  return {
    async doSomething() { ... }
  };
};

// Usage dans server.js
const myModuleContainer = require('./my-module');
const myModule = myModuleContainer.init({ someRepository });
```

### Conventions

- **Style de code** : Airbnb JavaScript Style Guide
- **Async/await** : Préféré aux callbacks/promises
- **Gestion d'erreurs** : Utiliser les classes dans `common/errors/`
- **Factory functions** : Préférées aux classes ES6
- **Tests** : Obligatoires pour toute nouvelle fonctionnalité

## 📦 Stack Technique

**Backend** :
- Node.js + Express
- MongoDB + Mongoose
- Redis (rate limiting)
- Socket.io (WebSockets)

**Authentification** :
- JWT (jsonwebtoken)
- bcrypt (hashing passwords)

**Sécurité** :
- Helmet (headers HTTP)
- CORS
- Rate limiting
- Input validation (express-validator)

**Tests** :
- Mocha (framework)
- Chai (assertions)
- Sinon (mocks/stubs)
- Supertest (tests HTTP)

**Qualité** :
- ESLint (Airbnb config)
- Winston (logging)

## 🐛 Debugging

### Logs

Les logs sont gérés par Winston (`common/logging/`) :

```javascript
const logging = require('./common/logging');

logging.error('Error message');
logging.warn('Warning message');
logging.info('Info message');
logging.debug('Debug message');
```

### Mode Debug

```bash
# Avec nodemon (auto-reload)
npm run debug

# Avec Node.js inspector
node --inspect src/server.js
# Puis ouvrir chrome://inspect
```

## 🤝 Contribution

1. Fork le projet
2. Créer une branche feature (`git checkout -b feature/AmazingFeature`)
3. Commit les changements (`git commit -m 'Add some AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📝 Ressources Supplémentaires

- [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html) - Article d'origine
- [Dependency Injection in Node.js](https://blog.risingstack.com/dependency-injection-in-node-js/) - Guide DI
- [Express Best Practices](https://expressjs.com/en/advanced/best-practice-security.html) - Sécurité Express
- [Mongoose Documentation](https://mongoosejs.com/docs/guide.html) - Guide Mongoose

## ❓ FAQ

### Comment ajouter un nouveau endpoint ?

Voir la section "Ajouter une Nouvelle Fonctionnalité" ci-dessus et consulter [ARCHITECTURE.md](./ARCHITECTURE.md#flux-de-données).

### Où mettre la logique métier ?

**Toujours** dans la couche Domain (`src/domain/`), jamais dans les routes ou repositories.

### Comment tester avec des mocks ?

Grâce à l'injection de dépendances, vous pouvez facilement injecter des mocks :

```javascript
const mockRepo = { someMethod: sinon.stub().resolves(mockData) };
const service = serviceContainer.init({ repository: mockRepo });
```

### Pourquoi utiliser des factory functions au lieu de classes ?

Les factory functions permettent :
- Encapsulation via closures (données privées)
- Injection de dépendances plus claire
- Pas de problème avec `this`
- Pattern cohérent dans toute l'application

### Comment gérer les migrations de base de données ?

Ce projet n'inclut pas de système de migrations. Pour un projet en production, considérer :
- [migrate-mongo](https://github.com/seppevs/migrate-mongo)
- Scripts de migration manuels dans `scripts/migrations/`

## 📄 Licence

ISC - Voir le fichier LICENSE pour plus de détails.

## 👤 Auteur

Dimos Botsaris - [@eldimious](https://github.com/eldimious)

## ⭐ Support

Si ce projet vous a aidé, donnez-lui une ⭐ sur GitHub !

---

**Navigation** :
- [Retour au README principal](../README.md)
- [Architecture Détaillée](./ARCHITECTURE.md)
- [Structure des Fichiers](./STRUCTURE_FICHIERS.md)
