# Testing avec Vitest

Ce projet utilise **Vitest** comme framework de test moderne et performant, remplaçant l'ancien setup Mocha/Chai.

## Pourquoi Vitest ?

- **Performance**: Exécution des tests jusqu'à 10x plus rapide grâce à Vite
- **Compatibilité**: API compatible avec Jest, facilitant la migration
- **ESM natif**: Support natif des modules ES6
- **Watch mode intelligent**: Re-exécution uniquement des tests affectés
- **UI moderne**: Interface web interactive pour visualiser les tests
- **Coverage intégré**: Support natif de la couverture de code avec c8/v8

## Structure des Tests

Les tests suivent l'architecture Clean Architecture du projet avec 3 couches distinctes :

```
tests/
├── data/                    # Tests de la couche Data (Repositories)
│   └── repositories/
│       └── postRepository.test.js
├── domain/                  # Tests de la couche Domain (Services)
│   └── services/
│       ├── postService.test.js
│       └── userService.test.js
└── presentation/            # Tests de la couche Presentation (Routes/Controllers)
    └── http/
        └── routes/
            └── posts.test.js
```

### Principes de Test par Couche

#### 1. Tests de la Couche Domain (Services)

Les tests de services vérifient la **logique métier** en isolant complètement les dépendances.

**Exemple**: `tests/domain/services/userService.test.js`

```javascript
// ✅ Mock des repositories injectés
function createMockUsersRepository() {
  return {
    getUser: vi.fn(),
    createUser: vi.fn(),
  };
}

// ✅ Test de la logique métier
it('should retrieve user with their posts', async () => {
  usersRepository.getUser.mockResolvedValue(mockUser);
  postsRepository.listUserPosts.mockResolvedValue(mockPosts);

  const result = await userService.getUser({ userId: 'xxx' });

  expect(result.user).toEqual(mockUser);
  expect(result.posts).toEqual(mockPosts);
});
```

**Points clés**:
- Mock complet des repositories
- Test de la logique d'orchestration
- Vérification des appels et transformations

#### 2. Tests de la Couche Data (Repositories)

Les tests de repositories vérifient l'**accès aux données** et le mapping vers les modèles de domaine.

**Exemple**: `tests/data/repositories/postRepository.test.js`

```javascript
// ✅ Mock du schema MongoDB
const mockPostSchema = {
  paginate: vi.fn(),
  findOne: vi.fn(() => ({
    lean: vi.fn().mockReturnThis(),
    exec: vi.fn(),
  })),
};

// ✅ Test du repository
it('should call database and return paginated posts', async () => {
  mockPostSchema.paginate.mockResolvedValue({
    docs: mockPosts,
    total: 3,
  });

  const response = await postRepository.listUserPosts({
    userId: 'xxx',
    page: 1,
    limit: 15,
  });

  expect(response.data).toHaveLength(3);
  expect(response.pagination.total).toBe(3);
});
```

**Points clés**:
- Mock des schemas Mongoose
- Test du mapping vers les modèles de domaine
- Vérification de la pagination et filtres

#### 3. Tests de la Couche Presentation (Routes)

Les tests de routes vérifient les **contrôleurs HTTP** incluant l'authentification et validation.

**Exemple**: `tests/presentation/http/routes/posts.test.js`

```javascript
// ✅ Test d'intégration avec Express
it('should return 200 and posts for authenticated user', async () => {
  const testToken = jwt.sign({ _id: testID }, jwtSecret);
  postsService.listUserPosts.mockResolvedValue(mockPosts);

  const res = await request(app)
    .get(`/users/${testID}/posts`)
    .set('Authorization', `Bearer ${testToken}`);

  expect(res.statusCode).toBe(200);
  expect(res.body).toHaveLength(2);
});
```

**Points clés**:
- Test d'intégration avec supertest
- Vérification de l'authentification JWT
- Test des codes de statut HTTP

## Commandes Disponibles

```bash
# Exécuter tous les tests
npm test

# Exécuter les tests en mode watch
npm run test:watch

# Ouvrir l'interface UI interactive
npm run test:ui

# Générer le rapport de couverture
npm run coverage
```

## Configuration Vitest

Le fichier `vitest.config.js` configure :

- **Environment**: Node.js
- **Globals**: Active les globals (describe, it, expect) sans import
- **Timeout**: 15 secondes pour les tests longs
- **Coverage**: Rapports HTML + texte avec v8

```javascript
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
    },
    testTimeout: 15000,
  },
});
```

## Bonnes Pratiques

### 1. Utiliser vi.fn() pour les Mocks

```javascript
// ✅ Bon
const mockRepository = {
  getUser: vi.fn().mockResolvedValue(mockUser),
};

// ❌ Éviter
const mockRepository = {
  getUser: () => Promise.resolve(mockUser),
};
```

### 2. Nettoyer les Mocks

```javascript
beforeEach(() => {
  // Setup
});

afterEach(() => {
  vi.clearAllMocks(); // ✅ Nettoyer après chaque test
});
```

### 3. Tests Descriptifs

```javascript
// ✅ Bon - décrit clairement l'intention
it('should return 403 when accessing another user posts', async () => {
  // ...
});

// ❌ Éviter - trop vague
it('should fail', async () => {
  // ...
});
```

### 4. Tester les Cas Limites

```javascript
describe('listUserPosts', () => {
  it('should handle empty results');
  it('should handle pagination parameters');
  it('should handle non-existent users');
});
```

## Migration depuis Mocha/Chai

Si vous avez d'anciens tests Mocha/Chai, voici les équivalences :

| Mocha/Chai | Vitest |
|------------|--------|
| `const { expect } = require('chai')` | `import { expect } from 'vitest'` |
| `sinon.stub()` | `vi.fn()` |
| `sinon.restore()` | `vi.clearAllMocks()` |
| `.resolves()` | `.mockResolvedValue()` |
| `.rejects()` | `.mockRejectedValue()` |

## Couverture de Code

Après avoir exécuté `npm run coverage`, consultez :

- **Terminal**: Résumé textuel de la couverture
- **Browser**: Ouvrez `coverage/index.html` pour un rapport détaillé

### Objectifs de Couverture

- **Data Layer**: > 80%
- **Domain Layer**: > 90%
- **Presentation Layer**: > 75%

## Ressources

- [Documentation Vitest](https://vitest.dev/)
- [API Reference](https://vitest.dev/api/)
- [Guides de Migration](https://vitest.dev/guide/migration.html)
