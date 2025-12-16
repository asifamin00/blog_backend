const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { protect } = require('../middleware/auth');
const admin = require('../middleware/admin');

// Admin dashboard
router.get('/dashboard', protect, admin, adminController.getDashboardStats);

// User management
router.get('/users', protect, admin, adminController.getAllUsers);
router.put('/users/:id', protect, admin, adminController.updateUser);
router.delete('/users/:id', protect, admin, adminController.deleteUser);

// Post management
router.get('/posts', protect, admin, adminController.getAllPosts);

// Category management
router.get('/categories', protect, admin, adminController.getAllCategories);
router.post('/categories', protect, admin, adminController.createCategory);
router.put('/categories/:id', protect, admin, adminController.updateCategory);
router.delete('/categories/:id', protect, admin, adminController.deleteCategory);

module.exports = router;