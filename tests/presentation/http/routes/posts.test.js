import {
  describe, it, expect, beforeEach, afterEach, vi,
} from 'vitest';

// Use dynamic import with createRequire for CommonJS modules
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

const request = require('supertest');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const postsRepositoryContainer = require('../../../../src/data/repositories/posts');
const usersRepositoryContainer = require('../../../../src/data/repositories/users');
const authenticationRepositoryContainer = require('../../../../src/data/repositories/authenticationRepository');
const recourceLimiterRepositoryContainer = require('../../../../src/data/repositories/recourceLimiterRepository');
const authServiceContainer = require('../../../../src/domain/auth/service');
const postsServiceContainer = require('../../../../src/domain/posts/service');
const usersServiceContainer = require('../../../../src/domain/users/service');
const appContainer = require('../../../../src/presentation/http/app');

const db = vi.fn();
const authenticationRepository = authenticationRepositoryContainer.init();
const postsRepository = postsRepositoryContainer.init(db);
const usersRepository = usersRepositoryContainer.init(db);
const recourceLimiterRepository = recourceLimiterRepositoryContainer.init();

const authService = authServiceContainer.init({
  authenticationRepository,
  usersRepository,
  recourceLimiterRepository,
});

const postsService = postsServiceContainer.init({
  postsRepository,
});

const usersService = usersServiceContainer.init({
  usersRepository,
  postsRepository,
});

const app = appContainer.init({
  authService,
  postsService,
  usersService,
});

describe('Post Routes - Presentation Layer', () => {
  const jwtSecret = process.env.JWT_SECRET;
  const testEmail = 'kent@gmail.com';
  const testFullname = 'Clark Kent';
  const testID = '5fb02910c74ce3697859cee2';
  const wrongUserId = '3ca12910c74ce3697859caa1';
  let testToken;

  describe('GET /users/:userId/posts', () => {
    beforeEach(() => {
      vi.clearAllMocks();
      testToken = jwt.sign(
        { email: testEmail, fullName: testFullname, _id: testID },
        jwtSecret,
        { expiresIn: '2h' },
      );
      vi.spyOn(postsService, 'listUserPosts');
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should return 200 and array of posts for authenticated user', async () => {
      const mockPosts = [
        {
          imageUrl: 'https://example.com/image1.jpg',
          description: 'test text content1',
          publisher: 'Alex',
          created: '2017-08-30T08:17:50.460Z',
          _id: '5a3b9a95e9f13308a30740a5',
        },
        {
          imageUrl: 'https://example.com/image2.jpg',
          description: 'test text content2',
          publisher: 'Aris',
          created: '2017-08-30T08:17:50.460Z',
          _id: 'testId2',
        },
      ];

      postsService.listUserPosts.mockResolvedValue(mockPosts);

      const res = await request(app)
        .get(`/users/${testID}/posts`)
        .set('Authorization', `Bearer ${testToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveLength(mockPosts.length);
      expect(postsService.listUserPosts).toHaveBeenCalledTimes(1);
    });

    it('should return 403 when accessing another user posts', async () => {
      const res = await request(app)
        .get(`/users/${wrongUserId}/posts`)
        .set('Authorization', `Bearer ${testToken}`);

      expect(res.statusCode).toBe(403);
    });

    it('should return 401 when no token is provided', async () => {
      const res = await request(app)
        .get(`/users/${testID}/posts`);

      expect(res.statusCode).toBe(401);
    });

    it('should return 401 when invalid token is provided', async () => {
      const res = await request(app)
        .get(`/users/${testID}/posts`)
        .set('Authorization', `Bearer ${testToken}invalid`);

      expect(res.statusCode).toBe(401);
    });

    it('should return 401 when expired token is provided', async () => {
      const expiredToken = jwt.sign(
        { email: testEmail, fullName: testFullname, _id: testID },
        jwtSecret,
        { expiresIn: '0s' },
      );

      const res = await request(app)
        .get(`/users/${testID}/posts`)
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.statusCode).toBe(401);
    });
  });
});
