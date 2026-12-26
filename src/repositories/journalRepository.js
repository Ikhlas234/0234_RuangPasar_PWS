// Operasi data tabel analysis_journals.
const { AnalysisJournal } = require('../models');
const { buatKontenRepository } = require('./kontenRepository');

module.exports = buatKontenRepository(AnalysisJournal, 'id_journal');
