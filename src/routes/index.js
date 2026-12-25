// Semua route berada di bawah /api.
const express = require('express');
const authRoutes = require('./authRoutes');
const newsRoutes = require('./newsRoutes');
const journalRoutes = require('./journalRoutes');
const bookmarkRoutes = require('./bookmarkRoutes');
const userRoutes = require('./userRoutes');
const aiRoutes = require('./aiRoutes');
const { cekStatus } = require('../controllers/statusController');
const { tangani } = require('../utils/respon');

const router = express.Router();

router.get('/status', tangani(cekStatus));
router.use('/auth', authRoutes);
router.use('/news', newsRoutes);
router.use('/journals', journalRoutes);
router.use('/bookmarks', bookmarkRoutes);
router.use('/users', userRoutes);
router.use('/ai/discussions', aiRoutes);

module.exports = router;
