const express = require('express');
const router = express.Router();
const seoController = require('../controllers/seoController');

router.get('/bootstrap', seoController.getBootstrap);
router.put('/overrides', seoController.upsertPageOverride);
router.delete('/overrides', seoController.deletePageOverride);
router.post('/cities', seoController.upsertCity);
router.put('/settings', seoController.updateSettings);

module.exports = router;
