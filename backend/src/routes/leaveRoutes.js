import express from 'express';
import { listLeaves, getMyLeaves, applyLeave, getLeave, updateLeave, updateLeaveStatus, cancelLeave, deleteLeave } from '../controllers/leaveController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validation.js';

const router = express.Router();
router.use(authenticate);

router.get('/leaves', requireRole('HR', 'ADMIN', 'SUPER_ADMIN', 'RECEPTION'), listLeaves);
router.get('/leaves/my', requireRole('HR', 'ADMIN', 'SUPER_ADMIN', 'RECEPTION', 'PROJECT_MANAGER', 'EMPLOYEE', 'INTERN'), getMyLeaves);
router.post('/leaves', requireRole('SUPER_ADMIN', 'ADMIN', 'HR', 'RECEPTION', 'PROJECT_MANAGER', 'EMPLOYEE', 'INTERN'), validateBody('createLeave'), applyLeave);
router.get('/leaves/:id', requireRole('HR', 'ADMIN', 'SUPER_ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE', 'INTERN'), getLeave);
router.put('/leaves/:id', requireRole('HR', 'ADMIN', 'SUPER_ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE', 'INTERN'), validateBody('updateLeave'), updateLeave);
router.patch('/leaves/:id', requireRole('HR', 'ADMIN', 'SUPER_ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE', 'INTERN'), validateBody('updateLeave'), updateLeave);
router.patch('/leaves/:id/status', requireRole('HR', 'ADMIN', 'SUPER_ADMIN'), validateBody('updateLeaveStatus'), updateLeaveStatus);
router.patch('/leaves/:id/cancel', requireRole('HR', 'ADMIN', 'SUPER_ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE', 'INTERN'), validateBody('cancelLeave'), cancelLeave);
router.delete('/leaves/:id', requireRole('HR', 'ADMIN', 'SUPER_ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE', 'INTERN'), deleteLeave);

export default router;

