import { Router } from 'express';
import { authController } from '../controller/authController';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// Public routes (no authentication required)
router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/invite/validate/:token', authController.validateInvitationToken);
router.post('/invite/use', authController.useInvitation);

// Protected routes (require authentication)
router.use(authenticateUser); // Apply middleware to all routes below this line

// User invitation management (admin only)
router.post('/invite', authController.createUserInvitation);
router.delete('/invite/:token', authController.deleteInvitation);

router.get('/profile', authController.getProfile);
// User management
router.get('/users', authController.getAllUsers);
router.get('/users/:id', authController.getUserById);
router.put('/users/:id', authController.updateUser);
router.delete('/users/:id', authController.deleteUser);

export default router;