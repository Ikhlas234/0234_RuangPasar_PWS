// Semua route berada di bawah /api.
const express = require('express');
const { cekStatus } = require('../controllers/statusController');
const { tangani } = require('../utils/respon');

const router = express.Router();

router.get('/status', tangani(cekStatus));

module.exports = router;
