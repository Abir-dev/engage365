import { Request, Response } from 'express'
import logger from '../logger/logger'
import prisma from '../config/prisma'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || ''
export const authController = {
    async register(req: Request, res: Response) {
        try {
            const { username, email, password, role } = req.body

            if (!username || !email || !password || !role) {
                logger.warn('Missing required fields in register request')
                return res.status(400).json({ message: 'Username, email, and password are required' })
            }
            const existingUser = await prisma.user.findUnique({
                where: {
                    email
                }
            })
            if (existingUser) {
                logger.warn(`User with email ${email} already exists`)
                return res.status(409).json({ message: 'User with this email already exists' })
            }
            const hashedPassword = await bcrypt.hash(password, 10)
            const user = await prisma.user.create({
                data: {
                    username,
                    email,
                    password: hashedPassword,
                    role
                }
            })
            return res.status(201).json({ message: 'User registered successfully', user })

        } catch (error) {
            logger.error('Error in register controller:', error)
            return res.status(500).json(
                {
                    message: 'Internal server error',
                    error
                }
            )
        }

    },
    async login(req: Request, res: Response) {
        try {
            const { email, password } = req.body
            if (!email || !password) {
                logger.warn('Missing email or password in login request')
                return res.status(400).json({ message: 'Email and password are required' })
            }
            const user = await prisma.user.findUnique({
                where: {
                    email
                }
            })
            if (!user) {
                logger.warn(`User with email ${email} not found`)
                return res.status(404).json({ message: 'User not found' })
            }
            const isPasswordValid = await bcrypt.compare(password, user.password)
            if (!isPasswordValid) {
                logger.warn(`Invalid password for user with email ${email}`)
                return res.status(401).json({ message: 'Invalid password' })
            }
            const payload = {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role
            }
            const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '12h' })
            return res.status(200).json({ message: 'Login successful', token })
        } catch (error) {
            logger.error('Error in login user:', error)
            return res.status(500).json(
                {
                    message: 'Internal server error',
                    error
                }
            )
        }
    },
    // Add after login method
    async logout(req: Request, res: Response) {
        try {
            // In JWT-based systems, logout is handled client-side by token removal
            // Add any server-side cleanup logic here if needed
            logger.info(`User logged out: ${req.user?.email}`);
            res.status(200).json({ message: 'Logout successful' });
        } catch (error) {
            logger.error('Logout error:', error);
            res.status(500).json({ message: 'Logout failed', error });
        }
    },
   
    async createUserInvitation(req: Request, res: Response) {
    try {
      const { email, role, username } = req.body

      if (!email || !role || !username) {
        logger.warn('Missing required fields in createUserInvitation request')
        return res.status(400).json({ message: 'Email, role, and username are required' })
      }

      // Check if user already exists
      const existingUser = await prisma.user.findUnique({ where: { email } })
      if (existingUser) {
        logger.warn(`User with email ${email} already exists`)
        return res.status(409).json({ message: 'User with this email already exists' })
      }

      const token = crypto.randomUUID()
      const encryptedData = crypto.createHash('sha256').update(`${email}:${username}:${role}`).digest('hex')
      
      const invitation = await prisma.userInvitation.create({
        data: {
          id: crypto.randomUUID(),
          email,
          role,
          name: username, // Using name field to store username
          token,
          encryptedData,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
          used: false,
        },
      })

      logger.info(`User invitation created for email: ${email}`)
      return res.status(201).json({ 
        message: 'User invitation created successfully', 
        token,
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          expiresAt: invitation.expiresAt
        }
      })

    } catch (error) {
      logger.error('Error in createUserInvitation controller:', error)
      return res.status(500).json({
        message: 'Internal server error',
        error
      })
    }
  },
  async validateInvitationToken(req: Request, res: Response) {
    try {
      const { token } = req.params

      if (!token) {
        logger.warn('Missing token in validateInvitationToken request')
        return res.status(400).json({ message: 'Token is required' })
      }

      const invitation = await prisma.userInvitation.findFirst({ 
        where: { 
          token,
          used: false 
        } 
      })

      if (!invitation) {
        logger.warn(`Invalid invitation token: ${token}`)
        return res.status(404).json({ message: 'Invalid or expired invitation token' })
      }

      if (invitation.expiresAt < new Date()) {
        logger.warn(`Expired invitation token: ${token}`)
        return res.status(400).json({ message: 'Invitation token has expired' })
      }

      if (invitation.used) {
        logger.warn(`Already used invitation token: ${token}`)
        return res.status(400).json({ message: 'Invitation token has already been used' })
      }

      logger.info(`Invitation token validated: ${token}`)
      return res.status(200).json({ 
        message: 'Invitation token is valid',
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          name: invitation.name,
          expiresAt: invitation.expiresAt
        }
      })

    } catch (error) {
      logger.error('Error in validateInvitationToken controller:', error)
      return res.status(500).json({
        message: 'Internal server error',
        error
      })
    }
  },
  async useInvitation(req: Request, res: Response) {
    try {
      const { token, password } = req.body

      if (!token || !password) {
        logger.warn('Missing token or password in useInvitation request')
        return res.status(400).json({ message: 'Token and password are required' })
      }

      // Validate invitation first
      const invitation = await prisma.userInvitation.findFirst({ 
        where: { 
          token,
          used: false 
        } 
      })

      if (!invitation) {
        logger.warn(`Invalid invitation token in useInvitation: ${token}`)
        return res.status(404).json({ message: 'Invalid or expired invitation token' })
      }

      if (invitation.expiresAt < new Date()) {
        logger.warn(`Expired invitation token in useInvitation: ${token}`)
        return res.status(400).json({ message: 'Invitation token has expired' })
      }

      if (invitation.used) {
        logger.warn(`Already used invitation token in useInvitation: ${token}`)
        return res.status(400).json({ message: 'Invitation token has already been used' })
      }

      // Hash password and create user
      const hashedPassword = await bcrypt.hash(password, 10)
      
      const user = await prisma.user.create({
        data: {
          username: invitation.name,
          email: invitation.email,
          password: hashedPassword,
          role: invitation.role
        }
      })

      // Mark invitation as used
      await prisma.userInvitation.update({
        where: { id: invitation.id },
        data: { used: true },
      })

      logger.info(`User created from invitation: ${invitation.email}`)
      return res.status(201).json({ 
        message: 'User created successfully from invitation',
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      })

    } catch (error) {
      logger.error('Error in useInvitation controller:', error)
      return res.status(500).json({
        message: 'Internal server error',
        error
      })
    }
  },// Delete invitation
  async deleteInvitation(req: Request, res: Response) {
    try {
      const { token } = req.params

      if (!token) {
        logger.warn('Missing token in deleteInvitation request')
        return res.status(400).json({ message: 'Token is required' })
      }

      const invitation = await prisma.userInvitation.findFirst({ where: { token } })
      
      if (!invitation) {
        logger.warn(`Invitation not found for deletion: ${token}`)
        return res.status(404).json({ message: 'Invitation not found' })
      }

      await prisma.userInvitation.delete({ where: { token } })

      logger.info(`Invitation deleted: ${token}`)
      return res.status(200).json({ message: 'Invitation deleted successfully' })

    } catch (error) {
      logger.error('Error in deleteInvitation controller:', error)
      return res.status(500).json({
        message: 'Internal server error',
        error
      })
    }
  },
  async getProfile(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      
      const user = await prisma.user.findUnique({
        where: { id: userId },
       
      });;
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      res.status(200).json({
        id: user.id,
        email: user.email,
        name: user.username,
        role: user.role,
        // createdAt: user.createdAt,
        // updatedAt: user.updatedAt
      });
    } catch (error) {
      logger.error("Error:", error);
      res.status(500).json({
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  },
  // Get user by ID
  async getUserById(req: Request, res: Response) {
    try {
      const { userId } = req.params

      if (!userId) {
        logger.warn('Missing user ID in getUserById request')
        return res.status(400).json({ message: 'User ID is required' })
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          Notes: true,
          Leads: {
            include: {
              Notes: true,
              CallReview: true
            }
          }
        }
      })

      if (!user) {
        logger.warn(`User not found: ${userId}`)
        return res.status(404).json({ message: 'User not found' })
      }

      logger.info(`User retrieved: ${userId}`)
      res.status(200).json({
        id: user.id,
        email: user.email,
        name: user.username,
        role: user.role,
        // createdAt: user.createdAt,
        // updatedAt: user.updatedAt
      });

    } catch (error) {
      logger.error('Error in getUserById controller:', error)
      return res.status(500).json({
        message: 'Internal server error',
        error
      })
    }
  },

  // Update user
  async updateUser(req: Request, res: Response) {
    try {
      const { id } = req.params
      const { username, email, password, role } = req.body

      if (!id) {
        logger.warn('Missing user ID in updateUser request')
        return res.status(400).json({ message: 'User ID is required' })
      }

      const existingUser = await prisma.user.findUnique({ where: { id } })
      if (!existingUser) {
        logger.warn(`User not found for update: ${id}`)
        return res.status(404).json({ message: 'User not found' })
      }

      // Check if email is being changed and if it's already taken
      if (email && email !== existingUser.email) {
        const emailExists = await prisma.user.findUnique({ where: { email } })
        if (emailExists) {
          logger.warn(`Email already exists during update: ${email}`)
          return res.status(409).json({ message: 'Email is already in use' })
        }
      }

      const data: any = {}
      if (username) data.username = username
      if (email) data.email = email
      if (role) data.role = role
      
      if (password) {
        data.password = await bcrypt.hash(password, 10)
      }

      const updatedUser = await prisma.user.update({
        where: { id },
        data,
        select: {
          id: true,
          username: true,
          email: true,
          role: true
        }
      })

      logger.info(`User updated: ${id}`)
      return res.status(200).json({ 
        message: 'User updated successfully',
        user: updatedUser 
      })

    } catch (error) {
      logger.error('Error in updateUser controller:', error)
      return res.status(500).json({
        message: 'Internal server error',
        error
      })
    }
  },

  // Get all users
  async getAllUsers(req: Request, res: Response) {
    try {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          username: true,
          email: true,
          role: true
        },
        orderBy: {
          username: 'asc'
        }
      })

      logger.info(`Retrieved ${users.length} users`)
      return res.status(200).json({ 
        users,
        count: users.length 
      })

    } catch (error) {
      logger.error('Error in getAllUsers controller:', error)
      return res.status(500).json({
        message: 'Internal server error',
        error
      })
    }
  },

  // Delete user
  async deleteUser(req: Request, res: Response) {
    try {
      const { id } = req.params

      if (!id) {
        logger.warn('Missing user ID in deleteUser request')
        return res.status(400).json({ message: 'User ID is required' })
      }

      const existingUser = await prisma.user.findUnique({ where: { id } })
      if (!existingUser) {
        logger.warn(`User not found for deletion: ${id}`)
        return res.status(404).json({ message: 'User not found' })
      }

      // Delete user (cascade will handle related records based on your schema)
      await prisma.user.delete({ where: { id } })

      logger.info(`User deleted: ${id}`)
      return res.status(200).json({ message: 'User deleted successfully' })

    } catch (error) {
      logger.error('Error in deleteUser controller:', error)
      return res.status(500).json({
        message: 'Internal server error',
        error
      })
    }
  }

}

function getUserById(userId: string) {
  throw new Error('Function not implemented.');
}

