const express = require('express');
const controller = require('../controllers/applicationsController');
const validateId = require('../middleware/validateId');
const validateBody = require('../middleware/validateBody');

// A Router is a mini-app holding a group of related routes. It is mounted at
// /api/applications in app.js, so '/' here means '/api/applications'.
const router = express.Router();

router.get('/', controller.list);

// IMPORTANT: '/export' must be declared BEFORE '/:id'. Express checks routes
// in order, and '/:id' would otherwise match "export" as if it were an id.
router.get('/export', controller.exportCsv);

// Middleware run left to right: validate the id, then the body, then the controller.
router.get('/:id', validateId, controller.getOne);
router.post('/', validateBody(), controller.create);
router.put('/:id', validateId, validateBody(), controller.update);
router.patch('/:id', validateId, validateBody({ partial: true }), controller.update);
router.delete('/:id', validateId, controller.remove);

module.exports = router;
