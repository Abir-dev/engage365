import { Request, Response } from 'express';
import prisma from '../config/prisma';

// Controller to get lead creation timeline data for the past 10 days
export const getLeadCreationTimeline = async (req: Request, res: Response) => {
  try {
    const today = new Date();
    const pastDate = new Date();
    pastDate.setDate(today.getDate() - 9); // past 10 days including today

    // Query leads created in the past 10 days, grouped by date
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

    // Format data to have date string and count, handling possible null createdAt
    const timelineData = leadCounts
      .filter(item => item.createdAt !== null)
      .map(item => ({
        date: item.createdAt!.toISOString().slice(0, 10), // YYYY-MM-DD
        leads: item._count.id,
      }));

    // Fill missing dates with 0 leads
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
    console.error('Error fetching lead creation timeline:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
