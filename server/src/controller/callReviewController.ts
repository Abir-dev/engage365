import { Request, Response } from 'express';
import logger from '../logger/logger';
import prisma from '../config/prisma';
import { CallType, CustomerResponse } from '../../src/generated/prisma';
import { validateCallReviewData, CreateCallReviewRequest, UpdateCallReviewRequest, CallReviewQueryParams } from '../types/callReview';

// Helper function to extract user ID from request (assuming it's in query, headers, or JWT)
const getUserId = (req: Request): string | null => {
  // Check query parameter first
  if (req.query.userId && typeof req.query.userId === 'string') {
    return req.query.userId;
  }
  
  // Check if user ID is in request object (from authentication middleware)
  if (req.user && req.user.id) {
    return req.user.id;
  }
  
  return null;
};

export const callReviewController = {
  // Create a new call review
  async createCallReview(req: Request, res: Response) {
    try {
      const requestData: CreateCallReviewRequest = req.body;

      // Get submitter ID from request
      const submittedById = getUserId(req);
      if (!submittedById) {
        logger.warn('Missing user ID in createCallReview request');
        return res.status(400).json({ message: 'User ID is required' });
      }

      // Validate request data
      const validation = validateCallReviewData(requestData);
      if (!validation.isValid) {
        logger.warn('Validation failed in createCallReview:', validation.errors);
        return res.status(400).json({ 
          message: 'Validation failed',
          errors: validation.errors
        });
      }

      const {
        callDate,
        callDuration,
        callType,
        customerResponse,
        discussionPoints,
        nextAction,
        followDate,
        rating,
        remarks,
        leadId,
        reviewedById
      } = requestData;

      // Validate enums
      if (!Object.values(CallType).includes(callType)) {
        logger.warn(`Invalid callType: ${callType}`);
        return res.status(400).json({ 
          message: `Invalid call type. Must be one of: ${Object.values(CallType).join(', ')}` 
        });
      }

      if (!Object.values(CustomerResponse).includes(customerResponse)) {
        logger.warn(`Invalid customerResponse: ${customerResponse}`);
        return res.status(400).json({ 
          message: `Invalid customer response. Must be one of: ${Object.values(CustomerResponse).join(', ')}` 
        });
      }

      // Validate rating range
      if (rating < 1 || rating > 10) {
        logger.warn(`Invalid rating: ${rating}`);
        return res.status(400).json({ message: 'Rating must be between 1 and 10' });
      }

      // Verify that the lead exists and user has access to it
      const lead = await prisma.leads.findFirst({
        where: {
          id: leadId,
          OR: [
            { createdById: submittedById },
            { accessibleBy: { some: { id: submittedById } } }
          ]
        }
      });

      if (!lead) {
        logger.warn(`Lead not found or user does not have access to leadId: ${leadId}`);
        return res.status(404).json({ message: 'Lead not found or access denied' });
      }

      // Verify reviewer exists if provided
      if (reviewedById) {
        const reviewer = await prisma.user.findUnique({
          where: { id: reviewedById }
        });

        if (!reviewer) {
          logger.warn(`Reviewer not found: ${reviewedById}`);
          return res.status(404).json({ message: 'Reviewer not found' });
        }
      }

      // Get all admin users to add to lead's accessibleBy field
      const adminUsers = await prisma.user.findMany({
        where: {
          role: 'ADMIN'
        },
        select: {
          id: true
        }
      });

      // Create call review (Note: Using sumbittedById from schema - there's a typo in the schema)
      const callReview = await prisma.callReview.create({
        data: {
          callDate: new Date(callDate),
          callDuration,
          callType,
          customerResponse,
          discussionPoints,
          nextAction,
          followDate: new Date(followDate),
          rating,
          remarks,
          leadId,
          sumbittedById: submittedById, // Note: Using the typo from schema
          reviewedById: reviewedById || null
        },
        include: {
          lead: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              company: true
            }
          },
          sumbittedBy: {
            select: {
              id: true,
              username: true,
              email: true
            }
          },
          reviewedBy: reviewedById ? {
            select: {
              id: true,
              username: true,
              email: true
            }
          } : false
        }
      });

      // Update lead to connect with admin users in accessibleBy array
      if (adminUsers.length > 0) {
        await prisma.leads.update({
          where: { id: leadId },
          data: {
            accessibleBy: {
              connect: adminUsers.map(admin => ({ id: admin.id }))
            }
          }
        });
      }

      logger.info(`Call review created successfully: ${callReview.id}`);
      return res.status(201).json({
        message: 'Call review created successfully',
        callReview
      });

    } catch (error) {
      logger.error('Error in createCallReview controller:', error);
      res.status(500).json({ error: 'Failed to create call review' });
    }
  },

  // Get all call reviews for the authenticated user
  async getCallReviews(req: Request, res: Response) {
    try {
      const userId = getUserId(req);
      if (!userId) {
        logger.warn('Missing user ID in getCallReviews request');
        return res.status(400).json({ message: 'User ID is required' });
      }

      const { page = 1, limit = 10, leadId, callType, customerResponse } = req.query;
      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const skip = (pageNum - 1) * limitNum;

      // Build filter conditions
      const where: any = {
        sumbittedById: userId // Filter by user who submitted the review
      };

      if (leadId) {
        where.leadId = leadId as string;
      }

      if (callType && Object.values(CallType).includes(callType as CallType)) {
        where.callType = callType as CallType;
      }

      if (customerResponse && Object.values(CustomerResponse).includes(customerResponse as CustomerResponse)) {
        where.customerResponse = customerResponse as CustomerResponse;
      }

      // Get call reviews with pagination
      const [callReviews, totalCount] = await Promise.all([
        prisma.callReview.findMany({
          where,
          skip,
          take: limitNum,
          orderBy: {
            callDate: 'desc'
          },
          include: {
            lead: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                company: true,
                status: true
              }
            },
            sumbittedBy: {
              select: {
                id: true,
                username: true,
                email: true
              }
            },
            reviewedBy: {
              select: {
                id: true,
                username: true,
                email: true
              }
            }
          }
        }),
        prisma.callReview.count({ where })
      ]);

      logger.info(`Retrieved ${callReviews.length} call reviews for user: ${userId}`);
      return res.status(200).json({
        callReviews,
        pagination: {
          current: pageNum,
          pages: Math.ceil(totalCount / limitNum),
          total: totalCount,
          limit: limitNum
        }
      });

    } catch (error) {
      logger.error('Error in getCallReviews controller:', error);
      res.status(500).json({ error: 'Failed to get call reviews' });
    }
  },

  // Get a specific call review by ID
  async getCallReviewById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const userId = getUserId(req);

      if (!userId) {
        logger.warn('Missing user ID in getCallReviewById request');
        return res.status(400).json({ message: 'User ID is required' });
      }

      if (!id) {
        logger.warn('Missing call review ID in getCallReviewById request');
        return res.status(400).json({ message: 'Call review ID is required' });
      }

      const callReview = await prisma.callReview.findFirst({
        where: {
          id,
          sumbittedById: userId // Ensure user can only access their own reviews
        },
        include: {
          lead: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              company: true,
              status: true,
              phone: true,
              source: true
            }
          },
          sumbittedBy: {
            select: {
              id: true,
              username: true,
              email: true
            }
          },
          reviewedBy: {
            select: {
              id: true,
              username: true,
              email: true
            }
          }
        }
      });

      if (!callReview) {
        logger.warn(`Call review not found or access denied: ${id}`);
        return res.status(404).json({ message: 'Call review not found or access denied' });
      }

      logger.info(`Call review retrieved: ${id}`);
      return res.status(200).json({ callReview });

    } catch (error) {
      logger.error('Error in getCallReviewById controller:', error);
      res.status(500).json({ error: 'Failed to get call review' });
    }
  },

  // Update a call review
  async updateCallReview(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const userId = getUserId(req);
      const {
        callDate,
        callDuration,
        callType,
        customerResponse,
        discussionPoints,
        nextAction,
        followDate,
        rating,
        remarks,
        reviewedById
      } = req.body;

      if (!userId) {
        logger.warn('Missing user ID in updateCallReview request');
        return res.status(400).json({ message: 'User ID is required' });
      }

      if (!id) {
        logger.warn('Missing call review ID in updateCallReview request');
        return res.status(400).json({ message: 'Call review ID is required' });
      }

      // Verify the call review exists and belongs to the user
      const existingCallReview = await prisma.callReview.findFirst({
        where: {
          id,
          sumbittedById: userId
        }
      });

      if (!existingCallReview) {
        logger.warn(`Call review not found or access denied for update: ${id}`);
        return res.status(404).json({ message: 'Call review not found or access denied' });
      }

      // Build update data object
      const updateData: any = {};

      if (callDate !== undefined) {
        updateData.callDate = new Date(callDate);
      }

      if (callDuration !== undefined) {
        updateData.callDuration = callDuration;
      }

      if (callType !== undefined) {
        if (!Object.values(CallType).includes(callType)) {
          logger.warn(`Invalid callType in update: ${callType}`);
          return res.status(400).json({ 
            message: `Invalid call type. Must be one of: ${Object.values(CallType).join(', ')}` 
          });
        }
        updateData.callType = callType;
      }

      if (customerResponse !== undefined) {
        if (!Object.values(CustomerResponse).includes(customerResponse)) {
          logger.warn(`Invalid customerResponse in update: ${customerResponse}`);
          return res.status(400).json({ 
            message: `Invalid customer response. Must be one of: ${Object.values(CustomerResponse).join(', ')}` 
          });
        }
        updateData.customerResponse = customerResponse;
      }

      if (discussionPoints !== undefined) {
        updateData.discussionPoints = discussionPoints;
      }

      if (nextAction !== undefined) {
        updateData.nextAction = nextAction;
      }

      if (followDate !== undefined) {
        updateData.followDate = new Date(followDate);
      }

      if (rating !== undefined) {
        if (rating < 1 || rating > 10) {
          logger.warn(`Invalid rating in update: ${rating}`);
          return res.status(400).json({ message: 'Rating must be between 1 and 10' });
        }
        updateData.rating = rating;
      }

      if (remarks !== undefined) {
        updateData.remarks = remarks;
      }

      if (reviewedById !== undefined) {
        if (reviewedById) {
          const reviewer = await prisma.user.findUnique({
            where: { id: reviewedById }
          });

          if (!reviewer) {
            logger.warn(`Reviewer not found in update: ${reviewedById}`);
            return res.status(404).json({ message: 'Reviewer not found' });
          }
        }
        updateData.reviewedById = reviewedById || null;
      }

      // Update the call review
      const updatedCallReview = await prisma.callReview.update({
        where: { id },
        data: updateData,
        include: {
          lead: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              company: true
            }
          },
          sumbittedBy: {
            select: {
              id: true,
              username: true,
              email: true
            }
          },
          reviewedBy: {
            select: {
              id: true,
              username: true,
              email: true
            }
          }
        }
      });

      logger.info(`Call review updated successfully: ${id}`);
      return res.status(200).json({
        message: 'Call review updated successfully',
        callReview: updatedCallReview
      });

    } catch (error) {
      logger.error('Error in updateCallReview controller:', error);
      res.status(500).json({ error: 'Failed to update call review' });
    }
  },

  // Delete a call review
  async deleteCallReview(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const userId = getUserId(req);

      if (!userId) {
        logger.warn('Missing user ID in deleteCallReview request');
        return res.status(400).json({ message: 'User ID is required' });
      }

      if (!id) {
        logger.warn('Missing call review ID in deleteCallReview request');
        return res.status(400).json({ message: 'Call review ID is required' });
      }

      // Verify the call review exists and belongs to the user
      const existingCallReview = await prisma.callReview.findFirst({
        where: {
          id,
          sumbittedById: userId
        }
      });

      if (!existingCallReview) {
        logger.warn(`Call review not found or access denied for deletion: ${id}`);
        return res.status(404).json({ message: 'Call review not found or access denied' });
      }

      // Delete the call review
      await prisma.callReview.delete({
        where: { id }
      });

      logger.info(`Call review deleted successfully: ${id}`);
      return res.status(200).json({ message: 'Call review deleted successfully' });

    } catch (error) {
      logger.error('Error in deleteCallReview controller:', error);
      res.status(500).json({ error: 'Failed to delete call review' });
    }
  },

  // Get call reviews for a specific lead
  async getCallReviewsByLeadId(req: Request, res: Response) {
    try {
      const { leadId } = req.params;
      const userId = getUserId(req);

      if (!userId) {
        logger.warn('Missing user ID in getCallReviewsByLeadId request');
        return res.status(400).json({ message: 'User ID is required' });
      }

      if (!leadId) {
        logger.warn('Missing lead ID in getCallReviewsByLeadId request');
        return res.status(400).json({ message: 'Lead ID is required' });
      }

      // Verify user has access to the lead
      const lead = await prisma.leads.findFirst({
        where: {
          id: leadId,
          OR: [
            { createdById: userId },
            { accessibleBy: { some: { id: userId } } }
          ]
        }
      });

      if (!lead) {
        logger.warn(`Lead not found or user does not have access to leadId: ${leadId}`);
        return res.status(404).json({ message: 'Lead not found or access denied' });
      }

      // Get call reviews for the lead
      const callReviews = await prisma.callReview.findMany({
        where: { leadId },
        orderBy: {
          callDate: 'desc'
        },
        include: {
          sumbittedBy: {
            select: {
              id: true,
              username: true,
              email: true
            }
          },
          reviewedBy: {
            select: {
              id: true,
              username: true,
              email: true
            }
          }
        }
      });

      logger.info(`Retrieved ${callReviews.length} call reviews for lead: ${leadId}`);
      return res.status(200).json({ 
        callReviews,
        lead: {
          id: lead.id,
          firstName: lead.firstName,
          lastName: lead.lastName,
          email: lead.email,
          company: lead.company
        }
      });

    } catch (error) {
      logger.error('Error in getCallReviewsByLeadId controller:', error);
      res.status(500).json({ error: 'Failed to get call reviews for lead' });
    }
  }
};

// Type extension for Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        username: string;
        email: string;
        role: string;
      };
    }
  }
}
