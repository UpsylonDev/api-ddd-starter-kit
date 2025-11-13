# Structure Détaillée des Fichiers

## Arborescence Complète

```
nodejs-api-showcase/
│
├── .env                              # Variables d'environnement (NON versionné)
├── package.json                      # Dépendances et scripts npm
├── docker-compose.yml                # Configuration Docker
├── Dockerfile                        # Image Docker de l'app
│
├── src/                             # CODE SOURCE PRINCIPAL
│   │
│   ├── server.js                    # ★ POINT D'ENTRÉE - Conteneur DI
│   │
│   ├── configuration/               # Configuration de l'application
│   │   └── index.js                 # Charge les variables d'environnement
│   │
│   ├── common/                      # Code partagé entre toutes les couches
│   │   ├── constants/
│   │   │   └── index.js             # Constantes (rôles, expirations, etc.)
│   │   ├── errors/
│   │   │   └── index.js             # Classes d'erreurs HTTP personnalisées
│   │   ├── logging/
│   │   │   └── index.js             # Configuration Winston (logs)
│   │   └── utils/
│   │       ├── helper/
│   │       │   └── index.js         # Fonctions utilitaires générales
│   │       └── workerProcesses/
│   │           └── index.js         # Gestion du clustering Node.js
│   │
│   ├── data/                        # ═══ COUCHE DONNÉES ═══
│   │   │
│   │   ├── infrastructure/          # Connexion aux ressources externes
│   │   │   └── db/
│   │   │       ├── index.js         # Gestion connexion MongoDB
│   │   │       └── schemas/         # Schémas Mongoose
│   │   │           ├── index.js     # Export tous les schémas
│   │   │           ├── User.js      # Schéma utilisateur
│   │   │           └── Post.js      # Schéma post
│   │   │
│   │   ├── mapper/                  # Conversion DB ↔ Domain
│   │   │   └── index.js             # toDomainModel() et toDatabase()
│   │   │
│   │   └── repositories/            # Abstraction accès aux données
│   │       ├── posts/
│   │       │   └── index.js         # Repository des posts
│   │       ├── users/
│   │       │   └── index.js         # Repository des utilisateurs
│   │       ├── authenticationRepository/
│   │       │   └── index.js         # JWT et bcrypt
│   │       └── recourceLimiterRepository/
│   │           └── index.js         # Rate limiting avec Redis
│   │
│   ├── domain/                      # ═══ COUCHE DOMAINE ═══
│   │   │
│   │   ├── auth/                    # Module authentification
│   │   │   └── service.js           # Login, register, rate limiting
│   │   │
│   │   ├── posts/                   # Module posts
│   │   │   ├── service.js           # CRUD posts
│   │   │   └── model.js             # Modèle domaine Post
│   │   │
│   │   ├── users/                   # Module utilisateurs
│   │   │   ├── service.js           # Gestion utilisateurs
│   │   │   └── model.js             # Modèle domaine User
│   │   │
│   │   └── token/                   # Module token JWT
│   │       └── model.js             # Modèle domaine Token
│   │
│   ├── presentation/                # ═══ COUCHE PRÉSENTATION ═══
│   │   │
│   │   ├── http/                    # Interface HTTP (Express)
│   │   │   │
│   │   │   ├── app.js               # ★ Configuration Express principale
│   │   │   │
│   │   │   ├── middleware/          # Middlewares Express
│   │   │   │   └── endpointValidator.js  # Validations avec express-validator
│   │   │   │
│   │   │   ├── routes/              # Définition des routes
│   │   │   │   ├── auth/
│   │   │   │   │   └── routes.js    # Routes /auth (login, register)
│   │   │   │   ├── users/
│   │   │   │   │   └── routes.js    # Routes /users/:userId
│   │   │   │   └── posts/
│   │   │   │       └── routes.js    # Routes /users/:userId/posts
│   │   │   │
│   │   │   └── utils/               # Utilitaires HTTP
│   │   │       └── pagination.js    # Helpers pagination
│   │   │
│   │   └── websockets/              # Interface WebSocket (Socket.io)
│   │       └── index.js             # Configuration Socket.io
│   │
│   ├── signals/                     # Gestion signaux système
│   │   └── index.js                 # Graceful shutdown (SIGINT, SIGTERM)
│   │
│   └── swagger/                     # Documentation API
│       └── index.js                 # Définition OpenAPI/Swagger
│
├── tests/                           # TESTS (miroir de src/)
│   ├── data/
│   │   └── repositories/            # Tests des repositories
│   ├── domain/
│   │   └── services/                # Tests des services
│   ├── presentation/
│   │   └── routes/                  # Tests d'intégration HTTP
│   └── mockedData.js                # Données de test partagées
│
└── docs/                            # DOCUMENTATION
    ├── ARCHITECTURE.md              # Architecture détaillée (ce fichier)
    └── STRUCTURE_FICHIERS.md        # Guide des fichiers

```

## Description Détaillée des Fichiers Clés

### 🟢 Point d'Entrée

#### `src/server.js`

**Rôle** : Conteneur d'injection de dépendances et point d'entrée de l'application.

**Responsabilités** :
- Instancier tous les composants dans le bon ordre
- Connecter à MongoDB
- Démarrer le serveur HTTP
- Gérer le clustering (multi-processus)
- Configurer le graceful shutdown

**Structure** :
```javascript
// 1. Imports des containers
const dbContainer = require('./data/infrastructure/db');
const postsRepositoryContainer = require('./data/repositories/posts');
// ...

// 2. Instanciation infrastructure
const db = dbContainer.init(dbConnectionString);

// 3. Instanciation repositories
const postsRepository = postsRepositoryContainer.init(db.schemas);

// 4. Instanciation services
const postsService = postsServiceContainer.init({ postsRepository });

// 5. Instanciation app HTTP
const app = appContainer.init({ postsService, usersService, authService });

// 6. Démarrage serveur
app.listen(httpPort);
```

---

### 🔧 Configuration

#### `src/configuration/index.js`

**Rôle** : Centralise toutes les variables d'environnement.

**Variables exposées** :
```javascript
{
  dbConnectionString: process.env.DATABASE_URL,
  httpPort: process.env.HTTP_PORT || 8080,
  jwtSecret: process.env.JWT_SECRET,
  redis: {
    uri: process.env.REDIS_URL
  }
}
```

---

### 📦 Common (Code Partagé)

#### `src/common/constants/index.js`

**Contenu** :
- `USER_TOKEN_EXPIRATION` : Durée validité JWT
- `USER_ROLE` : Rôles disponibles
- `PASSWORD_COMPLEXITY` : Règles de complexité mot de passe

#### `src/common/errors/index.js`

**Erreurs personnalisées** :
```javascript
class NotFound extends Error { ... }          // 404
class Unauthorized extends Error { ... }      // 401
class TooManyRequests extends Error { ... }   // 429
class BadRequest extends Error { ... }        // 400
```

#### `src/common/logging/index.js`

**Configuration Winston** :
- Logs en console (dev)
- Logs en fichiers (production)
- Différents niveaux : error, warn, info, debug

#### `src/common/utils/workerProcesses/index.js`

**Clustering Node.js** :
- Fork un worker par CPU core
- Restart automatique en cas de crash
- Load balancing automatique

---

## Couche Données (`src/data/`)

### Infrastructure

#### `src/data/infrastructure/db/index.js`

**Méthodes exposées** :
```javascript
{
  connect()           // Promise<void> - Connexion à MongoDB
  close()             // Promise<void> - Ferme la connexion
  getConnection()     // mongoose.Connection
  schemas: {          // Schémas Mongoose
    User,
    Post
  }
}
```

**Événements gérés** :
- `error` : Erreur de connexion
- `open` : Connexion établie
- `disconnected` : Déconnexion

#### `src/data/infrastructure/db/schemas/User.js`

**Champs** :
- `name` : String, requis
- `surname` : String, requis
- `username` : String, unique, requis
- `email` : String, unique, requis
- `password` : String, requis (hashé bcrypt)
- `created` : Date, défaut Date.now

**Plugins** :
- `mongoose-unique-validator` : Erreurs lisibles pour contraintes unique

#### `src/data/infrastructure/db/schemas/Post.js`

**Champs** :
- `userId` : ObjectId, référence User
- `imageUrl` : String, requis
- `description` : String, optionnel
- `publisher` : String, requis
- `created` : Date, défaut Date.now

**Plugins** :
- `mongoose-paginate` : Pagination automatique

### Mapper

#### `src/data/mapper/index.js`

**Fonctions** :
```javascript
// Convertit document DB → Modèle Domaine
toDomainModel(databaseDoc, DomainModel)

// Convertit Modèle Domaine → Document DB (TODO)
toDatabase()
```

**Exemple d'utilisation** :
```javascript
const doc = await PostSchema.findOne({ _id: postId });
const domainPost = mapper.toDomainModel(doc, PostDomainModel);
```

### Repositories

#### `src/data/repositories/posts/index.js`

**Méthodes** :

```javascript
// Liste paginée des posts d'un utilisateur
async listUserPosts({
  userId,        // String - ID utilisateur
  publisher,     // String - Filtre optionnel sur publisher
  page,          // Number - Page courante (défaut: 1)
  limit          // Number - Items par page (défaut: 25)
})
// Retourne: { data: Post[], pagination: { total, limit, page, pages } }

// Crée un nouveau post
async createUserPost({
  userId,        // String - ID utilisateur
  imageUrl,      // String - URL de l'image
  description,   // String - Description optionnelle
  publisher      // String - Nom du publisher
})
// Retourne: Post (modèle domaine)

// Récupère un post spécifique
async getUserPost({
  userId,        // String - ID utilisateur
  postId         // String - ID du post
})
// Retourne: Post (modèle domaine)
// Throws: NotFound si post inexistant
```

#### `src/data/repositories/users/index.js`

**Méthodes** :

```javascript
// Crée un nouvel utilisateur
async createUser({
  name,          // String
  surname,       // String
  username,      // String
  email,         // String
  password       // String - Sera hashé
})
// Retourne: User (modèle domaine, sans password)

// Récupère utilisateur avec password (pour login)
async getUser({
  email,         // String
  password       // String (optionnel)
})
// Retourne: User (modèle domaine, AVEC password)
// Throws: NotFound si utilisateur inexistant

// Récupère infos utilisateur sans password
async getUserInfo({ userId })
// Retourne: User (modèle domaine, sans password)
```

#### `src/data/repositories/authenticationRepository/index.js`

**Méthodes** :

```javascript
// Génère un JWT token pour un utilisateur
async createUserToken(user)
// Retourne: Token { accessToken, tokenType, roles, expiresIn }

// Compare password en clair avec hash bcrypt
async comparePassword(password, dbPassword)
// Retourne: Boolean
// Throws: Unauthorized si password incorrect

// Hash un password avec bcrypt
async hashPassword(password)
// Retourne: String (hash bcrypt)

// Vérifie validité d'un JWT token
async verifyToken(token, secret)
// Retourne: Decoded token
```

#### `src/data/repositories/recourceLimiterRepository/index.js`

**Configuration** :
- Max 5 tentatives de login échouées
- Blocage pendant 15 minutes après 5 échecs

**Méthodes** :

```javascript
// Récupère compteur d'échecs pour un username
async getUserKeyForFailedLogin(username)
// Retourne: { consumedPoints, msBeforeNext } ou null

// Incrémente compteur d'échecs
async consumeUserPointsForFailedLogin(username)

// Réinitialise compteur (login réussi)
async deleteUserKeyForFailedLogin(username)
```

---

## Couche Domaine (`src/domain/`)

### Module Auth

#### `src/domain/auth/service.js`

**Dépendances injectées** :
- `authenticationRepository`
- `usersRepository`
- `recourceLimiterRepository`

**Méthodes** :

```javascript
// Enregistre un nouvel utilisateur
async register({
  name,
  surname,
  username,
  email,
  password
})
// Retourne: User (sans password)

// Authentifie un utilisateur
async login({ email, password })
// Retourne: { token: Token, user: User }
// Throws: TooManyRequests si trop de tentatives
// Throws: Unauthorized si credentials invalides
```

**Logique métier login** :
1. Vérifie rate limiting dans Redis
2. Récupère utilisateur depuis DB
3. Compare password hashé
4. Si échec : incrémente compteur Redis
5. Si succès : réinitialise compteur + génère JWT
6. Si trop d'échecs : bloque pendant 15 min

### Module Posts

#### `src/domain/posts/service.js`

**Dépendances** : `postsRepository`

**Méthodes** :

```javascript
async listUserPosts({ userId, publisher, limit, page })
async createUserPost({ userId, imageUrl, description, publisher })
async getUserPost({ userId, postId })
```

**Note** : Dans ce module, le service est un simple pass-through vers le repository. Dans une vraie application, il y aurait de la logique métier ici (calculs, validations business, orchestration multi-repositories, etc.).

#### `src/domain/posts/model.js`

**Classe** :
```javascript
class PostDomainModel {
  constructor({ _id, userId, imageUrl, description, publisher, created }) {
    this.id = _id;           // String
    this.userId = userId;     // String
    this.imageUrl = imageUrl; // String
    this.description = description; // String (optionnel)
    this.publisher = publisher; // String
    this.created = created;   // Date
  }
}
```

### Module Users

#### `src/domain/users/service.js`

**Dépendances** : `usersRepository`, `postsRepository`

**Méthodes** :

```javascript
// Récupère infos utilisateur
async getUserInfo({ userId })

// Récupère utilisateur avec ses posts
async getUser({ userId })
// Retourne: { user: User, posts: { data: Post[], pagination: {...} } }
```

#### `src/domain/users/model.js`

**Classe** :
```javascript
class UserDomainModel {
  constructor({ _id, name, surname, username, email, created, password }) {
    this.id = _id;
    this.name = name;
    this.surname = surname;
    this.fullName = `${name} ${surname}`;
    this.username = username;
    this.email = email;
    this.created = created;
    // password est optionnel (non inclus par défaut)
  }
}
```

### Module Token

#### `src/domain/token/model.js`

**Classe** :
```javascript
class TokenDomainModel {
  constructor({ accessToken, tokenType, roles, expiresIn }) {
    this.id = accessToken;
    this.expiresIn = expiresIn;
    this.tokenType = tokenType;
    this.roles = roles;
  }
}
```

---

## Couche Présentation (`src/presentation/`)

### HTTP

#### `src/presentation/http/app.js`

**Configuration Express** :

```javascript
// Sécurité
app.use(helmet());              // Headers de sécurité
app.use(cors());                // CORS

// Parsing
app.use(bodyParser.json({ limit: '5mb' }));
app.use(bodyParser.urlencoded({ extended: false }));

// Optimisation
app.use(compress);              // Compression GZIP

// Logs
app.use(logger('dev'));         // Morgan

// Documentation
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// JWT Authentication (global, sauf register/login)
app.use(jwt({ secret: jwtSecret, algorithms: ['HS256'] })
  .unless({ path: ['/auth/register', '/auth/login'] }));

// Routes
app.use('/auth', authRoutes.init(services));
app.use('/users', usersRoutes.init(services));

// Error Handler (doit être en dernier)
app.use(errorHandler({ trace: true }));
```

#### `src/presentation/http/middleware/endpointValidator.js`

**Validateurs disponibles** :

```javascript
// Vérifie que userId dans URL = userId du JWT
validateUserToken()

// Valide body création utilisateur
validateCreateUserBody()
// Vérifie: email (format), name, surname, username, password (complexité)

// Valide body login
validateLoginBodyParams()
// Vérifie: email (format), password

// Valide postId dans URL
validatePostId()
// Vérifie: format MongoDB ObjectID

// Valide body création post
validateCreatePostBody()
// Vérifie: imageUrl (URL valide), publisher
```

**Utilisation dans routes** :
```javascript
router.post(
  '/',
  validateCreatePostBody(),  // Middleware de validation
  asyncWrapper(async (req, res) => {
    // Si on arrive ici, la validation a réussi
  })
);
```

### Routes

#### `src/presentation/http/routes/auth/routes.js`

**Endpoints** :

```javascript
POST /auth/register
Body: { name, surname, username, email, password }
Response: { data: { user: User } }

POST /auth/login
Body: { email, password }
Response: { data: { token: Token, user: User } }
```

#### `src/presentation/http/routes/users/routes.js`

**Endpoints** :

```javascript
GET /users/:userId
Headers: Authorization: Bearer <token>
Response: { data: { user: User, posts: {...} } }
```

**Note** : Nécessite JWT token et userId doit correspondre à l'utilisateur du token.

#### `src/presentation/http/routes/posts/routes.js`

**Endpoints** :

```javascript
// Liste des posts
GET /users/:userId/posts?page=1&limit=25&publisher=xxx
Headers: Authorization: Bearer <token>
Response: { data: Post[], pagination: { total, limit, page, pages } }

// Créer un post
POST /users/:userId/posts
Headers: Authorization: Bearer <token>
Body: { imageUrl, publisher, description? }
Response: { data: Post }

// Récupérer un post
GET /users/:userId/posts/:postId
Headers: Authorization: Bearer <token>
Response: { data: Post }
```

### WebSockets

#### `src/presentation/websockets/index.js`

**Configuration Socket.io** :

```javascript
io.sockets.on('connection', (socket) => {
  // Écoute événement custom
  socket.on('custom-event', (value) => {
    // Broadcast à tous les clients
    io.emit('custom-event', value);
  });

  socket.on('disconnect', () => {
    // Log déconnexion
  });
});
```

**Usage** : Exemple simple de WebSocket. Dans une vraie app, il faudrait :
- Authentifier les connexions WebSocket
- Implémenter des rooms
- Gérer des événements métier spécifiques

---

### Swagger

#### `src/swagger/index.js`

**Définition OpenAPI** :
- Tous les endpoints documentés
- Schémas de requêtes/réponses
- Exemples de données
- Interface interactive disponible à `/docs`

---

### Signals

#### `src/signals/index.js`

**Graceful Shutdown** :

```javascript
module.exports.init = (shutdownHandler) => {
  return async () => {
    console.log('Shutting down gracefully...');
    await shutdownHandler();  // Ferme DB, serveur, etc.
    process.exit(0);
  };
};
```

**Signaux gérés** :
- `SIGINT` : Ctrl+C
- `SIGTERM` : Kill du processus

**Actions lors du shutdown** :
1. Fermer la connexion MongoDB
2. Fermer le serveur HTTP (finir requêtes en cours)
3. Fermer la connexion Redis
4. Exit propre

---

## Tests (`tests/`)

### Structure

```
tests/
├── data/
│   └── repositories/
│       ├── posts.test.js
│       └── users.test.js
├── domain/
│   └── services/
│       ├── auth.test.js
│       └── posts.test.js
├── presentation/
│   └── routes/
│       ├── auth.test.js
│       ├── users.test.js
│       └── posts.test.js
└── mockedData.js
```

### `tests/mockedData.js`

**Contenu** :
```javascript
module.exports = {
  mockUser: {
    id: '507f1f77bcf86cd799439011',
    email: 'test@example.com',
    name: 'John',
    surname: 'Doe',
    username: 'johndoe',
    password: 'hashedPassword123'
  },
  mockPost: {
    id: '507f1f77bcf86cd799439012',
    userId: '507f1f77bcf86cd799439011',
    imageUrl: 'https://example.com/image.jpg',
    publisher: 'John Doe',
    description: 'Test post'
  }
};
```

### Exemple de Test avec DI

```javascript
const sinon = require('sinon');
const { expect } = require('chai');
const serviceContainer = require('../../src/domain/posts/service');
const { mockPost } = require('../mockedData');

describe('Posts Service', () => {
  let postsService;
  let mockRepository;

  beforeEach(() => {
    // Créer un mock repository
    mockRepository = {
      listUserPosts: sinon.stub().resolves([mockPost]),
      createUserPost: sinon.stub().resolves(mockPost)
    };

    // Injecter le mock dans le service
    postsService = serviceContainer.init({
      postsRepository: mockRepository
    });
  });

  it('should list user posts', async () => {
    const result = await postsService.listUserPosts({
      userId: '123',
      page: 1,
      limit: 10
    });

    expect(result).to.be.an('array');
    expect(mockRepository.listUserPosts.calledOnce).to.be.true;
  });
});
```

---

## Fichiers de Configuration Racine

### `package.json`

**Scripts** :
```json
{
  "start": "node src/server.js",
  "debug": "nodemon src/server.js",
  "test": "mocha tests --recursive --timeout 15000 --exit",
  "coverage": "nyc --reporter html --reporter text mocha test --recursive",
  "lint": "eslint --fix ."
}
```

**Dépendances principales** :
- `express` : Framework HTTP
- `mongoose` : ORM MongoDB
- `express-jwt` : Middleware JWT
- `jsonwebtoken` : Génération JWT
- `bcryptjs` : Hash passwords
- `ioredis` : Client Redis
- `socket.io` : WebSockets
- `helmet` : Sécurité headers HTTP
- `winston` : Logging

**Dépendances de développement** :
- `mocha` : Framework de test
- `chai` : Assertions
- `sinon` : Mocks/stubs
- `supertest` : Tests HTTP
- `eslint` : Linter (Airbnb style)

### `docker-compose.yml`

**Services** :
- `app` : Application Node.js
- `mongodb` : Base de données
- `redis` : Cache et rate limiting

---

## Résumé des Responsabilités

| Fichier/Répertoire | Responsabilité | Importe | Est importé par |
|-------------------|----------------|---------|-----------------|
| `server.js` | DI Container, point d'entrée | Tout | Rien |
| `data/infrastructure/` | Connexions externes | Mongoose, Redis | Repositories |
| `data/repositories/` | Accès données | Schemas, Mapper | Services |
| `domain/services/` | Logique métier | Repositories | Routes |
| `presentation/routes/` | Endpoints HTTP | Services, Middlewares | App |
| `presentation/http/app.js` | Config Express | Routes | Server.js |
| `common/` | Code partagé | Rien | Tout |

---

## Convention de Nommage

- **Fichiers** : camelCase (`endpointValidator.js`)
- **Dossiers** : camelCase (`authenticationRepository/`)
- **Classes** : PascalCase (`PostDomainModel`)
- **Fonctions** : camelCase (`createUserToken()`)
- **Constantes** : UPPER_SNAKE_CASE (`USER_TOKEN_EXPIRATION`)
- **Variables privées** : pas de convention spéciale (closures pour encapsulation)

---

## Flux d'Import (Dépendances)

```
server.js
  ├─→ configuration/
  ├─→ common/
  ├─→ data/infrastructure/db/
  │     ├─→ mongoose
  │     └─→ schemas/
  ├─→ data/repositories/
  │     ├─→ schemas
  │     ├─→ mapper/
  │     └─→ domain/models/
  ├─→ domain/services/
  │     ├─→ repositories/
  │     ├─→ common/errors/
  │     └─→ common/constants/
  ├─→ presentation/http/app.js
  │     ├─→ express
  │     ├─→ routes/
  │     │     ├─→ services/
  │     │     └─→ middleware/
  │     └─→ swagger/
  └─→ presentation/websockets/
        └─→ socket.io
```

**Règle d'or** : Les flèches vont toujours vers le bas (couches supérieures vers couches inférieures).
