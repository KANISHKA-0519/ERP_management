const express = require('express');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const upload = require('../middleware/upload');
const g = require('../controllers/groupController');

const router = express.Router();

router.use(auth);

// Group management (staff/admin)
router.post('/', requireRole('staff', 'admin'), g.createGroup);
router.get('/', g.listGroups);
router.get('/students', requireRole('staff', 'admin'), g.getStudentsForGroup);
router.get('/:id', g.getGroup);
router.post('/:id/members', requireRole('staff', 'admin'), g.addMembers);
router.delete('/:id/members/:userId', requireRole('staff', 'admin'), g.removeMember);
router.delete('/:id', requireRole('staff', 'admin'), g.deleteGroup);

// Messages
router.get('/:id/messages', g.getMessages);
router.post('/:id/messages', upload.single('file'), g.sendMessage);
router.delete('/:id/messages/:msgId', g.deleteMessage);

module.exports = router;
