import express from 'express';
import { PrismaClient } from '../generated/prisma';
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
        Leads: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            status: true,
            isApproved: true
          }
        }
      },
      orderBy: {
        username: 'asc'
      }
    });

    res.json(users);
  } catch (error) {
    logger.error("Error in getUsers controller:", error);
    res.status(500).json({ error: "Failed to get users" });
  }
});

// GET /api/users/:id - Get single user
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        Leads: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            company: true,
            status: true,
            isApproved: true
          },
          orderBy: {
            id: 'desc'
          }
        },
        Notes: {
          select: {
            id: true,
            content: true,
            leadId: true,
            lead: {
              select: {
                firstName: true,
                lastName: true,
                company: true
              }
            }
          },
          orderBy: {
            id: 'desc'
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    logger.error("Error in getUser controller:", error);
    res.status(500).json({ error: "Failed to get user" });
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
