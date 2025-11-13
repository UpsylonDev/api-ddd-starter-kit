# Architecture du Projet

## Vue d'ensemble

Ce projet est une API Node.js qui implémente une **Architecture Propre (Clean Architecture)** avec **Injection de Dépendances**. L'application est organisée en couches distinctes qui communiquent dans une seule direction, garantissant la séparation des préoccupations et la testabilité.

## Principes Architecturaux

### 1. Architecture en Couches

```
┌─────────────────────────────────────────┐
│   Couche Présentation (HTTP/WS)        │  ← Routes, Controllers, Middlewares
├─────────────────────────────────────────┤
│   Couche Domaine (Business Logic)      │  ← Services, Modèles Métier
├─────────────────────────────────────────┤
│   Couche Données (Data Access)         │  ← Repositories, Mappers
├─────────────────────────────────────────┤
│   Infrastructure (DB, Redis, etc)      │  ← MongoDB, Redis, Connexions
└─────────────────────────────────────────┘
```

**Règle fondamentale** : Chaque couche ne dépend que de la couche directement en dessous. Les dépendances ne remontent jamais.

### 2. Injection de Dépendances

Toutes les dépendances sont câblées dans `src/server.js` qui agit comme **conteneur DI manuel**. Le fichier instancie les composants dans l'ordre suivant :

```javascript
// 1. Infrastructure
const db = dbContainer.init(dbConnectionString);

// 2. Repositories
const postsRepository = postsRepositoryContainer.init(db.schemas);
const usersRepository = usersRepositoryContainer.init(db.schemas);
const authenticationRepository = authenticationRepositoryContainer.init();

// 3. Services (injectent les repositories)
const authService = authServiceContainer.init({
  authenticationRepository,
  usersRepository,
  recourceLimiterRepository,
});

// 4. Application HTTP (injecte les services)
const app = appContainer.init({
  authService,
  postsService,
  usersService,
});
```

**Pattern utilisé** : Chaque module exporte une fonction `init()` qui reçoit ses dépendances et retourne un objet avec les méthodes.

## Structure des Répertoires

```
src/
├── server.js                    # Point d'entrée - Conteneur DI
├── configuration/               # Variables d'environnement
│   └── index.js
├── common/                      # Utilitaires partagés
│   ├── constants/              # Constantes de l'application
│   ├── errors/                 # Classes d'erreurs personnalisées
│   ├── logging/                # Configuration Winston
│   └── utils/                  # Fonctions utilitaires
├── data/                       # COUCHE DONNÉES
│   ├── infrastructure/
│   │   └── db/                 # Connexion MongoDB + Schemas Mongoose
│   │       ├── index.js        # Gestion connexion DB
│   │       └── schemas/        # Schémas Mongoose (User, Post)
│   ├── mapper/                 # Conversion DB ↔ Domain Models
│   │   └── index.js
│   └── repositories/           # Repositories (abstraction données)
│       ├── posts/
│       ├── users/
│       ├── authenticationRepository/
│       └── recourceLimiterRepository/
├── domain/                     # COUCHE DOMAINE
│   ├── auth/
│   │   ├── service.js          # Logique métier authentification
│   │   └── model.js            # (si applicable)
│   ├── posts/
│   │   ├── service.js          # Logique métier posts
│   │   └── model.js            # Modèle domaine Post
│   ├── users/
│   │   ├── service.js          # Logique métier users
│   │   └── model.js            # Modèle domaine User
│   └── token/
│       └── model.js            # Modèle JWT Token
├── presentation/               # COUCHE PRÉSENTATION
│   ├── http/
│   │   ├── app.js              # Configuration Express
│   │   ├── middleware/         # Validations, Auth
│   │   │   └── endpointValidator.js
│   │   ├── routes/             # Routes Express
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   └── posts/
│   │   └── utils/              # Utilitaires HTTP
│   └── websockets/             # Socket.io
│       └── index.js
├── signals/                    # Gestion signaux système (shutdown)
│   └── index.js
└── swagger/                    # Documentation OpenAPI
    └── index.js
```

## Détail des Couches

### Couche Infrastructure (`src/data/infrastructure/`)

Gère les connexions aux ressources externes.

#### `db/index.js` - Gestionnaire de Base de Données

```javascript
module.exports.init = (dbConnectionString) => {
  return {
    connect()    // Connexion à MongoDB
    close()      // Fermeture connexion
    getConnection()  // Récupère l'instance Mongoose
    schemas      // Schémas Mongoose disponibles
  };
};
```

**Responsabilités** :
- Établir la connexion MongoDB via Mongoose
- Gérer les événements de connexion (open, error, disconnected)
- Exposer les schémas Mongoose

#### `db/schemas/` - Schémas Mongoose

Définit les modèles de données MongoDB :
- `User.js` : Schéma utilisateur avec validation unique email/username
- `Post.js` : Schéma post avec pagination (mongoose-paginate)

### Couche Données (`src/data/`)

#### Repositories (`src/data/repositories/`)

Les repositories abstraient l'accès aux données et mappent les documents DB vers les modèles du domaine.

**Pattern Repository** :
```javascript
const postStore = {
  async listUserPosts(options) {
    const { Post: postSchema } = this.getSchemas();
    const docs = await postSchema.paginate(query, paginationOptions);
    // Mapping vers modèle domaine
    return docs.map(doc => mapper.toDomainModel(doc, PostDomainModel));
  }
};

module.exports.init = ({ Post }) =>
  Object.assign(Object.create(postStore), {
    getSchemas() { return { Post }; }
  });
```

**Caractéristiques** :
- Utilise `Object.create()` pour la chaîne de prototypes
- Closures pour encapsuler les schémas
- Mapping automatique DB → Domain via `mapper.toDomainModel()`

**Repositories disponibles** :

1. **postsRepository** (`posts/index.js`)
   - `listUserPosts(options)` : Liste paginée des posts
   - `createUserPost(options)` : Crée un nouveau post
   - `getUserPost(options)` : Récupère un post spécifique

2. **usersRepository** (`users/index.js`)
   - `createUser(options)` : Crée un utilisateur
   - `getUser(options)` : Récupère un utilisateur
   - `getUserInfo(options)` : Info utilisateur sans password

3. **authenticationRepository** (`authenticationRepository/index.js`)
   - `createUserToken(user)` : Génère JWT token
   - `comparePassword(password, hash)` : Vérifie password bcrypt
   - `hashPassword(password)` : Hash password avec bcrypt
   - `verifyToken(token)` : Vérifie validité JWT

4. **recourceLimiterRepository** (`recourceLimiterRepository/index.js`)
   - Utilise Redis pour rate limiting
   - Bloque les tentatives de login répétées

#### Mapper (`src/data/mapper/`)

Convertit les documents de base de données en modèles de domaine :

```javascript
const toDomainModel = (databaseDoc, DomainModel) => {
  return new DomainModel(databaseDoc);
};
```

### Couche Domaine (`src/domain/`)

Contient la **logique métier pure**, indépendante de l'infrastructure.

#### Structure d'un Module Domaine

Chaque entité métier a :
- `service.js` : Logique métier
- `model.js` : Modèle de domaine (classe/factory)

#### Services

Les services orchestrent les repositories et appliquent les règles métier.

**Exemple - Auth Service** (`domain/auth/service.js`) :

```javascript
function init({ authenticationRepository, usersRepository, recourceLimiterRepository }) {

  async function login({ email, password }) {
    // 1. Vérifier rate limiting
    const resUsername = await recourceLimiterRepository.getUserKeyForFailedLogin(email);

    // 2. Récupérer utilisateur
    const user = await usersRepository.getUser({ email, password });

    // 3. Comparer password
    const isPasswordCorrect = await authenticationRepository.comparePassword(
      password,
      user.password
    );

    // 4. Logique métier selon résultat
    if (!isPasswordCorrect) {
      return handleIncorrectLoginPassword({ email, user });
    }

    // 5. Générer token
    const token = await authenticationRepository.createUserToken(user);
    return { token, user };
  }

  return { register, login };
}
```

**Caractéristiques importantes** :
- Ne connaît **aucun détail** sur Express, HTTP, MongoDB
- Reçoit des objets JavaScript purs
- Retourne des objets JavaScript purs
- Toute la logique métier (rate limiting, validation password) est ici

#### Modèles de Domaine (`model.js`)

Classes ou factories qui représentent les entités métier :

```javascript
// domain/posts/model.js
class PostDomainModel {
  constructor({
    _id, userId, imageUrl, description, publisher, created
  }) {
    this.id = _id;
    this.userId = userId;
    this.imageUrl = imageUrl;
    this.description = description;
    this.publisher = publisher;
    this.created = created;
  }
}
```

### Couche Présentation (`src/presentation/`)

Gère l'interaction avec le monde extérieur (HTTP, WebSockets).

#### Application HTTP (`http/app.js`)

Configure l'application Express :

```javascript
module.exports.init = (services) => {
  app.use(helmet());                    // Sécurité headers
  app.use(bodyParser.json());           // Parse JSON
  app.use(compress);                    // Compression GZIP
  app.use(cors());                      // CORS

  // Swagger documentation
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

  // JWT middleware global (sauf /auth/register et /auth/login)
  app.use(jwt({ secret: jwtSecret, algorithms: ['HS256'] })
    .unless({ path: ['/auth/register', '/auth/login'] }));

  // Routes
  app.use('/auth', authRoutes.init(services));
  app.use('/users', usersRoutes.init(services));

  // Error handler global
  app.use(errorHandler({ trace: true }));

  return http.createServer(app);
};
```

#### Routes (`http/routes/`)

Chaque module de routes suit le même pattern :

```javascript
// presentation/http/routes/posts/routes.js
function init({ postsService }) {
  const router = express.Router({ mergeParams: true });

  router.get(
    '/',
    validateUserToken(),           // Middleware validation
    asyncWrapper(async (req, res) => {
      const result = await postsService.listUserPosts({
        userId: req.params.userId,
        page: parseInt(req.query.page, 10),
        limit: parseInt(req.query.limit, 10)
      });
      return res.send(result);
    })
  );

  return router;
}
```

**Pattern important** :
1. Middlewares pour validation (ne modifient PAS les données)
2. Service appelé comme dernier handler
3. `asyncWrapper` pour gestion automatique des erreurs async
4. Pas d'utilisation de `res.locals` pour passer des données

#### Middlewares (`http/middleware/`)

**endpointValidator.js** : Validations avec `express-validator`

Types de validations :
- `validateUserToken()` : Vérifie que userId dans URL = userId du token JWT
- `validateCreateUserBody()` : Valide body création utilisateur
- `validateLoginBodyParams()` : Valide email + password
- `validatePostId()` : Vérifie format MongoDB ObjectID
- `validateCreatePostBody()` : Valide imageUrl + publisher

**Pattern de validation** :
```javascript
const validateCreatePostBody = () => [
  body('imageUrl').exists().isURL(),
  body('publisher').exists(),
  validate  // Fonction qui collecte les erreurs
];
```

#### WebSockets (`websockets/index.js`)

Configuration Socket.io simple :

```javascript
module.exports.init = (httpServer) => {
  const io = socketIO(httpServer);

  io.sockets.on('connection', (socket) => {
    socket.on('custom-event', (value) => {
      io.emit('custom-event', value);
    });
  });
};
```

## Flux de Données

### Exemple : Création d'un Post

```
1. Client HTTP POST /users/123/posts
   ↓
2. Express Router (presentation/http/routes/posts/routes.js)
   ↓
3. Middlewares
   - validateUserToken() : Vérifie JWT et userId
   - validateCreatePostBody() : Valide imageUrl, publisher
   ↓
4. Route Handler (asyncWrapper)
   - Extrait données de req.body et req.params
   ↓
5. postsService.createUserPost() (domain/posts/service.js)
   - Applique logique métier (si nécessaire)
   ↓
6. postsRepository.createUserPost() (data/repositories/posts/)
   - Crée document MongoDB
   - Mappe vers PostDomainModel
   ↓
7. Retour JSON au client
```

### Exemple : Login avec Rate Limiting

```
1. POST /auth/login { email, password }
   ↓
2. authRoutes (presentation/http/routes/auth/)
   ↓
3. validateLoginBodyParams() middleware
   ↓
4. authService.login() (domain/auth/service.js)
   - Récupère compteur d'échecs (recourceLimiterRepository → Redis)
   - Vérifie si rate limit dépassé
   - Récupère user (usersRepository → MongoDB)
   - Compare password (authenticationRepository → bcrypt)
   - Si échec : incrémente compteur Redis
   - Si succès : génère JWT token
   ↓
5. Retour { token, user }
```

## Patterns et Conventions

### 1. Factory Functions avec `.init()`

Chaque module expose une fonction `init()` :

```javascript
// Mauvais (dépendance implicite)
const service = require('./service');
service.doSomething();

// Bon (injection explicite)
const serviceContainer = require('./service');
const service = serviceContainer.init({ dependency1, dependency2 });
service.doSomething();
```

**Avantages** :
- Dépendances explicites
- Facilite les tests (injection de mocks)
- Pas de dépendances circulaires

### 2. Prototype Chain pour Repositories

```javascript
const postStore = {
  async listUserPosts(options) { /* ... */ }
};

module.exports.init = (schemas) =>
  Object.assign(Object.create(postStore), {
    getSchemas() { return schemas; }
  });
```

- Méthodes sur le prototype (`postStore`)
- Closures pour les données privées (`getSchemas`)

### 3. Async Error Handling

Utilise `@dimosbotsaris/express-async-handler` :

```javascript
router.get('/', asyncWrapper(async (req, res) => {
  // Si cette ligne throw une erreur, elle sera catchée automatiquement
  const data = await service.getData();
  res.send(data);
}));
```

Les erreurs sont traitées par le middleware global `errorHandler`.

### 4. Gestion des Erreurs

Erreurs personnalisées dans `common/errors/` :

```javascript
throw new errors.NotFound('User not found');
throw new errors.Unauthorized('Invalid credentials');
throw new errors.TooManyRequests('Too many login attempts');
```

Le middleware `errorHandler` convertit automatiquement en réponses HTTP appropriées.

## Authentification et Sécurité

### JWT (JSON Web Tokens)

1. **Génération** (`authenticationRepository.createUserToken()`) :
   ```javascript
   jwt.sign({
     email: user.email,
     fullName: user.fullName,
     _id: user.id,
     roles: [USER_ROLE]
   }, jwtSecret, { expiresIn: USER_TOKEN_EXPIRATION });
   ```

2. **Vérification** : Middleware `express-jwt` global
   ```javascript
   app.use(jwt({ secret: jwtSecret, algorithms: ['HS256'] })
     .unless({ path: ['/auth/register', '/auth/login'] }));
   ```

3. **Autorisation** : Middleware `validateUserToken()`
   - Vérifie que `req.params.userId === req.user._id`
   - Empêche les utilisateurs de modifier les données d'autres users

### Rate Limiting

Implémenté avec Redis via `rate-limiter-flexible` :

```javascript
// Après 5 tentatives échouées
if (failedAttempts > maxConsecutiveFailsByUsername) {
  throw new errors.TooManyRequests('Retry after X seconds');
}
```

### Hashing Passwords

bcrypt avec 10 salt rounds :
```javascript
const salt = await bcrypt.genSalt(10);
const hashedPassword = await bcrypt.hash(password, salt);
```

## Tests

Structure miroir de `src/` :

```
tests/
├── data/
│   └── repositories/     # Tests des repositories
├── domain/
│   └── services/         # Tests des services
├── presentation/
│   └── routes/          # Tests d'intégration HTTP
└── mockedData.js        # Données de test
```

**Stack de test** :
- **Mocha** : Framework de test
- **Chai** : Assertions
- **Sinon** : Mocks et stubs
- **Supertest** : Tests HTTP

**Exemple de test avec DI** :
```javascript
const serviceContainer = require('../../src/domain/posts/service');
const mockRepository = {
  listUserPosts: sinon.stub().resolves(mockData)
};
const service = serviceContainer.init({ postsRepository: mockRepository });
```

## Clustering et Performance

### Worker Processes (`common/utils/workerProcesses/`)

```javascript
if (cluster.isMaster) {
  setupWorkerProcesses();  // Fork workers
} else {
  app.listen(httpPort);    // Chaque worker écoute le port
}
```

- Utilise tous les CPU cores disponibles
- Load balancing automatique par Node.js

### Graceful Shutdown (`signals/index.js`)

```javascript
process.on('SIGINT', async () => {
  await db.close();        // Ferme connexions DB
  await server.close();    // Ferme serveur HTTP
});
```

## Documentation API

**Swagger UI** disponible à `/docs` :
- Défini dans `src/swagger/index.js`
- Documentation OpenAPI complète
- Interface interactive pour tester l'API

## Variables d'Environnement

Fichier `.env` requis :

```env
DATABASE_URL=mongodb://localhost:27017/nodejs-api
HTTP_PORT=5555
JWT_SECRET=your-secret-key
REDIS_URL=redis://localhost:6379
```

Configuration centralisée dans `src/configuration/index.js`.

## Points Clés pour les Développeurs

### ✅ À Faire

1. **Toujours utiliser l'injection de dépendances**
   ```javascript
   module.exports.init = (dependencies) => { /* ... */ };
   ```

2. **Services ne doivent jamais importer Express ou Mongoose directement**
   - Garder la logique métier pure

3. **Middlewares de validation ne modifient PAS les données**
   - Valider ou rejeter uniquement

4. **Utiliser asyncWrapper pour les routes async**
   ```javascript
   router.get('/', asyncWrapper(async (req, res) => { /* ... */ }));
   ```

5. **Mapper DB documents vers Domain Models**
   ```javascript
   return mapper.toDomainModel(doc, PostDomainModel);
   ```

### ❌ À Éviter

1. **Importer directement les modules sans .init()**
2. **Utiliser res.locals pour passer des données aux services**
3. **Mélanger logique métier et logique HTTP**
4. **Accéder directement à MongoDB depuis les services**
5. **Oublier de hasher les passwords**

## Commandes de Développement

```bash
npm start              # Démarre le serveur
npm run debug          # Mode dev avec nodemon
npm test               # Lance tous les tests
npm run coverage       # Tests avec rapport de couverture
npm run lint           # ESLint avec auto-fix
docker-compose up      # Lance MongoDB + Redis + App
```

## Résumé

Cette architecture garantit :
- ✅ **Testabilité** : Chaque couche peut être testée indépendamment
- ✅ **Maintenabilité** : Séparation claire des responsabilités
- ✅ **Évolutivité** : Facile d'ajouter de nouvelles fonctionnalités
- ✅ **Indépendance** : Changer de DB ou framework HTTP sans refonte complète
- ✅ **Clarté** : Le flux de données est unidirectionnel et prévisible
