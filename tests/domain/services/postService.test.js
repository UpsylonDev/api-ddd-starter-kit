import {
  describe, it, expect, beforeEach, afterEach, vi,
} from 'vitest';

// Use dynamic import with createRequire for CommonJS modules
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

const Post = require('../../../src/domain/posts/model');
const postServiceFactory = require('../../../src/domain/posts/service');

function createMockPostRepository() {
  return {
    listUserPosts: vi.fn(),
    getUserPost: vi.fn(),
    createPost: vi.fn(),
    updatePost: vi.fn(),
    deletePost: vi.fn(),
  };
}

function createPosts() {
  const alex = new Post({
    imageUrl: 'www.test.com',
    description: 'test1',
    publisher: 'Aris',
    created: '2017-08-30T08:17:50.460Z',
    _id: '5a3b9a95e9f13308a30740a5',
  });
  const aris = new Post({
    imageUrl: 'www.test1.com',
    description: 'test2',
    publisher: 'Alex',
    created: '2017-08-30T08:17:50.460Z',
    _id: 'testid2',
  });
  return [alex, aris];
}

describe('Post Service - Domain Layer', () => {
  let postRepository;
  let postService;

  beforeEach(() => {
    postRepository = createMockPostRepository();
    postService = postServiceFactory.init({ postsRepository: postRepository });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('listUserPosts', () => {
    it('should call the repository and return list of user posts', async () => {
      const mockPosts = createPosts();
      const mockPagination = {
        page: 1,
        limit: 15,
        total: 2,
        pages: 1,
      };

      postRepository.listUserPosts.mockResolvedValue({
        data: mockPosts,
        pagination: mockPagination,
      });

      const result = await postService.listUserPosts({
        userId: '5a510cf183fd9d0c74898e74',
        page: 1,
        limit: 15,
      });

      expect(postRepository.listUserPosts).toHaveBeenCalledTimes(1);
      expect(postRepository.listUserPosts).toHaveBeenCalledWith({
        userId: '5a510cf183fd9d0c74898e74',
        page: 1,
        limit: 15,
      });
      expect(result.data).toHaveLength(2);
      expect(result.data).toEqual(mockPosts);
      expect(result.pagination.total).toBe(2);
    });

    it('should handle empty results from repository', async () => {
      postRepository.listUserPosts.mockResolvedValue({
        data: [],
        pagination: {
          page: 1,
          limit: 15,
          total: 0,
          pages: 0,
        },
      });

      const result = await postService.listUserPosts({
        userId: '5a510cf183fd9d0c74898e74',
        page: 1,
        limit: 15,
      });

      expect(result.data).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
    });
  });

  describe('getUserPost', () => {
    it('should retrieve a single post by ID', async () => {
      const mockPost = createPosts()[0];
      postRepository.getUserPost.mockResolvedValue(mockPost);

      const result = await postService.getUserPost({
        userId: '5a510cf183fd9d0c74898e74',
        postId: '5a3b9a95e9f13308a30740a5',
      });

      expect(postRepository.getUserPost).toHaveBeenCalledTimes(1);
      expect(postRepository.getUserPost).toHaveBeenCalledWith({
        userId: '5a510cf183fd9d0c74898e74',
        postId: '5a3b9a95e9f13308a30740a5',
      });
      expect(result).toEqual(mockPost);
    });

    it('should return null when post is not found', async () => {
      postRepository.getUserPost.mockResolvedValue(null);

      const result = await postService.getUserPost({
        userId: '5a510cf183fd9d0c74898e74',
        postId: 'nonexistent',
      });

      expect(result).toBeNull();
    });
  });
});
