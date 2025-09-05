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

export default router;
