import express from 'express';
import prisma from '../config/prisma';
import logger from '../logger/logger';

const router = express.Router();

// GET /api/email-templates - list all templates (public)
router.get('/', async (_req, res) => {
  try {
    const templates = await prisma.emailTemplate.findMany({
      orderBy: { updatedAt: 'desc' }
    });
    res.json(templates);
  } catch (error) {
    logger.error('Error fetching email templates:', error);
    res.status(500).json({ error: 'Failed to fetch email templates' });
  }
});

// GET /api/email-templates/:id - get template by id (public)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const template = await prisma.emailTemplate.findUnique({ where: { id } });
    if (!template) return res.status(404).json({ error: 'Template not found' });
    res.json(template);
  } catch (error) {
    logger.error('Error fetching email template:', error);
    res.status(500).json({ error: 'Failed to fetch email template' });
  }
});

// POST /api/email-templates - create template (public)
router.post('/', async (req, res) => {
  try {
    const { name, subject, content } = req.body as { name?: string; subject?: string; content?: string };

    if (!name || !subject || !content) {
      return res.status(400).json({ error: 'name, subject and content are required' });
    }

    const created = await prisma.emailTemplate.create({
      data: { name: name.trim(), subject: subject.trim(), content }
    });

    res.status(201).json(created);
  } catch (error) {
    logger.error('Error creating email template:', error);
    res.status(500).json({ error: 'Failed to create email template' });
  }
});

// PUT /api/email-templates/:id - update template (public)
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, subject, content } = req.body as { name?: string; subject?: string; content?: string };

    const existing = await prisma.emailTemplate.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Template not found' });

    const updated = await prisma.emailTemplate.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name: name.trim() } : {}),
        ...(subject !== undefined ? { subject: subject.trim() } : {}),
        ...(content !== undefined ? { content } : {}),
      }
    });

    res.json(updated);
  } catch (error) {
    logger.error('Error updating email template:', error);
    res.status(500).json({ error: 'Failed to update email template' });
  }
});

// DELETE /api/email-templates/:id - delete template (public)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.emailTemplate.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Template not found' });

    await prisma.emailTemplate.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    logger.error('Error deleting email template:', error);
    res.status(500).json({ error: 'Failed to delete email template' });
  }
});

export default router;
