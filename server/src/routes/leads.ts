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
    const { firstName, lastName, email, phone, company, source, status, isApproved } = req.body;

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

    const updatedLead = await prisma.leads.update({
      where: { id },
      data: {
        ...(firstName && { firstName }),
        ...(lastName && { lastName }),
        ...(email && { email }),
        ...(phone && { phone }),
        ...(company && { company }),
        ...(source && { source }),
        ...(status && { status }),
        ...(typeof isApproved === 'boolean' && { isApproved })
      },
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
    const qualifiedLeads = leads.filter(lead => lead.status === 'QUALIFIED').length;
    const contactedLeads = leads.filter(lead => lead.status === 'CONTACTED').length;
    const lostLeads = leads.filter(lead => lead.status === 'LOST').length;
    const pendingLeads = leads.filter(lead => lead.status === 'PENDING').length;
    
    // Calculate total value (assuming each lead has a value field, defaulting to 0)
    const totalValue = leads.reduce((sum, lead) => sum + (lead.value || 0), 0);
    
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

    if (existingLeads.length !== leadIds.length) {
      return res.status(404).json({ error: 'One or more leads not found' });
    }

    // Update each lead to include the assignee in accessibleBy and set as owner
    const updatePromises = leadIds.map(leadId => 
      prisma.leads.update({
        where: { id: leadId },
        data: {
          accessibleBy: {
            connect: { id: assigneeId }
          },
          ownerId: assigneeId
        }
      })
    );

    await Promise.all(updatePromises);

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

    res.json({ 
      message: `Successfully assigned ${leadIds.length} lead(s) to ${assignee.username}`,
      assignedLeads: leadIds,
      assignee: {
        id: assignee.id,
        username: assignee.username
      },
      owner: {
        id: assignee.id,
        username: assignee.username
      }
    });

  } catch (error) {
    logger.error("Error in assignLeads controller:", error);
    res.status(500).json({ error: "Failed to assign leads" });
  }
});

export default router;
