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
    const leads = await prisma.leads.findMany({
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

    const leads = await prisma.leads.findMany({
      where: {
        accessibleBy: {
          some: {
            id: userId
          }
        }
      }
    });

    const totalLeads = leads.length;
    const newLeads = leads.filter(lead => lead.status === 'NEW').length;
    const qualifiedLeads = leads.filter(lead => lead.status === 'IN_PIPELINE').length;
    const contactedLeads = leads.filter(lead => lead.status === 'ATTENDED').length;
    const lostLeads = leads.filter(lead => lead.status === 'NOT_ATTENDED').length;
    const pendingLeads = leads.filter(lead => lead.status === 'CALL_AGAIN').length;
    
    const totalValue = 0;
    
    const conversionRate = totalLeads > 0 ? ((qualifiedLeads + contactedLeads) / totalLeads) * 100 : 0;

    const analytics = {
      totalLeads,
      newLeads,
      qualifiedLeads,
      contactedLeads,
      lostLeads,
      pendingLeads,
      totalValue,
      conversionRate: Math.round(conversionRate * 100) / 100
    };

    res.json({ analytics });
  } catch (error) {
    logger.error("Error in getAnalytics controller:", error);
    res.status(500).json({ error: "Failed to get analytics" });
  }
});

// POST /api/leads - Create a new lead
router.post('/', async (req, res) => {
  try {
    const {
      // New schema fields
      leadId,
      date,
      leadType,
      customerName,
      contactNumber,
      alternativeNo,
      emailId,
      education,
      passOutYear,
      productOfInterest,
      followUpDate,
      currentStatus,
      remarks,
      leadModifiedBy,
      
      // Legacy fields for backward compatibility
      firstName,
      lastName,
      email,
      phone,
      company,
      source,
      status,
      
      // Admin-specific fields
      accessibleByIds,
      
      // Required fields
      createdById
    } = req.body;

    // Validate required fields
    if (!createdById) {
      return res.status(400).json({ error: 'createdById is required' });
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: createdById }
    });

    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    // Create the lead with new schema fields
    const lead = await prisma.leads.create({
      data: {
        // New schema fields
        leadId: leadId || null,
        date: date ? new Date(date) : null,
        leadType: leadType || null,
        customerName: customerName || null,
        contactNumber: contactNumber || null,
        alternativeNo: alternativeNo || null,
        emailId: emailId || null,
        education: education || null,
        passOutYear: passOutYear || null,
        productOfInterest: productOfInterest || null,
        followUpDate: followUpDate ? new Date(followUpDate) : null,
        currentStatus: currentStatus || 'FRESH_LEAD',
        remarks: remarks || null,
        leadModifiedBy: leadModifiedBy || null,
        
        // Legacy fields for backward compatibility
        firstName: firstName || customerName?.split(' ')[0] || null,
        lastName: lastName || customerName?.split(' ').slice(1).join(' ') || null,
        email: email || emailId || null,
        phone: phone || contactNumber || null,
        company: company || null,
        source: source || leadType || null,
        status: status || currentStatus || 'FRESH_LEAD',
        
        // Required relationships
        createdById,
        ownerId: createdById, // Set owner to creator initially
        isApproved: user.role === 'ADMIN' || user.role === 'TEAM_LEAD', // Auto-approve for admin/team_lead
        
        // Set up access permissions
        accessibleBy: {
          connect: [
            { id: createdById }, // Creator always has access
            ...(accessibleByIds && Array.isArray(accessibleByIds) 
              ? accessibleByIds.map((id: string) => ({ id }))
              : [])
          ]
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
        owner: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true
          }
        },
        modifiedUser: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true
          }
        }
      }
    });

    logger.info(`Lead created successfully: ${lead.id} by user: ${createdById}`);
    res.status(201).json({ lead });
  } catch (error) {
    logger.error("Error in createLead controller:", error);
    res.status(500).json({ error: "Failed to create lead" });
  }
});

// New route for lead creation timeline
router.get('/creation-timeline', async (req, res) => {
  try {
    const today = new Date();
    const pastDate = new Date();
    pastDate.setDate(today.getDate() - 9);

    const leadCounts = await prisma.leads.groupBy({
      by: ['createdAt'],
      _count: {
        id: true,
      },
      where: {
        createdAt: {
          gte: pastDate,
          lte: today,
        },
      },
    });

    const timelineData = leadCounts
      .filter(item => item.createdAt !== null)
      .map(item => ({
        date: item.createdAt!.toISOString().slice(0, 10),
        leads: item._count.id,
      }));

    const result = [];
    for (let i = 0; i < 10; i++) {
      const date = new Date(pastDate);
      date.setDate(pastDate.getDate() + i);
      const dateString = date.toISOString().slice(0, 10);
      const found = timelineData.find(d => d.date === dateString);
      result.push({
        date: dateString,
        leads: found ? found.leads : 0,
      });
    }

    res.json(result);
  } catch (error) {
    logger.error('Error fetching lead creation timeline:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
