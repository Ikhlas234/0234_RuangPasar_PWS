// Semua route berada di bawah /api.
const express = require('express');
const authRoutes = require('./authRoutes');
const newsRoutes = require('./newsRoutes');
const journalRoutes = require('./journalRoutes');
const { cekStatus } = require('../controllers/statusController');
const { tangani } = require('../utils/respon');

const router = express.Router();

router.get('/status', tangani(cekStatus));
router.use('/auth', authRoutes);
router.use('/news', newsRoutes);
router.use('/journals', journalRoutes);

module.exports = router;
