import express from 'express';
import { PrismaClient } from '../../src/generated/prisma';
import logger from '../logger/logger';

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/notes - Get all notes (filtered by user)
router.get('/', async (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'UserId is required' });
    }

    const notes = await prisma.notes.findMany({
      where: {
        createdById: userId
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true
          }
        },
        lead: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            company: true,
            email: true,
            phone: true,
            status: true
          }
        }
      },
      orderBy: {
        id: 'desc'
      }
    });

    res.json(notes);
  } catch (error) {
    logger.error("Error in getNotes controller:", error);
    res.status(500).json({ error: "Failed to get notes" });
  }
});

// GET /api/notes/lead/:leadId - Get notes for specific lead
router.get('/lead/:leadId', async (req, res) => {
  try {
    const { leadId } = req.params;
    const { userId } = req.query;

    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'UserId is required' });
    }

    // First check if user has access to this lead
    const lead = await prisma.leads.findFirst({
      where: {
        id: leadId,
        createdById: userId
      }
    });

    if (!lead) {
      return res.status(404).json({ error: 'Lead not found or access denied' });
    }

    const notes = await prisma.notes.findMany({
      where: {
        leadId
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true
          }
        }
      },
      orderBy: {
        id: 'desc'
      }
    });

    res.json(notes);
  } catch (error) {
    logger.error("Error in getLeadNotes controller:", error);
    res.status(500).json({ error: "Failed to get lead notes" });
  }
});

// GET /api/notes/:id - Get single note
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.query;

    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'UserId is required' });
    }

    const note = await prisma.notes.findFirst({
      where: {
        id,
        createdById: userId
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true
          }
        },
        lead: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            company: true,
            email: true,
            phone: true,
            status: true
          }
        }
      }
    });

    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    res.json(note);
  } catch (error) {
    logger.error("Error in getNote controller:", error);
    res.status(500).json({ error: "Failed to get note" });
  }
});

// POST /api/notes - Create new note
router.post('/', async (req, res) => {
  try {
    const { leadId, content, createdById } = req.body;

    if (!leadId || !content || !createdById) {
      return res.status(400).json({ error: 'LeadId, content, and createdById are required' });
    }

    // Verify that the lead exists and user has access to it
    const lead = await prisma.leads.findFirst({
      where: {
        id: leadId,
        createdById
      }
    });

    if (!lead) {
      return res.status(404).json({ error: 'Lead not found or access denied' });
    }

    const note = await prisma.notes.create({
      data: {
        leadId,
        content,
        createdById
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true
          }
        },
        lead: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            company: true
          }
        }
      }
    });

    res.status(201).json(note);
  } catch (error) {
    logger.error("Error in createNote controller:", error);
    res.status(500).json({ error: "Failed to create note" });
  }
});

// PUT /api/notes/:id - Update note
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.query;
    const { content } = req.body;

    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'UserId is required' });
    }

    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }

    // Check if note exists and belongs to user
    const existingNote = await prisma.notes.findFirst({
      where: {
        id,
        createdById: userId
      }
    });

    if (!existingNote) {
      return res.status(404).json({ error: 'Note not found' });
    }

    const updatedNote = await prisma.notes.update({
      where: { id },
      data: { content },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true
          }
        },
        lead: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            company: true
          }
        }
      }
    });

    res.json(updatedNote);
  } catch (error) {
    logger.error("Error in updateNote controller:", error);
    res.status(500).json({ error: "Failed to update note" });
  }
});

// DELETE /api/notes/:id - Delete note
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.query;

    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'UserId is required' });
    }

    // Check if note exists and belongs to user
    const existingNote = await prisma.notes.findFirst({
      where: {
        id,
        createdById: userId
      }
    });

    if (!existingNote) {
      return res.status(404).json({ error: 'Note not found' });
    }

    await prisma.notes.delete({
      where: { id }
    });

    res.status(204).send();
  } catch (error) {
    logger.error("Error in deleteNote controller:", error);
    res.status(500).json({ error: "Failed to delete note" });
  }
});

export default router;
