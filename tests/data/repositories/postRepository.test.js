import {
  describe, it, expect, beforeEach, afterEach, vi,
} from 'vitest';

// Use dynamic import with createRequire for CommonJS modules
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

// Create chainable mock for findOne
const createFindOneMock = () => {
  const mockChain = {
    lean: vi.fn().mockReturnThis(),
    exec: vi.fn(),
  };
  return mockChain;
};

const mockPostSchema = {
  paginate: vi.fn(),
  findOne: vi.fn(() => {
    const chain = createFindOneMock();
    return chain;
  }),
  create: vi.fn(),
  findOneAndUpdate: vi.fn(),
  findOneAndDelete: vi.fn(),
};

const mockSchemas = {
  Post: mockPostSchema,
};

const postRepositoryContainer = require('../../../src/data/repositories/posts');

describe('Post Repository - Data Layer', () => {
  let postRepository;

  beforeEach(() => {
    postRepository = postRepositoryContainer.init(mockSchemas);
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('listUserPosts', () => {
    it('should call the database and return paginated list of posts', async () => {
      const mockPosts = [
        {
          _id: '5a510cf183fd9d0c74898e74',
          userId: '5a510cf183fd9d0c74898e74',
          imageUrl: 'https://example.com/image1.jpg',
          publisher: 'fb',
          description: 'Test post 1',
        },
        {
          _id: '5a510cf183fd9d0c74898e75',
          userId: '5a510cf183fd9d0c74898e74',
          imageUrl: 'https://example.com/image2.jpg',
          publisher: 'twitter',
          description: 'Test post 2',
        },
        {
          _id: '5a510cf183fd9d0c74898e76',
          userId: '5a510cf183fd9d0c74898e74',
          imageUrl: 'https://example.com/image3.jpg',
          publisher: 'instagram',
          description: 'Test post 3',
        },
      ];

      mockPostSchema.paginate.mockResolvedValue({
        docs: mockPosts,
        page: 1,
        limit: 15,
        pages: 1,
        total: 3,
      });

      const response = await postRepository.listUserPosts({
        userId: '5a510cf183fd9d0c74898e74',
        page: 1,
        limit: 15,
      });

      expect(mockPostSchema.paginate).toHaveBeenCalledTimes(1);
      expect(response.data).toHaveLength(3);
      expect(response.pagination.total).toBe(3);
      expect(response.pagination.limit).toBe(15);
      expect(response.pagination.page).toBe(1);
      expect(response.pagination.pages).toBe(1);
    });

    it('should handle empty results', async () => {
      // When docs is empty, the repository returns DEFAULT_PAGINATION_CONTENT
      mockPostSchema.paginate.mockResolvedValue({
        docs: [],
        page: 1,
        limit: 15,
        pages: 0,
        total: 0,
      });

      const response = await postRepository.listUserPosts({
        userId: '5a510cf183fd9d0c74898e74',
        page: 1,
        limit: 15,
      });

      expect(response.data).toHaveLength(0);
      // Default pagination content returns an empty pagination object
      expect(response.pagination).toEqual({});
    });

    it('should respect pagination parameters', async () => {
      // Provide actual docs so pagination is returned
      const mockPosts = [
        {
          _id: '5a510cf183fd9d0c74898e76',
          userId: '5a510cf183fd9d0c74898e74',
          imageUrl: 'https://example.com/image.jpg',
          publisher: 'twitter',
          description: 'Test post',
        },
      ];

      mockPostSchema.paginate.mockResolvedValue({
        docs: mockPosts,
        page: 2,
        limit: 10,
        pages: 3,
        total: 25,
      });

      const response = await postRepository.listUserPosts({
        userId: '5a510cf183fd9d0c74898e74',
        page: 2,
        limit: 10,
      });

      expect(response.pagination.page).toBe(2);
      expect(response.pagination.limit).toBe(10);
      expect(response.pagination.total).toBe(25);
      expect(response.pagination.pages).toBe(3);
    });
  });

  describe('getUserPost', () => {
    it('should retrieve a single post by ID and userId', async () => {
      const mockPost = {
        _id: '5a510cf183fd9d0c74898e74',
        userId: '5a510cf183fd9d0c74898e74',
        imageUrl: 'https://example.com/image1.jpg',
        publisher: 'fb',
        description: 'Test post',
      };

      // Setup the chainable mock
      const mockChain = createFindOneMock();
      mockChain.exec.mockResolvedValue(mockPost);
      mockPostSchema.findOne.mockReturnValue(mockChain);

      const result = await postRepository.getUserPost({
        userId: '5a510cf183fd9d0c74898e74',
        postId: '5a510cf183fd9d0c74898e74',
      });

      expect(mockPostSchema.findOne).toHaveBeenCalledTimes(1);
      expect(mockChain.lean).toHaveBeenCalledTimes(1);
      expect(mockChain.exec).toHaveBeenCalledTimes(1);
      // The mapper transforms _id to id via the Post domain model
      expect(result.id).toBe(mockPost._id);
      expect(result.userId).toBe(mockPost.userId);
    });

    it('should throw NotFound error when post is not found', async () => {
      // Setup the chainable mock to return null
      const mockChain = createFindOneMock();
      mockChain.exec.mockResolvedValue(null);
      mockPostSchema.findOne.mockReturnValue(mockChain);

      await expect(
        postRepository.getUserPost({
          userId: '5a510cf183fd9d0c74898e74',
          postId: 'nonexistent',
        }),
      ).rejects.toThrow('Post with id nonexistent not found.');
    });
  });
});
