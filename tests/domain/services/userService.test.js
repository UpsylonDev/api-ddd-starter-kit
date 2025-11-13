import {
  describe, it, expect, beforeEach, afterEach, vi,
} from 'vitest';

// Use dynamic import with createRequire for CommonJS modules
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

const userServiceFactory = require('../../../src/domain/users/service');

function createMockUsersRepository() {
  return {
    getUser: vi.fn(),
    createUser: vi.fn(),
    updateUser: vi.fn(),
    deleteUser: vi.fn(),
  };
}

function createMockPostsRepository() {
  return {
    listUserPosts: vi.fn(),
    getUserPost: vi.fn(),
    createPost: vi.fn(),
    updatePost: vi.fn(),
    deletePost: vi.fn(),
  };
}

describe('User Service - Domain Layer', () => {
  let usersRepository;
  let postsRepository;
  let userService;

  beforeEach(() => {
    usersRepository = createMockUsersRepository();
    postsRepository = createMockPostsRepository();
    userService = userServiceFactory.init({
      usersRepository,
      postsRepository,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('getUser', () => {
    it('should retrieve user with their posts', async () => {
      const mockUser = {
        _id: '5a510cf183fd9d0c74898e74',
        email: 'john.doe@example.com',
        fullName: 'John Doe',
        created: '2023-01-15T10:30:00.000Z',
      };

      const mockPosts = {
        data: [
          {
            _id: 'post1',
            userId: '5a510cf183fd9d0c74898e74',
            imageUrl: 'https://example.com/image1.jpg',
            description: 'First post',
            publisher: 'facebook',
          },
          {
            _id: 'post2',
            userId: '5a510cf183fd9d0c74898e74',
            imageUrl: 'https://example.com/image2.jpg',
            description: 'Second post',
            publisher: 'twitter',
          },
        ],
        pagination: {
          page: 1,
          limit: 15,
          total: 2,
          pages: 1,
        },
      };

      usersRepository.getUser.mockResolvedValue(mockUser);
      postsRepository.listUserPosts.mockResolvedValue(mockPosts);

      const result = await userService.getUser({
        userId: '5a510cf183fd9d0c74898e74',
      });

      expect(usersRepository.getUser).toHaveBeenCalledTimes(1);
      expect(postsRepository.listUserPosts).toHaveBeenCalledTimes(1);
      expect(usersRepository.getUser).toHaveBeenCalledWith({
        userId: '5a510cf183fd9d0c74898e74',
      });
      expect(postsRepository.listUserPosts).toHaveBeenCalledWith({
        userId: '5a510cf183fd9d0c74898e74',
      });
      expect(result.user).toEqual(mockUser);
      expect(result.posts).toEqual(mockPosts);
    });

    it('should handle user with no posts', async () => {
      const mockUser = {
        _id: '5a510cf183fd9d0c74898e74',
        email: 'jane.doe@example.com',
        fullName: 'Jane Doe',
        created: '2023-02-20T14:45:00.000Z',
      };

      const emptyPosts = {
        data: [],
        pagination: {
          page: 1,
          limit: 15,
          total: 0,
          pages: 0,
        },
      };

      usersRepository.getUser.mockResolvedValue(mockUser);
      postsRepository.listUserPosts.mockResolvedValue(emptyPosts);

      const result = await userService.getUser({
        userId: '5a510cf183fd9d0c74898e74',
      });

      expect(result.user).toEqual(mockUser);
      expect(result.posts.data).toHaveLength(0);
      expect(result.posts.pagination.total).toBe(0);
    });

    it('should handle non-existent user', async () => {
      usersRepository.getUser.mockResolvedValue(null);
      postsRepository.listUserPosts.mockResolvedValue({
        data: [],
        pagination: {
          page: 1,
          limit: 15,
          total: 0,
          pages: 0,
        },
      });

      const result = await userService.getUser({
        userId: 'nonexistent',
      });

      expect(result.user).toBeNull();
    });

    it('should execute both repository calls in parallel', async () => {
      const mockUser = {
        _id: '5a510cf183fd9d0c74898e74',
        email: 'parallel@example.com',
        fullName: 'Parallel User',
      };

      const mockPosts = {
        data: [],
        pagination: {
          page: 1, limit: 15, total: 0, pages: 0,
        },
      };

      // Track the order of execution
      const executionOrder = [];

      usersRepository.getUser.mockImplementation(async () => {
        executionOrder.push('user-start');
        await new Promise((resolve) => { setTimeout(resolve, 10); });
        executionOrder.push('user-end');
        return mockUser;
      });

      postsRepository.listUserPosts.mockImplementation(async () => {
        executionOrder.push('posts-start');
        await new Promise((resolve) => { setTimeout(resolve, 10); });
        executionOrder.push('posts-end');
        return mockPosts;
      });

      await userService.getUser({ userId: '5a510cf183fd9d0c74898e74' });

      // Both should start before either finishes (parallel execution)
      expect(executionOrder[0]).toBe('user-start');
      expect(executionOrder[1]).toBe('posts-start');
    });
  });
});
