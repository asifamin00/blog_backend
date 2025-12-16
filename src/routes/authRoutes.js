const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { uploadAvatar } = require('../middleware/upload');

// Public routes
router.post('/register', authController.register);
router.post('/login', authController.login);

// Protected routes
router.get('/me', protect, authController.getMe);
router.put('/update-profile', protect, uploadAvatar.single('avatar'), authController.updateProfile);
router.put('/change-password', protect, authController.changePassword);

module.exports = router;