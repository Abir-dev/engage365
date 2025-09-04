import { Request, Response } from 'express'
import logger from '../logger/logger'
import prisma from '../config/prisma'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken';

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
    }

}

