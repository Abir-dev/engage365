import { Router } from 'express';
import { callReviewController } from '../controller/callReviewController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);

/**
 * @route   POST /api/call-reviews
 * @desc    Create a new call review
 * @access  Private (requires userId in query or authentication)
 * @body    {
 *            callDate: string (ISO date),
 *            callDuration: number (in minutes),
 *            callType: 'INCOMING' | 'OUTGOING' | 'MISSED',
 *            customerResponse: 'INTERESTED' | 'NOT_INTERESTED' | 'CALLBACK_REQUESTED' | 'NO_ANSWER',
 *            discussionPoints: string,
 *            nextAction: string,
 *            followDate: string (ISO date),
 *            rating: number (1-10),
 *            remarks: string,
 *            leadId: string (UUID),
 *            reviewedById?: string (UUID, optional)
 *          }
 */
router.post('/', callReviewController.createCallReview);

/**
 * @route   GET /api/call-reviews
 * @desc    Get all call reviews for the authenticated user
 * @access  Private (requires userId in query or authentication)
 * @query   {
 *            page?: number (default: 1),
 *            limit?: number (default: 10),
 *            leadId?: string (filter by lead),
 *            callType?: 'INCOMING' | 'OUTGOING' | 'MISSED',
 *            customerResponse?: 'INTERESTED' | 'NOT_INTERESTED' | 'CALLBACK_REQUESTED' | 'NO_ANSWER'
 *          }
 */
router.get('/', callReviewController.getCallReviews);

/**
 * @route   GET /api/call-reviews/:id
 * @desc    Get a specific call review by ID
 * @access  Private (requires userId in query or authentication)
 * @params  id - Call review UUID
 */
router.get('/:id', callReviewController.getCallReviewById);

/**
 * @route   PUT /api/call-reviews/:id
 * @desc    Update a call review
 * @access  Private (requires userId in query or authentication)
 * @params  id - Call review UUID
 * @body    {
 *            callDate?: string (ISO date),
 *            callDuration?: number (in minutes),
 *            callType?: 'INCOMING' | 'OUTGOING' | 'MISSED',
 *            customerResponse?: 'INTERESTED' | 'NOT_INTERESTED' | 'CALLBACK_REQUESTED' | 'NO_ANSWER',
 *            discussionPoints?: string,
 *            nextAction?: string,
 *            followDate?: string (ISO date),
 *            rating?: number (1-10),
 *            remarks?: string,
 *            reviewedById?: string (UUID, optional)
 *          }
 */
router.put('/:id', callReviewController.updateCallReview);

/**
 * @route   DELETE /api/call-reviews/:id
 * @desc    Delete a call review
 * @access  Private (requires userId in query or authentication)
 * @params  id - Call review UUID
 */
router.delete('/:id', callReviewController.deleteCallReview);

/**
 * @route   GET /api/call-reviews/lead/:leadId
 * @desc    Get all call reviews for a specific lead
 * @access  Private (requires userId in query or authentication)
 * @params  leadId - Lead UUID
 */
router.get('/lead/:leadId', callReviewController.getCallReviewsByLeadId);

export default router;
