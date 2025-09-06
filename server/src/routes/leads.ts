import express from 'express';
import { PrismaClient } from '../generated/prisma';
import logger from '../logger/logger';

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/leads - Get all leads (filtered by user)
router.get('/', async (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'UserId is required' });
    }

    const leads = await prisma.leads.findMany({
      where: {
        accessibleBy: {
          some: {
            id: userId
          }
        }
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true
          }
        },
        Notes: {
          include: {
            createdBy: {
              select: {
                id: true,
                username: true
              }
            }
          }
        },
        CallReview: {
          include: {
            sumbittedBy: {
              select: {
                id: true,
                username: true
              }
            },
            reviewedBy: {
              select: {
                id: true,
                username: true
              }
            }
          }
        }
      },
      orderBy: {
        id: 'desc'
      }
    });

    res.json(leads);
  } catch (error) {
    logger.error("Error in getLeads controller:", error);
    res.status(500).json({ error: "Failed to get leads" });
  }
});
//GET /api/leads/all - Get all leads (admin only)
router.get('/all', async (req, res) => {
  try {
    // const { userId } = req.query;
    
    // if (!userId || typeof userId !== 'string') {
    //   return res.status(400).json({ error: 'UserId is required' });
    // }

    const leads = await prisma.leads.findMany({
      // where: {
      //   //  createdById: userId
      // },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true
          }
        },
        owner: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true
          }
        },
        // Notes: {
        //   // include: {
        //   //   createdBy: {
        //   //     select: {
        //   //       id: true,
        //   //       username: true
        //   //     }
        //   //   }
        //   // }
        // },
        // CallReview: {
        //   // include: {
        //   //   sumbittedBy: {
        //   //     select: {
        //   //       id: true,
        //   //       username: true
        //   //     }
        //   //   },
        //   //   reviewedBy: {
        //   //     select: {
        //   //       id: true,
        //   //       username: true
        //   //     }
        //   //   }
        //   // }
        // }
      },
      orderBy: {
        id: 'desc'
      }
    });

    res.json(leads);
  } catch (error) {
    logger.error("Error in getLeads controller:", error);
    res.status(500).json({ error: "Failed to get leads" });
  }
});

// GET /api/leads/analytics - Get analytics data
router.get('/analytics', async (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'UserId is required' });
    }

    // Get all leads accessible by the user
    const leads = await prisma.leads.findMany({
      where: {
        accessibleBy: {
          some: {
            id: userId
          }
        }
      }
    });

    // Calculate analytics
    const totalLeads = leads.length;
    const newLeads = leads.filter(lead => lead.status === 'NEW').length;
    const qualifiedLeads = leads.filter(lead => lead.status === 'IN_PIPELINE').length;
    const contactedLeads = leads.filter(lead => lead.status === 'ATTENDED').length;
    const lostLeads = leads.filter(lead => lead.status === 'NOT_ATTENDED').length;
    const pendingLeads = leads.filter(lead => lead.status === 'CALL_AGAIN').length;
    
    // Calculate total value (no value field in schema, so set to 0)
    const totalValue = 0;
    
    // Calculate conversion rate (qualified + contacted / total)
    const conversionRate = totalLeads > 0 ? ((qualifiedLeads + contactedLeads) / totalLeads) * 100 : 0;

    const analytics = {
      totalLeads,
      newLeads,
      qualifiedLeads,
      contactedLeads,
      lostLeads,
      pendingLeads,
      totalValue,
      conversionRate: Math.round(conversionRate * 100) / 100 // Round to 2 decimal places
    };

    res.json({ analytics });
  } catch (error) {
    logger.error("Error in getAnalytics controller:", error);
    res.status(500).json({ error: "Failed to get analytics" });
  }
});

// GET /api/leads/:id - Get single lead
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.query;

    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'UserId is required' });
    }

    const lead = await prisma.leads.findFirst({
      where: {
        id,
        accessibleBy: {
          some: {
            id: userId
          }
        }
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true
          }
        },
        Notes: {
          include: {
            createdBy: {
              select: {
                id: true,
                username: true
              }
            }
          },
          orderBy: {
            id: 'desc'
          }
        },
        CallReview: {
          include: {
            sumbittedBy: {
              select: {
                id: true,
                username: true
              }
            },
            reviewedBy: {
              select: {
                id: true,
                username: true
              }
            }
          },
          orderBy: {
            callDate: 'desc'
          }
        }
      }
    });

    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    res.json(lead);
  } catch (error) {
    logger.error("Error in getLead controller:", error);
    res.status(500).json({ error: "Failed to get lead" });
  }
});

// POST /api/leads - Create new lead
router.post('/', async (req, res) => {
  try {
    const { firstName, lastName, email, phone, company, source, status, createdById } = req.body;

    if (!firstName || !lastName || !email || !phone || !company || !source || !status || !createdById) {
      return res.status(400).json({ error: 'All required fields must be provided' });
    }

    // Get the creator's role
    const creator = await prisma.user.findUnique({
      where: { id: createdById },
      select: { role: true }
    });

    if (!creator) {
      return res.status(404).json({ error: 'Creator user not found' });
    }

    // Prepare accessibleBy array - always include the creator
    const accessibleByUserIds = [createdById];

    // If creator is not admin, add all admin users to accessibleBy
    if (creator.role !== 'ADMIN') {
      const adminUsers = await prisma.user.findMany({
        where: { role: 'ADMIN' },
        select: { id: true }
      });
      
      const adminUserIds = adminUsers.map(admin => admin.id);
      accessibleByUserIds.push(...adminUserIds);
    }

    const lead = await prisma.leads.create({
      data: {
        firstName,
        lastName,
        email,
        phone,
        company,
        source,
        status,
        createdById,
        isApproved: creator.role === 'ADMIN',
        accessibleBy: {
          connect: accessibleByUserIds.map(id => ({ id }))
        }
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true
          }
        },
        accessibleBy: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true
          }
        }
      }
    });

    res.status(201).json(lead);
  } catch (error) {
    logger.error("Error in createLead controller:", error);
    res.status(500).json({ error: "Failed to create lead" });
  }
});

// PUT /api/leads/:id - Update lead
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.query;
    const { firstName, lastName, email, phone, company, source, status, isApproved, notes } = req.body;

    logger.info(`Updating lead ${id} with data:`, { firstName, lastName, email, phone, company, source, status, isApproved, notes });
    logger.info(`Request params:`, { id, userId, query: req.query, body: req.body });

    if (!userId || typeof userId !== 'string') {
      logger.error(`Invalid userId: ${userId} (type: ${typeof userId})`);
      return res.status(400).json({ error: 'UserId is required' });
    }

    // First, check if the lead exists at all
    const leadExists = await prisma.leads.findUnique({
      where: { id },
      include: {
        accessibleBy: {
          select: { id: true, username: true }
        },
        createdBy: {
          select: { id: true, username: true }
        },
        owner: {
          select: { id: true, username: true }
        }
      }
    });

    logger.info(`Lead ${id} exists:`, leadExists ? 'Yes' : 'No');
    if (leadExists) {
      logger.info(`Lead ${id} accessibleBy users:`, leadExists.accessibleBy.map(u => u.username));
      logger.info(`Lead ${id} createdBy:`, leadExists.createdBy.username);
      logger.info(`Lead ${id} owner:`, leadExists.owner?.username || 'None');
      logger.info(`Requesting user ID: ${userId}`);
    }

    if (!leadExists) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    // Check if user has access to this lead
    const hasAccess = leadExists.accessibleBy.some(user => user.id === userId) ||
                     leadExists.createdById === userId ||
                     leadExists.ownerId === userId;

    logger.info(`User ${userId} has access to lead ${id}:`, hasAccess);
    logger.info(`Access check details:`, {
      accessibleByUsers: leadExists.accessibleBy.map(u => u.id),
      createdById: leadExists.createdById,
      ownerId: leadExists.ownerId,
      requestingUserId: userId
    });

    if (!hasAccess) {
      logger.error(`Access denied for user ${userId} to lead ${id}`);
      return res.status(403).json({ error: 'Access denied to this lead' });
    }

    // Prepare update data - only include fields that are provided and not undefined
    const updateData: any = {};
    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (email !== undefined) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (company !== undefined) updateData.company = company;
    if (source !== undefined) updateData.source = source;
    if (status !== undefined) updateData.status = status;
    if (typeof isApproved === 'boolean') updateData.isApproved = isApproved;

    logger.info(`Update data for lead ${id}:`, updateData);

    const updatedLead = await prisma.leads.update({
      where: { id },
      data: updateData,
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true
          }
        },
        owner: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true
          }
        }
      }
    });

    // If notes are provided, create a new note entry
    if (notes !== undefined && notes.trim()) {
      await prisma.notes.create({
        data: {
          content: notes,
          leadId: id,
          createdById: userId
        }
      });
      logger.info(`Created note for lead ${id}:`, notes);
    }

    logger.info(`Successfully updated lead ${id}`);
    res.json({ lead: updatedLead });
  } catch (error) {
    logger.error("Error in updateLead controller:", error);
    res.status(500).json({ error: "Failed to update lead" });
  }
});

// DELETE /api/leads/:id - Delete lead
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.query;

    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'UserId is required' });
    }

    // Check if lead exists and is accessible by user
    const existingLead = await prisma.leads.findFirst({
      where: {
        id,
        accessibleBy: {
          some: {
            id: userId
          }
        }
      }
    });

    if (!existingLead) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    await prisma.leads.delete({
      where: { id }
    });

    res.status(204).send();
  } catch (error) {
    logger.error("Error in deleteLead controller:", error);
    res.status(500).json({ error: "Failed to delete lead" });
  }
});

// PATCH /api/leads/:id/approve - Approve lead (admin only)
router.patch('/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;

    const updatedLead = await prisma.leads.update({
      where: { id },
      data: { isApproved: true },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true
          }
        }
      }
    });

    res.json(updatedLead);
  } catch (error) {
    logger.error("Error in approveLead controller:", error);
    res.status(500).json({ error: "Failed to approve lead" });
  }
});

// PATCH /api/leads/:id/reject - Reject lead (admin only)
router.patch('/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.leads.delete({
      where: { id }
    });

    res.status(204).send();
  } catch (error) {
    logger.error("Error in rejectLead controller:", error);
    res.status(500).json({ error: "Failed to reject lead" });
  }
});


// POST /api/leads/assign - Assign leads to a user
router.post('/assign', async (req, res) => {
  try {
    const { leadIds, assigneeId, notes } = req.body;

    if (!leadIds || !Array.isArray(leadIds) || leadIds.length === 0) {
      return res.status(400).json({ error: 'leadIds array is required and must not be empty' });
    }

    if (!assigneeId || typeof assigneeId !== 'string') {
      return res.status(400).json({ error: 'assigneeId is required' });
    }

    // Verify the assignee exists
    const assignee = await prisma.user.findUnique({
      where: { id: assigneeId },
      select: { id: true, username: true, role: true }
    });

    if (!assignee) {
      return res.status(404).json({ error: 'Assignee not found' });
    }

    // Verify all leads exist
    const existingLeads = await prisma.leads.findMany({
      where: {
        id: { in: leadIds }
      },
      select: { id: true }
    });

    logger.info(`Found ${existingLeads.length} leads out of ${leadIds.length} requested`);

    if (existingLeads.length !== leadIds.length) {
      const foundIds = existingLeads.map(lead => lead.id);
      const missingIds = leadIds.filter(id => !foundIds.includes(id));
      logger.error(`Missing leads: ${missingIds.join(', ')}`);
      return res.status(404).json({ 
        error: 'One or more leads not found',
        missingLeads: missingIds
      });
    }

    // Update each lead to include the assignee in accessibleBy and set as owner
    // Use a transaction to ensure all updates succeed or fail together
    const assignmentResults: Array<{
      leadId: string;
      success: boolean;
      message?: string;
      error?: string;
    }> = [];
    
    await prisma.$transaction(async (tx) => {
      for (const leadId of leadIds) {
        try {
          logger.info(`Assigning lead ${leadId} to user ${assigneeId}`);
          
          // First, check if the user is already in the accessibleBy relationship
          const existingLead = await tx.leads.findUnique({
            where: { id: leadId },
            include: {
              accessibleBy: {
                select: { id: true, username: true }
              }
            }
          });

          if (!existingLead) {
            throw new Error(`Lead ${leadId} not found during assignment`);
          }

          const isAlreadyAccessible = existingLead.accessibleBy.some(user => user.id === assigneeId);
          
          if (isAlreadyAccessible) {
            logger.info(`User ${assigneeId} already has access to lead ${leadId}, updating owner only`);
            await tx.leads.update({
              where: { id: leadId },
              data: {
                ownerId: assigneeId
              }
            });
          } else {
            logger.info(`Adding user ${assigneeId} to accessibleBy for lead ${leadId}`);
            await tx.leads.update({
              where: { id: leadId },
              data: {
                accessibleBy: {
                  connect: { id: assigneeId }
                },
                ownerId: assigneeId
              }
            });
          }
          
          assignmentResults.push({
            leadId,
            success: true,
            message: `Successfully assigned lead ${leadId} to user ${assigneeId}`
          });
          
          logger.info(`Successfully assigned lead ${leadId} to user ${assigneeId}`);
          
        } catch (error: any) {
          logger.error(`Failed to assign lead ${leadId} to user ${assigneeId}:`, error);
          assignmentResults.push({
            leadId,
            success: false,
            error: error.message || 'Unknown error occurred'
          });
          throw error; // Re-throw to rollback transaction
        }
      }
    });

    // Create assignment notes if provided
    if (notes && notes.trim()) {
      const notePromises = leadIds.map(leadId =>
        prisma.notes.create({
          data: {
            content: `Lead assigned to ${assignee.username}. ${notes}`,
            leadId: leadId,
            createdById: assigneeId
          }
        })
      );

      await Promise.all(notePromises);
    }

    // Verify the assignment was successful
    const updatedLeads = await prisma.leads.findMany({
      where: {
        id: { in: leadIds }
      },
      select: {
        id: true,
        ownerId: true,
        accessibleBy: {
          select: { id: true, username: true }
        }
      }
    });

    logger.info(`Assignment verification: ${updatedLeads.length} leads updated`);
    updatedLeads.forEach(lead => {
      logger.info(`Lead ${lead.id}: owner=${lead.ownerId}, accessibleBy=${lead.accessibleBy.map(u => u.username).join(', ')}`);
    });

    // Count successful assignments
    const successfulAssignments = assignmentResults.filter(result => result.success).length;
    const failedAssignments = assignmentResults.filter(result => !result.success);

    res.json({ 
      message: `Successfully assigned ${successfulAssignments} out of ${leadIds.length} lead(s) to ${assignee.username}`,
      assignedLeads: leadIds,
      assignee: {
        id: assignee.id,
        username: assignee.username
      },
      owner: {
        id: assignee.id,
        username: assignee.username
      },
      assignmentResults: assignmentResults,
      summary: {
        total: leadIds.length,
        successful: successfulAssignments,
        failed: failedAssignments.length,
        failures: failedAssignments
      },
      verification: {
        totalUpdated: updatedLeads.length,
        leads: updatedLeads.map(lead => ({
          id: lead.id,
          ownerId: lead.ownerId,
          accessibleBy: lead.accessibleBy.map(u => u.username)
        }))
      }
    });

  } catch (error: any) {
    logger.error("Error in assignLeads controller:", error);
    
    // Provide more detailed error information
    let errorMessage = "Failed to assign leads";
    let statusCode = 500;
    
    if (error?.message) {
      errorMessage = error.message;
    }
    
    // Check for specific Prisma errors
    if (error?.code) {
      switch (error.code) {
        case 'P2002':
          errorMessage = "Database constraint violation - user may already be assigned to some leads";
          statusCode = 409;
          break;
        case 'P2025':
          errorMessage = "One or more leads not found";
          statusCode = 404;
          break;
        case 'P2003':
          errorMessage = "Invalid user ID provided";
          statusCode = 400;
          break;
        default:
          errorMessage = `Database error: ${error.code}`;
      }
    }
    
    res.status(statusCode).json({ 
      error: errorMessage,
      details: error?.message,
      code: error?.code,
      leadIds: req.body?.leadIds || [],
      assigneeId: req.body?.assigneeId || null
    });
  }
});

export default router;
