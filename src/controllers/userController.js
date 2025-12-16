const User = require('../models/User');
const Post = require('../models/Post');

// @desc    Get user profile
// @route   GET /api/users/:id
// @access  Public
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -__v');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get user's published posts
    const posts = await Post.find({ 
      author: user._id, 
      status: 'published' 
    })
      .select('title slug excerpt featuredImage createdAt readTime views')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      user,
      posts
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};