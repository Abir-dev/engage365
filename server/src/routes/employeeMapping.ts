import express from 'express';
import { PrismaClient } from '../../src/generated/prisma';
import logger from '../logger/logger';

const router = express.Router();
const prisma = new PrismaClient();
const db = prisma as any;

// GET /api/employee-mappings - list all mapping sets with mappings
router.get('/', async (req, res) => {
  try {
    const sets = await db.employeeMappingSet.findMany({
      include: {
        admin: { select: { id: true, username: true, email: true, role: true } },
        mappings: {
          include: {
            teamLead: { select: { id: true, username: true, email: true, role: true } },
            employee: { select: { id: true, username: true, email: true, role: true } },
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(sets);
  } catch (error) {
    logger.error('Error fetching employee mapping sets', error);
    res.status(500).json({ error: 'Failed to fetch employee mapping sets' });
  }
});

// POST /api/employee-mappings - create a new mapping set
router.post('/', async (req, res) => {
  try {
    const { adminId, name } = req.body;
    if (!adminId || !name) {
      return res.status(400).json({ error: 'adminId and name are required' });
    }
    const created = await db.employeeMappingSet.create({
      data: { adminId, name }
    });
    res.status(201).json(created);
  } catch (error) {
    logger.error('Error creating employee mapping set', error);
    res.status(500).json({ error: 'Failed to create employee mapping set' });
  }
});

// PUT /api/employee-mappings/:setId - rename set
router.put('/:setId', async (req, res) => {
  try {
    const { setId } = req.params;
    const { name } = req.body;
    const updated = await db.employeeMappingSet.update({ where: { id: setId }, data: { name } });
    res.json(updated);
  } catch (error) {
    logger.error('Error updating employee mapping set', error);
    res.status(500).json({ error: 'Failed to update employee mapping set' });
  }
});

// DELETE /api/employee-mappings/:setId - delete set and its mappings
router.delete('/:setId', async (req, res) => {
  try {
    const { setId } = req.params;
    await db.employeeMapping.deleteMany({ where: { setId } });
    await db.employeeMappingSet.delete({ where: { id: setId } });
    res.json({ success: true });
  } catch (error) {
    logger.error('Error deleting employee mapping set', error);
    res.status(500).json({ error: 'Failed to delete employee mapping set' });
  }
});

// POST /api/employee-mappings/:setId/mappings - add mappings for a team lead with employees
router.post('/:setId/mappings', async (req, res) => {
  try {
    const { setId } = req.params;
    const { teamLeadId, employeeIds } = req.body as { teamLeadId: string; employeeIds: string[] };
    if (!teamLeadId || !Array.isArray(employeeIds)) {
      return res.status(400).json({ error: 'teamLeadId and employeeIds are required' });
    }
    const created = await db.$transaction(
      employeeIds.map((employeeId: string) => db.employeeMapping.upsert({
        where: { unique_mapping_per_set: { setId, teamLeadId, employeeId } },
        update: {},
        create: { setId, teamLeadId, employeeId }
      }))
    );
    res.status(201).json(created);
  } catch (error) {
    logger.error('Error adding employee mappings', error);
    res.status(500).json({ error: 'Failed to add employee mappings' });
  }
});

// DELETE /api/employee-mappings/:setId/mappings - remove mappings for a team lead with employees
router.delete('/:setId/mappings', async (req, res) => {
  try {
    const { setId } = req.params;
    const { teamLeadId, employeeIds } = req.body as { teamLeadId: string; employeeIds: string[] };
    if (!teamLeadId || !Array.isArray(employeeIds)) {
      return res.status(400).json({ error: 'teamLeadId and employeeIds are required' });
    }
    await db.employeeMapping.deleteMany({ where: { setId, teamLeadId, employeeId: { in: employeeIds } } });
    res.json({ success: true });
  } catch (error) {
    logger.error('Error removing employee mappings', error);
    res.status(500).json({ error: 'Failed to remove employee mappings' });
  }
});

// GET /api/employee-mappings/assignable?userId=... - compute assignable users for given user based on mapping
router.get('/assignable', async (req, res) => {
  try {
    const userId = String(req.query.userId || '');
    if (!userId) return res.status(400).json({ error: 'userId is required' });

    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Find mapping sets that include this user either as admin, team lead, or employee
    const sets = await db.employeeMappingSet.findMany({
      where: {
        OR: [
          { adminId: userId },
          { mappings: { some: { teamLeadId: userId } } },
          { mappings: { some: { employeeId: userId } } },
        ]
      },
      include: {
        admin: true,
        mappings: { include: { teamLead: true, employee: true } }
      }
    });

    // If no mapping, return all users (fallback)
    if (sets.length === 0) {
      const all = await db.user.findMany({ select: { id: true, username: true, email: true, role: true } });
      return res.json({ users: all, prioritized: [] });
    }

    const set = sets[0]; // For now use first relevant set

    // Build role-aware assignable users
    const allUsers = await db.user.findMany({ select: { id: true, username: true, email: true, role: true } });

    let allowedUserIds = new Set<string>();
    let prioritized: string[] = [];

    if (user.role === 'TEAM_LEAD') {
      // same admin's other team leads, the admin, and employees under this TL
      const sameAdminTlIds = Array.from(new Set((set.mappings as Array<any>).map((m: any) => m.teamLeadId)));
      const employeeIds = (set.mappings as Array<any>).filter((m: any) => m.teamLeadId === userId).map((m: any) => m.employeeId);
      allowedUserIds = new Set([set.adminId, ...sameAdminTlIds, ...employeeIds]);
      prioritized = [set.adminId, ...sameAdminTlIds, ...employeeIds];
    } else if (user.role === 'EMPLOYEE') {
      // employees can see: their TL, other TLs under same admin, the admin, and employees under their TL
      const myTlIds = Array.from(new Set((set.mappings as Array<any>).filter((m: any) => m.employeeId === userId).map((m: any) => m.teamLeadId)));
      const sameAdminTlIds = Array.from(new Set((set.mappings as Array<any>).map((m: any) => m.teamLeadId)));
      const myEmployees = (set.mappings as Array<any>).filter((m: any) => myTlIds.includes(m.teamLeadId)).map((m: any) => m.employeeId);
      allowedUserIds = new Set([set.adminId, ...sameAdminTlIds, ...myTlIds, ...myEmployees]);
      prioritized = [set.adminId, ...myTlIds, ...sameAdminTlIds, ...myEmployees];
    } else {
      // Admin: show own TLs and their employees first, but everyone allowed
      const tlIds = Array.from(new Set((set.mappings as Array<any>).map((m: any) => m.teamLeadId)));
      const empIds = (set.mappings as Array<any>).map((m: any) => m.employeeId);
      allowedUserIds = new Set((allUsers as Array<any>).map((u: any) => u.id));
      prioritized = [set.adminId, ...tlIds, ...empIds];
    }

    const users = (allUsers as Array<any>)
      .filter((u: any) => allowedUserIds.has(u.id))
      .sort((a: any, b: any) => {
        const ai = prioritized.indexOf(a.id);
        const bi = prioritized.indexOf(b.id);
        const av = ai === -1 ? Number.MAX_SAFE_INTEGER : ai;
        const bv = bi === -1 ? Number.MAX_SAFE_INTEGER : bi;
        return av - bv;
      });

    res.json({ users, prioritized });
  } catch (error) {
    logger.error('Error computing assignable users', error);
    res.status(500).json({ error: 'Failed to compute assignable users' });
  }
});

export default router;


