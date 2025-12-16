const Post = require('../models/Post');
const Category = require('../models/Category');
const cloudinary = require('../config/cloudinary');

// @desc    Create new post
// @route   POST /api/posts
// @access  Private
exports.createPost = async (req, res) => {
  try {
    const { title, content, excerpt, categories, tags, status } = req.body;

    // Handle featured image
    let featuredImage = {};
    if (req.file) {
      featuredImage = {
        public_id: req.file.filename,
        url: req.file.path
      };
    }

    // Create post
    const post = await Post.create({
      title,
      content,
      excerpt,
      featuredImage,
      author: req.user.id,
      categories: categories ? JSON.parse(categories) : [],
      tags: tags ? tags.split(',') : [],
      status: status || 'draft',
      publishedAt: status === 'published' ? new Date() : null
    });

    // Populate author and categories
    await post.populate(['author', 'categories']);

    res.status(201).json(post);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all posts (with filtering and pagination)
// @route   GET /api/posts
// @access  Public
exports.getPosts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build query
    const query = {};
    
    // Filter by status (only show published posts for non-admins)
    if (!req.user || req.user.role !== 'admin') {
      query.status = 'published';
    } else if (req.query.status) {
      query.status = req.query.status;
    }
    
    // Filter by category
    if (req.query.category) {
      query.categories = req.query.category;
    }
    
    // Filter by author
    if (req.query.author) {
      query.author = req.query.author;
    }
    
    // Search by title or content
    if (req.query.search) {
      query.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { content: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    // Get total count for pagination
    const total = await Post.countDocuments(query);

    // Get posts with pagination
    const posts = await Post.find(query)
      .populate('author', 'name email avatar')
      .populate('categories', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      posts,
      page,
      pages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get single post by slug
// @route   GET /api/posts/:slug
// @access  Public
exports.getPostBySlug = async (req, res) => {
  try {
    const post = await Post.findOne({ slug: req.params.slug })
      .populate('author', 'name email avatar bio')
      .populate('categories', 'name slug');

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Increment views
    post.views += 1;
    await post.save();

    res.json(post);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update post
// @route   PUT /api/posts/:id
// @access  Private
exports.updatePost = async (req, res) => {
  try {
    let post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user is author or admin
    if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ 
        message: 'Not authorized to update this post' 
      });
    }

    // Update fields
    const updates = req.body;
    
    // Handle featured image update
    if (req.file) {
      // Delete old image if exists
      if (post.featuredImage && post.featuredImage.public_id) {
        await cloudinary.uploader.destroy(post.featuredImage.public_id);
      }
      
      updates.featuredImage = {
        public_id: req.file.filename,
        url: req.file.path
      };
    }

    // Parse categories if provided
    if (updates.categories) {
      updates.categories = JSON.parse(updates.categories);
    }

    // Parse tags if provided
    if (updates.tags) {
      updates.tags = updates.tags.split(',');
    }

    // Set publishedAt if status changed to published
    if (updates.status === 'published' && post.status !== 'published') {
      updates.publishedAt = new Date();
    }

    post = await Post.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate(['author', 'categories']);

    res.json(post);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete post
// @route   DELETE /api/posts/:id
// @access  Private
exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user is author or admin
    if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ 
        message: 'Not authorized to delete this post' 
      });
    }

    // Delete featured image from Cloudinary if exists
    if (post.featuredImage && post.featuredImage.public_id) {
      await cloudinary.uploader.destroy(post.featuredImage.public_id);
    }

    await post.deleteOne();

    res.json({ message: 'Post removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get featured posts
// @route   GET /api/posts/featured
// @access  Public
exports.getFeaturedPosts = async (req, res) => {
  try {
    const posts = await Post.find({ 
      status: 'published',
      isFeatured: true 
    })
      .populate('author', 'name avatar')
      .populate('categories', 'name slug')
      .sort({ publishedAt: -1 })
      .limit(5);

    res.json(posts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};