import express from 'express';
import prisma from '../config/prisma';
import logger from '../logger/logger';
import { LeadStatus, LeadType } from '../generated/prisma';

const router = express.Router();

// GET /api/leads - Get all leads (filtered by user) with pagination support
router.get('/', async (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'UserId is required' });
    }

    // Extract pagination parameters from query string
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 100; // Default to 100 as requested
    const offset = (page - 1) * limit;

    // Extract search and filter parameters
    const search = req.query.search as string || '';
    const status = req.query.status as string || '';
    const leadType = req.query.leadType as string || '';
    const owner = req.query.owner as string || '';
    const sortBy = req.query.sortBy as string || 'id';
    const sortOrder = req.query.sortOrder as string || 'desc';

    // Build where clause for filtering
    const whereClause: any = {
        accessibleBy: {
          some: {
            id: userId
          }
        }
    };

    // Search functionality - search across multiple fields
    if (search) {
      whereClause.OR = [
        { customerName: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { contactNumber: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { emailId: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { leadId: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Status filter
    if (status && status !== 'all') {
      whereClause.OR = whereClause.OR ? [
        ...whereClause.OR,
        { status: status },
        { currentStatus: status }
      ] : [
        { status: status },
        { currentStatus: status }
      ];
    }

    // Lead type filter
    if (leadType && leadType !== 'all') {
      whereClause.leadType = leadType;
    }

    // Owner filter
    if (owner && owner !== 'all') {
      if (owner === 'unassigned') {
        whereClause.ownerId = null;
      } else {
        whereClause.owner = {
          id: owner
        };
      }
    }

    // Build orderBy clause
    const orderBy: any = {};
    if (sortBy === 'date') {
      orderBy.date = sortOrder;
    } else if (sortBy === 'customerName') {
      orderBy.customerName = sortOrder;
    } else if (sortBy === 'status') {
      orderBy.status = sortOrder;
    } else if (sortBy === 'createdAt') {
      orderBy.createdAt = sortOrder;
    } else if (sortBy === 'updatedAt') {
      orderBy.updatedAt = sortOrder;
    } else {
      orderBy.id = sortOrder;
    }

    // Get total count for pagination metadata
    const totalCount = await prisma.leads.count({
      where: whereClause
    });

    // Get paginated leads
    const leads = await prisma.leads.findMany({
      where: whereClause,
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
        },
        accessibleBy: {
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
      orderBy: orderBy,
      skip: offset,
      take: limit
    });

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPreviousPage = page > 1;

    // Return paginated response with metadata
    res.json({
      leads,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        limit,
        hasNextPage,
        hasPreviousPage,
        nextPage: hasNextPage ? page + 1 : null,
        previousPage: hasPreviousPage ? page - 1 : null
      },
      filters: {
        search,
        status,
        leadType,
        owner,
        sortBy,
        sortOrder
      }
    });
  } catch (error) {
    logger.error("Error in getLeads controller:", error);
    res.status(500).json({ error: "Failed to get leads" });
  }
});

//GET /api/leads/all - Get all leads (admin only) with pagination support
router.get('/all', async (req, res) => {
  try {
    // Extract pagination parameters from query string
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 100; // Default to 100 as requested
    const offset = (page - 1) * limit;

    // Extract search and filter parameters
    const search = req.query.search as string || '';
    const status = req.query.status as string || '';
    const leadType = req.query.leadType as string || '';
    const owner = req.query.owner as string || '';
    const sortBy = req.query.sortBy as string || 'id';
    const sortOrder = req.query.sortOrder as string || 'desc';

    // Build where clause for filtering
    const whereClause: any = {};

    // Search functionality - search across multiple fields
    if (search) {
      whereClause.OR = [
        { customerName: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { contactNumber: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { emailId: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { leadId: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Status filter
    if (status && status !== 'all') {
      whereClause.OR = whereClause.OR ? [
        ...whereClause.OR,
        { status: status },
        { currentStatus: status }
      ] : [
        { status: status },
        { currentStatus: status }
      ];
    }

    // Lead type filter
    if (leadType && leadType !== 'all') {
      whereClause.leadType = leadType;
    }

    // Owner filter
    if (owner && owner !== 'all') {
      if (owner === 'unassigned') {
        whereClause.ownerId = null;
      } else {
        whereClause.owner = {
          id: owner
        };
      }
    }

    // Build orderBy clause
    const orderBy: any = {};
    if (sortBy === 'date') {
      orderBy.date = sortOrder;
    } else if (sortBy === 'customerName') {
      orderBy.customerName = sortOrder;
    } else if (sortBy === 'status') {
      orderBy.status = sortOrder;
    } else if (sortBy === 'createdAt') {
      orderBy.createdAt = sortOrder;
    } else if (sortBy === 'updatedAt') {
      orderBy.updatedAt = sortOrder;
    } else {
      orderBy.id = sortOrder;
    }

    // Get total count for pagination metadata
    const totalCount = await prisma.leads.count({
      where: whereClause
    });

    // Get paginated leads
    const leads = await prisma.leads.findMany({
      where: whereClause,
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
        },
        accessibleBy: {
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
      orderBy: orderBy,
      skip: offset,
      take: limit
    });

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPreviousPage = page > 1;

    // Return paginated response with metadata
    res.json({
      leads,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        limit,
        hasNextPage,
        hasPreviousPage,
        nextPage: hasNextPage ? page + 1 : null,
        previousPage: hasPreviousPage ? page - 1 : null
      },
      filters: {
        search,
        status,
        leadType,
        owner,
        sortBy,
        sortOrder
      }
    });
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
    const lostLeads = leads.filter(lead => 
      lead.status === 'NOT_ATTENDED' || 
      lead.status === 'NOT_INTERESTED' || 
      lead.status === 'DO_NOT_PICKUP'
    ).length;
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
    
    // Additional validation for bulk imports
    if (!customerName && !firstName) {
      return res.status(400).json({ error: 'Customer name or first name is required' });
    }
    
    if (!contactNumber && !phone) {
      return res.status(400).json({ error: 'Contact number or phone is required' });
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: createdById }
    });

    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    // If non-admin is creating lead, find all admins to add to accessibleBy
    let adminIds: string[] = [];
    if (user.role !== 'ADMIN') {
      const admins = await prisma.user.findMany({
        where: { role: 'ADMIN' },
        select: { id: true }
      });
      adminIds = admins.map(admin => admin.id);
    }

    // Helper function to safely parse dates
    const parseDate = (dateValue: any) => {
      if (!dateValue) return null;
      if (typeof dateValue === 'string') {
        const parsed = new Date(dateValue);
        if (isNaN(parsed.getTime())) {
          logger.warn(`Invalid date string: ${dateValue}, using current date`);
          return new Date();
        }
        return parsed;
      }
      return dateValue;
    };

    // Helper function to validate and map lead types
    const validateLeadType = (leadType: any): LeadType | null => {
      if (!leadType) return null;
      
      const validTypes = [
        'DIRECT_LEAD', 'REFERRAL_LEAD', 'WEBSITE_LEAD', 'SOCIAL_MEDIA_LEAD',
        'COLD_CALL', 'B2C_STUDENT', 'B2B_COMPANY', 'B2B_STUDENT'
      ];
      
      const typeStr = leadType.toString().toUpperCase().replace(/[^A-Z0-9]/g, "_");
      
      // Map common variations
      const typeMap: Record<string, LeadType> = {
        "B2C_STUDENT": "B2C_STUDENT",
        "B2C_STUDENTS": "B2C_STUDENT", 
        "B2B_COMPANY": "B2B_COMPANY",
        "B2B_COMPANIES": "B2B_COMPANY",
        "B2B_STUDENT": "B2B_STUDENT",
        "B2B_STUDENTS": "B2B_STUDENT",
        "SOCIAL_MEDIA": "SOCIAL_MEDIA_LEAD",
        "SOCIAL_MEDIA_LEAD": "SOCIAL_MEDIA_LEAD",
        "WEBSITE": "WEBSITE_LEAD",
        "WEBSITE_LEAD": "WEBSITE_LEAD",
        "REFERRAL": "REFERRAL_LEAD",
        "REFERRAL_LEAD": "REFERRAL_LEAD",
        "COLD_CALL": "COLD_CALL",
        "DIRECT": "DIRECT_LEAD",
        "DIRECT_LEAD": "DIRECT_LEAD"
      };
      
      const mappedType = typeMap[typeStr] || typeStr;
      return validTypes.includes(mappedType) ? mappedType : null;
    };

    // Helper function to validate and map status
    const validateStatus = (status: any): LeadStatus | null => {
      if (!status) return null;
      
      const validStatuses = [
        'CALL_AGAIN', 'LATER', 'NOT_ATTENDED', 'NOT_INTERESTED', 'ALREADY_CONTACTED',
        'ATTENDED', 'IN_PIPELINE', 'DO_NOT_PICKUP', 'PROMISED_TO_PAY',
        'CLOSED', 'NEW', 'FRESH_LEAD'
      ];
      
      const statusStr = status.toString().toUpperCase().replace(/[^A-Z0-9]/g, "_");
      
      const statusMap: Record<string, LeadStatus> = {
        "FRESH_LEAD": "FRESH_LEAD",
        "NEW": "NEW",
        "CALL_AGAIN": "CALL_AGAIN",
        "LATER": "LATER",
        "NOT_ATTENDED": "NOT_ATTENDED",
        "NOT_INTERESTED": "NOT_INTERESTED",
        "ALREADY_CONTACTED": "ALREADY_CONTACTED",
        "ATTENDED": "ATTENDED",
        "IN_PIPELINE": "IN_PIPELINE",
        "DO_NOT_PICKUP": "DO_NOT_PICKUP",
        "PROMISED_TO_PAY": "PROMISED_TO_PAY",
        "CLOSED": "CLOSED"
      };
      
      const mappedStatus = statusMap[statusStr] || statusStr;
      return validStatuses.includes(mappedStatus) ? mappedStatus : null;
    };

    // Log the data being sent to Prisma for debugging
    logger.info("Creating lead with data:", {
      leadId, date, leadType, customerName, contactNumber, alternativeNo, 
      emailId, education, passOutYear, productOfInterest, followUpDate, 
      currentStatus, remarks, leadModifiedBy, firstName, lastName, email, 
      phone, company, source, status, createdById
    });
    
    // Log the full request body for debugging
    logger.info("Full request body:", JSON.stringify(req.body, null, 2));

    // Create the lead with new schema fields
    const lead = await prisma.leads.create({
      data: {
        // New schema fields
        leadId: leadId || null,
        date: parseDate(date),
        leadType: validateLeadType(leadType),
        customerName: customerName || null,
        contactNumber: contactNumber || null,
        alternativeNo: alternativeNo || null,
        emailId: emailId || null,
        education: education || null,
        passOutYear: passOutYear || null,
        productOfInterest: productOfInterest || null,
        followUpDate: parseDate(followUpDate),
        currentStatus: validateStatus(currentStatus) || 'FRESH_LEAD',
        remarks: remarks || null,
        leadModifiedBy: leadModifiedBy || null,
        
        // Legacy fields for backward compatibility
        firstName: firstName || customerName?.split(' ')[0] || null,
        lastName: lastName || customerName?.split(' ').slice(1).join(' ') || null,
        email: email || emailId || null,
        phone: phone || contactNumber || null,
        company: company || null,
        source: source || validateLeadType(leadType) || null,
        status: validateStatus(status) || validateStatus(currentStatus) || 'FRESH_LEAD',
        
        // Required relationships
        createdById,
        ownerId: createdById, // Set owner to creator initially
        isApproved: user.role === 'ADMIN', // Only auto-approve for admin, team_lead and employee need approval
        
        // Set up access permissions
        accessibleBy: {
          connect: [
            { id: createdById }, // Creator always has access
            ...adminIds.map((id: string) => ({ id })), // Add all admins for approval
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
    console.error("Detailed error:", error);
    
    // Provide more detailed error information
    let errorMessage = "Failed to create lead";
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    
    res.status(500).json({ 
      error: errorMessage,
      details: error instanceof Error ? error.stack : String(error)
    });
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
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.query;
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
      isApproved, 
      notes 
    } = req.body;

    logger.info(`Updating lead ${id} with data:`, { 
      // New schema fields
      leadId, date, leadType, customerName, contactNumber, alternativeNo, 
      emailId, education, passOutYear, productOfInterest, followUpDate, 
      currentStatus, remarks, leadModifiedBy,
      // Legacy fields
      firstName, lastName, email, phone, company, source, status, isApproved, notes 
    });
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
    // const hasAccess = leadExists.accessibleBy.some(user => user.id === userId) ||
    //                  leadExists.createdById === userId ||
    //                  leadExists.ownerId === userId || leadExists.accessibleBy.some(user => user.id === userId && user.role === 'ADMIN');

    // logger.info(`User ${userId} has access to lead ${id}:`, hasAccess);
    // logger.info(`Access check details:`, {
    //   accessibleByUsers: leadExists.accessibleBy.map(u => u.id),
    //   createdById: leadExists.createdById,
    //   ownerId: leadExists.ownerId,
    //   requestingUserId: userId
    // });

    // if (!hasAccess) {
    //   logger.error(`Access denied for user ${userId} to lead ${id}`);
    //   return res.status(403).json({ error: 'Access denied to this lead' });
    // }

    // Helper function to safely parse dates
    const parseDate = (dateValue: any) => {
      if (!dateValue) return null;
      if (typeof dateValue === 'string') {
        const parsed = new Date(dateValue);
        if (isNaN(parsed.getTime())) {
          logger.warn(`Invalid date string: ${dateValue}, using current date`);
          return new Date();
        }
        return parsed;
      }
      return dateValue;
    };

    // Prepare update data - only include fields that are provided and not undefined
    const updateData: any = {};
    
    // Always set leadModifiedBy to the current user making the update
    updateData.leadModifiedBy = userId;
    
    // New schema fields
    if (leadId !== undefined) updateData.leadId = leadId;
    if (date !== undefined) updateData.date = parseDate(date);
    if (leadType !== undefined) updateData.leadType = leadType;
    if (customerName !== undefined) updateData.customerName = customerName;
    if (contactNumber !== undefined) updateData.contactNumber = contactNumber;
    if (alternativeNo !== undefined) updateData.alternativeNo = alternativeNo;
    if (emailId !== undefined) updateData.emailId = emailId;
    if (education !== undefined) updateData.education = education;
    if (passOutYear !== undefined) updateData.passOutYear = passOutYear;
    if (productOfInterest !== undefined) updateData.productOfInterest = productOfInterest;
    if (followUpDate !== undefined) updateData.followUpDate = parseDate(followUpDate);
    if (currentStatus !== undefined) updateData.currentStatus = currentStatus;
    if (remarks !== undefined) updateData.remarks = remarks;
    
    // Legacy fields for backward compatibility
    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (email !== undefined) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (company !== undefined) updateData.company = company;
    if (source !== undefined) updateData.source = source;
    if (status !== undefined) updateData.status = status;
    if (typeof isApproved === 'boolean') updateData.isApproved = isApproved;
    
    // Smart field mapping - if new fields are provided, auto-map to legacy fields
    if (customerName !== undefined && firstName === undefined) {
      updateData.firstName = customerName?.split(' ')[0] || '';
    }
    if (customerName !== undefined && lastName === undefined) {
      updateData.lastName = customerName?.split(' ').slice(1).join(' ') || '';
    }
    if (emailId !== undefined && email === undefined) {
      updateData.email = emailId;
    }
    if (contactNumber !== undefined && phone === undefined) {
      updateData.phone = contactNumber;
    }
    if (leadType !== undefined && source === undefined) {
      updateData.source = leadType;
    }
    if (currentStatus !== undefined && status === undefined) {
      updateData.status = currentStatus;
    }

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
    res.status(500).json({ error: error instanceof Error ? error.message : "Unknown error" });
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

    // Get the user to check their role
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if lead exists
    const existingLead = await prisma.leads.findUnique({
      where: { id },
      include: {
        accessibleBy: {
          select: {
            id: true,
            username: true
          }
        }
      }
    });

    if (!existingLead) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    // Check if user has access to delete this lead
    // Admin users can delete any lead
    const isAdmin = user.role === 'ADMIN';
    const hasAccess = isAdmin || 
                     existingLead.accessibleBy.some(u => u.id === userId) ||
                     existingLead.createdById === userId ||
                     existingLead.ownerId === userId;

    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied' });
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
    const { userId } = req.query;

    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'UserId is required' });
    }

    const updatedLead = await prisma.leads.update({
      where: { id },
      data: { 
        isApproved: true,
        leadModifiedBy: userId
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
          
          // First, get the existing lead with all accessibleBy users and their roles
          const existingLead = await tx.leads.findUnique({
            where: { id: leadId },
            include: {
              accessibleBy: {
                select: { id: true, username: true, role: true }
              }
            }
          });

          if (!existingLead) {
            throw new Error(`Lead ${leadId} not found during assignment`);
          }

          // Find existing users with the same role as the assignee
          const existingUsersWithSameRole = existingLead.accessibleBy.filter(user => user.role === assignee.role);
          
          // Prepare the disconnect operation for users with the same role
          const disconnectOperations = existingUsersWithSameRole.map(user => ({ id: user.id }));
          console.log("disconnectOperations", disconnectOperations, assignee.role);
          logger.info("disconnectOperations: ", disconnectOperations, assignee.role);
          
          // Check if the assignee is already in accessibleBy
          const isAlreadyAccessible = existingLead.accessibleBy.some(user => user.id === assigneeId);
          
          // if (isAlreadyAccessible) {
          //   logger.info(`User ${assigneeId} already has access to lead ${leadId}, updating owner only`);
          //   await tx.leads.update({
          //     where: { id: leadId },
          //     data: {
          //       ownerId: assigneeId
          //     }
          //   });
          // } else {
            logger.info(`Adding user ${assigneeId} to accessibleBy for lead ${leadId} and removing existing ${assignee.role} users`);
            
            // First disconnect all users with the same role, then connect the new assignee
            const disconnectUserIds = existingUsersWithSameRole.map(user => user.id);
            console.log("Disconnecting users with IDs:", disconnectUserIds, "for role:", assignee.role);
            logger.info("Disconnecting users with IDs:", disconnectUserIds, "for role:", assignee.role);
            
            // Remove existing users with the same role and add the new assignee
            await tx.leads.update({
              where: { id: leadId },
              data: {
                accessibleBy: {
                  disconnect: disconnectUserIds.map(id => ({ id })),
                  connect: { id: assigneeId }
                },
                ownerId: assigneeId
              }
            });
          // }
          
          assignmentResults.push({
            leadId,
            success: true,
            message: `Successfully assigned lead ${leadId} to user ${assigneeId} (${assignee.role})`
          });
          
          logger.info(`Successfully assigned lead ${leadId} to user ${assigneeId} (${assignee.role})`);
          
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
    },{ timeout: 60000 }); // 60 seconds timeout for the transaction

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
      include: {
        owner: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true
          }
        },
        accessibleBy: {
          select: { id: true, username: true, role: true }
        }
      }
    });

    logger.info(`Assignment verification: ${updatedLeads.length} leads updated`);
    updatedLeads.forEach(lead => {
      const accessibleByInfo = lead.accessibleBy.map(u => `${u.username}(${u.role})`).join(', ');
      logger.info(`Lead ${lead.id}: owner=${lead.owner?.username || 'None'} (${lead.ownerId}), accessibleBy=${accessibleByInfo}`);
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
          owner: lead.owner ? {
            id: lead.owner.id,
            username: lead.owner.username,
            email: lead.owner.email,
            role: lead.owner.role
          } : null,
          accessibleBy: lead.accessibleBy.map(u => ({ username: u.username, role: u.role }))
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

// POST /api/leads/unassign - Unassign leads from a user
router.post('/unassign', async (req, res) => {
  try {
    const { leadIds, unassigneeId, notes } = req.body;

    if (!leadIds || !Array.isArray(leadIds) || leadIds.length === 0) {
      return res.status(400).json({ error: 'leadIds array is required and must not be empty' });
    }

    if (!unassigneeId || typeof unassigneeId !== 'string') {
      return res.status(400).json({ error: 'unassigneeId is required' });
    }

    // Verify the unassignee exists
    const unassignee = await prisma.user.findUnique({
      where: { id: unassigneeId },
      select: { id: true, username: true, role: true }
    });

    if (!unassignee) {
      return res.status(404).json({ error: 'Unassignee not found' });
    }

    // Verify all leads exist
    const existingLeads = await prisma.leads.findMany({
      where: {
        id: { in: leadIds }
      },
      select: { id: true }
    });

    logger.info(`Found ${existingLeads.length} leads out of ${leadIds.length} requested for unassignment`);

    if (existingLeads.length !== leadIds.length) {
      const foundIds = existingLeads.map(lead => lead.id);
      const missingIds = leadIds.filter(id => !foundIds.includes(id));
      logger.error(`Missing leads: ${missingIds.join(', ')}`);
      return res.status(404).json({ 
        error: 'One or more leads not found',
        missingLeads: missingIds
      });
    }

    // Update each lead to remove the unassignee from accessibleBy and reset owner
    // Use a transaction to ensure all updates succeed or fail together
    const unassignmentResults: Array<{
      leadId: string;
      success: boolean;
      message?: string;
      error?: string;
    }> = [];
    
    await prisma.$transaction(async (tx) => {
      for (const leadId of leadIds) {
        try {
          logger.info(`Unassigning lead ${leadId} from user ${unassigneeId}`);
          
          // First, get the existing lead with all accessibleBy users and their roles
          const existingLead = await tx.leads.findUnique({
            where: { id: leadId },
            include: {
              accessibleBy: {
                select: { id: true, username: true, role: true }
              },
              createdBy: {
                select: { id: true, username: true, role: true }
              }
            }
          });

          if (!existingLead) {
            throw new Error(`Lead ${leadId} not found during unassignment`);
          }

          // Check if the unassignee is in accessibleBy
          const isAccessible = existingLead.accessibleBy.some(user => user.id === unassigneeId);
          
          if (!isAccessible) {
            logger.info(`User ${unassigneeId} is not assigned to lead ${leadId}, skipping unassignment`);
            unassignmentResults.push({
              leadId,
              success: true,
              message: `User ${unassigneeId} was not assigned to lead ${leadId}, no action needed`
            });
            continue;
          }

          // Remove the unassignee from accessibleBy
          await tx.leads.update({
            where: { id: leadId },
            data: {
              accessibleBy: {
                disconnect: { id: unassigneeId }
              },
              // Reset owner to the creator if the unassignee was the owner
              ownerId: existingLead.ownerId === unassigneeId ? existingLead.createdById : existingLead.ownerId
            }
          });
          
          unassignmentResults.push({
            leadId,
            success: true,
            message: `Successfully unassigned lead ${leadId} from user ${unassigneeId} (${unassignee.role})`
          });
          
          logger.info(`Successfully unassigned lead ${leadId} from user ${unassigneeId} (${unassignee.role})`);
          
        } catch (error: any) {
          logger.error(`Failed to unassign lead ${leadId} from user ${unassigneeId}:`, error);
          unassignmentResults.push({
            leadId,
            success: false,
            error: error.message || 'Unknown error occurred'
          });
          throw error; // Re-throw to rollback transaction
        }
      }
    });

    // Create unassignment notes if provided
    if (notes && notes.trim()) {
      const notePromises = leadIds.map(leadId =>
        prisma.notes.create({
          data: {
            content: `Lead unassigned from ${unassignee.username}. ${notes}`,
            leadId: leadId,
            createdById: unassigneeId
          }
        })
      );

      await Promise.all(notePromises);
    }

    // Verify the unassignment was successful
    const updatedLeads = await prisma.leads.findMany({
      where: {
        id: { in: leadIds }
      },
      include: {
        owner: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true
          }
        },
        accessibleBy: {
          select: { id: true, username: true, role: true }
        }
      }
    });

    logger.info(`Unassignment verification: ${updatedLeads.length} leads updated`);
    updatedLeads.forEach(lead => {
      const accessibleByInfo = lead.accessibleBy.map(u => `${u.username}(${u.role})`).join(', ');
      logger.info(`Lead ${lead.id}: owner=${lead.owner?.username || 'None'} (${lead.ownerId}), accessibleBy=${accessibleByInfo}`);
    });

    // Count successful unassignments
    const successfulUnassignments = unassignmentResults.filter(result => result.success).length;
    const failedUnassignments = unassignmentResults.filter(result => !result.success);

    res.json({ 
      message: `Successfully unassigned ${successfulUnassignments} out of ${leadIds.length} lead(s) from ${unassignee.username}`,
      unassignedLeads: leadIds,
      unassignee: {
        id: unassignee.id,
        username: unassignee.username
      },
      unassignmentResults: unassignmentResults,
      summary: {
        total: leadIds.length,
        successful: successfulUnassignments,
        failed: failedUnassignments.length,
        failures: failedUnassignments
      },
      verification: {
        totalUpdated: updatedLeads.length,
        leads: updatedLeads.map(lead => ({
          id: lead.id,
          ownerId: lead.ownerId,
          owner: lead.owner ? {
            id: lead.owner.id,
            username: lead.owner.username,
            email: lead.owner.email,
            role: lead.owner.role
          } : null,
          accessibleBy: lead.accessibleBy.map(u => ({ username: u.username, role: u.role }))
        }))
      }
    });

  } catch (error: any) {
    logger.error("Error in unassignLeads controller:", error);
    
    // Provide more detailed error information
    let errorMessage = "Failed to unassign leads";
    let statusCode = 500;
    
    if (error?.message) {
      errorMessage = error.message;
    }
    
    // Check for specific Prisma errors
    if (error?.code) {
      switch (error.code) {
        case 'P2002':
          errorMessage = "Database constraint violation - user may not be assigned to some leads";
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
      unassigneeId: req.body?.unassigneeId || null
    });
  }
});

export default router;
