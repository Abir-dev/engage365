import { Router } from 'express';
import { authController } from '../controller/authController';

const router = Router();

// Authentication routes
router.post('/register', authController.register);
router.post('/login', authController.login);

// User invitation routes
router.post('/invite', authController.createUserInvitation);
router.get('/invite/validate/:token', authController.validateInvitationToken);
router.post('/invite/use', authController.useInvitation);
router.delete('/invite/:token', authController.deleteInvitation);

// User management routes
router.get('/users', authController.getAllUsers);
router.get('/users/:id', authController.getUserById);
router.put('/users/:id', authController.updateUser);
router.delete('/users/:id', authController.deleteUser);

export default router;