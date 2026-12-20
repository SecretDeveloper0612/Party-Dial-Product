const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/authMiddleware');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/google', authController.googleLogin);
router.post('/logout', authController.logout);
router.post('/update-token', authController.updatePushToken);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);

router.post('/complete-registration', requireAuth, authController.completeRegistration);
router.post('/check-phone', authController.checkPhone);


router.post("/check-email-role", authController.checkEmailRole);
router.post("/otp-guard", authController.otpGuard);

module.exports = router;
