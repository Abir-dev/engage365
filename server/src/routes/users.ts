import express from 'express';
import { PrismaClient } from '../../src/generated/prisma';
import logger from '../logger/logger';
import bcrypt from 'bcryptjs';

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/users - Get all users (employees/team members)
router.get('/', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        _count: {
          select: {
            accessibleLeads: true,
            ownedLeads: true,
            Leads: true
          }
        }
      },
      orderBy: {
        username: 'asc'
      }
    });

    const result = users.map(u => ({
      id: u.id,
      username: u.username,
      email: u.email,
      role: u.role,
      accessibleLeadCount: (u as any)._count?.accessibleLeads || 0,
      ownedLeadCount: (u as any)._count?.ownedLeads || 0,
      createdLeadCount: (u as any)._count?.Leads || 0,
    }));

    res.json(result);
  } catch (error) {
    logger.error("Error in getUsers controller:", error);
    res.status(500).json({ error: "Failed to get users" });
  }
});

// GET /api/users/:id - Get single user
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Pagination params for owned and accessible leads
    const pageOwned = parseInt((req.query.pageOwned as string) || '1');
    const limitOwned = parseInt((req.query.limitOwned as string) || '100');
    const pageAccessible = parseInt((req.query.pageAccessible as string) || '1');
    const limitAccessible = parseInt((req.query.limitAccessible as string) || '100');

    const skipOwned = (pageOwned - 1) * limitOwned;
    const skipAccessible = (pageAccessible - 1) * limitAccessible;

    // Base user details
    const baseUser = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
      }
    });

    if (!baseUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Owned leads - full lead data
    const ownedWhere: any = { ownerId: id };
    const ownedTotalCount = await prisma.leads.count({ where: ownedWhere });
    const ownedLeads = await prisma.leads.findMany({
      where: ownedWhere,
      include: {
        createdBy: { select: { id: true, username: true, email: true, role: true } },
        owner: { select: { id: true, username: true, email: true, role: true } },
        modifiedUser: { select: { id: true, username: true, email: true, role: true } },
        accessibleBy: { select: { id: true, username: true, email: true, role: true } },
        Notes: {
          include: {
            createdBy: { select: { id: true, username: true } }
          }
        },
        CallReview: {
          include: {
            sumbittedBy: { select: { id: true, username: true } },
            reviewedBy: { select: { id: true, username: true } }
          }
        }
      },
      orderBy: { updatedAt: 'desc' },
      skip: skipOwned,
      take: limitOwned,
    });

    const ownedPagination = {
      currentPage: pageOwned,
      totalPages: Math.ceil(ownedTotalCount / limitOwned),
      totalCount: ownedTotalCount,
      limit: limitOwned,
      hasNextPage: pageOwned * limitOwned < ownedTotalCount,
      hasPreviousPage: pageOwned > 1,
    };

    // Accessible leads - full lead data
    const accessibleWhere: any = {
      accessibleBy: {
        some: { id }
      }
    };
    const accessibleTotalCount = await prisma.leads.count({ where: accessibleWhere });
    const accessibleLeads = await prisma.leads.findMany({
      where: accessibleWhere,
      include: {
        createdBy: { select: { id: true, username: true, email: true, role: true } },
        owner: { select: { id: true, username: true, email: true, role: true } },
        modifiedUser: { select: { id: true, username: true, email: true, role: true } },
        accessibleBy: { select: { id: true, username: true, email: true, role: true } },
        Notes: {
          include: {
            createdBy: { select: { id: true, username: true } }
          }
        },
        CallReview: {
          include: {
            sumbittedBy: { select: { id: true, username: true } },
            reviewedBy: { select: { id: true, username: true } }
          }
        }
      },
      orderBy: { updatedAt: 'desc' },
      skip: skipAccessible,
      take: limitAccessible,
    });

    const accessiblePagination = {
      currentPage: pageAccessible,
      totalPages: Math.ceil(accessibleTotalCount / limitAccessible),
      totalCount: accessibleTotalCount,
      limit: limitAccessible,
      hasNextPage: pageAccessible * limitAccessible < accessibleTotalCount,
      hasPreviousPage: pageAccessible > 1,
    };

    // Call reviews (keep lightweight and ordered)
    const submittedReviews = await prisma.callReview.findMany({
      where: { sumbittedById: id },
      select: { id: true, callDate: true, rating: true, leadId: true },
      orderBy: { callDate: 'desc' }
    });
    const reviewedReviews = await prisma.callReview.findMany({
      where: { reviewedById: id },
      select: { id: true, callDate: true, rating: true, leadId: true },
      orderBy: { callDate: 'desc' }
    });

    // Notes (keep as before)
    const notes = await prisma.notes.findMany({
      where: { createdById: id },
      select: {
        id: true,
        content: true,
        leadId: true,
        lead: { select: { firstName: true, lastName: true, company: true } }
      },
      orderBy: { id: 'desc' }
    });

    res.json({
      ...baseUser,
      ownedLeads,
      ownedPagination,
      accessibleLeads,
      accessiblePagination,
      SubmittedBy: submittedReviews,
      ReviewedBy: reviewedReviews,
      Notes: notes,
    });
  } catch (error) {
    logger.error("Error in getUser controller:", error);
    res.status(500).json({ error: "Failed to get user" });
  }
});

// PUT /api/users/:id/password - Update a user's password (admin action)
router.put('/:id/password', async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body as { password?: string };

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'A valid password (min 6 chars) is required' });
    }

    const existingUser = await prisma.user.findUnique({ where: { id } });
    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    await prisma.user.update({
      where: { id },
      data: { password: hashedPassword }
    });

    res.status(204).send();
  } catch (error) {
    logger.error('Error in changePassword controller:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// POST /api/users - Create new user (employee)
router.post('/', async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    if (!username || !email || !password || !role) {
      return res.status(400).json({ error: 'All required fields must be provided' });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const user = await prisma.user.create({
      data: {
        username,
        email,
        password: hashedPassword,
        role
      },
      select: {
        id: true,
        username: true,
        email: true,
        role: true
      }
    });

    res.status(201).json(user);
  } catch (error) {
    logger.error("Error in createUser controller:", error);
    res.status(500).json({ error: "Failed to create user" });
  }
});

// PUT /api/users/:id - Update user
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { username, email, role, password } = req.body;

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id }
    });

    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // If email is being updated, check for conflicts
    if (email && email !== existingUser.email) {
      const emailConflict = await prisma.user.findUnique({
        where: { email }
      });

      if (emailConflict) {
        return res.status(409).json({ error: 'User with this email already exists' });
      }
    }

    const updateData: any = {};
    if (username) updateData.username = username;
    if (email) updateData.email = email;
    if (role) updateData.role = role;
    
    // Hash password if provided
    if (password) {
      const saltRounds = 10;
      updateData.password = await bcrypt.hash(password, saltRounds);
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        role: true
      }
    });

    res.json(updatedUser);
  } catch (error) {
    logger.error("Error in updateUser controller:", error);
    res.status(500).json({ error: "Failed to update user" });
  }
});

// DELETE /api/users/:id - Delete user
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id }
    });

    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    await prisma.user.delete({
      where: { id }
    });

    res.status(204).send();
  } catch (error) {
    logger.error("Error in deleteUser controller:", error);
    res.status(500).json({ error: "Failed to delete user" });
  }
});

// GET /api/users/team-members - Get team members for assignment
router.get('/team-members', async (req, res) => {
  try {
    const teamMembers = await prisma.user.findMany({
      where: {
        role: {
          in: ['EMPLOYEE', 'TEAM_LEAD', 'SUB_ADMIN']
        }
      },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        Leads: {
          select: {
            id: true,
            status: true
          }
        }
      },
      orderBy: {
        username: 'asc'
      }
    });

    // Add lead counts to each team member
    const teamMembersWithCounts = teamMembers.map(member => ({
      ...member,
      leadCount: member.Leads.length,
      activeLeadCount: member.Leads.filter(lead => 
        !['CLOSED', 'DO_NOT_PICKUP'].includes(lead.status || '')
      ).length
    }));

    res.json(teamMembersWithCounts);
  } catch (error) {
    logger.error("Error in getTeamMembers controller:", error);
    res.status(500).json({ error: "Failed to get team members" });
  }
});

export default router;
