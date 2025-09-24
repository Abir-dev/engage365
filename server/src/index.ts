import express, { Express, Request, Response, NextFunction } from "express";
import cors from 'cors';
import dotenv from 'dotenv';
import logger from "./logger/logger";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || /localhost:\\d+/,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE','PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Set-Cookie']
}));
app.use(express.json());

// Request logging middleware
app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.info(`Request received: ${req.method} ${req.url}`);
  
  // Log request body for non-GET requests
  if (req.method !== 'GET' && req.body && Object.keys(req.body).length > 0) {
    logger.info(`Request Body: ${JSON.stringify(req.body)}`);
  }
  
  // Log request headers (optional - you can remove this if you don't want to log headers)
  if (req.headers.authorization) {
    logger.info(`Authorization: ${req.headers.authorization.substring(0, 20)}...`);
  }
  
  next();
});
// import routes here: 
import authRoutes from '../src/routes/auth';
import leadsRoutes from '../src/routes/leads';
import usersRoutes from '../src/routes/users';
import notesRoutes from '../src/routes/notes';
import callReviewsRoutes from '../src/routes/callReview';
import chatRoutes from '../src/routes/chat';
import searchRoutes from '../src/routes/search';
import navigateRoutes from '../src/routes/navigate';
import emailTemplatesRoutes from '../src/routes/emailTemplates';
import employeeMappingRoutes from '../src/routes/employeeMapping';

// use routes here: 
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/call-reviews', callReviewsRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/navigate', navigateRoutes);
app.use('/api/email-templates', emailTemplatesRoutes);
app.use('/api/employee-mappings', employeeMappingRoutes);

// Basic health check route
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Error handling middleware
app.use((error: any, req: Request, res: Response, next: NextFunction) => {
  if (error instanceof SyntaxError && "body" in error) {
    logger.error("JSON parsing error:", {
      error: error.message,
      body: req.body,
      url: req.url,
      method: req.method,
    });
    return res.status(400).json({
      error: "Invalid JSON format",
      message:
        "The request body contains malformed JSON. Please check your JSON syntax.",
    });
  }
  next();
});


app.listen(port, () => {
  logger.info(`Server is running at http://localhost:${port}`);
});