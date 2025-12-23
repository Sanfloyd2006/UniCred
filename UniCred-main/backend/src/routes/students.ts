import { Router } from 'express';
import { prisma } from '../db/prisma';
import { z } from 'zod';

const router = Router();

const createSchema = z.object({
  username: z.string(),
  email: z.string().email(),
  fullName: z.string(),
});

router.post('/', async (req, res) => {
  try {
    const data = createSchema.parse(req.body);
    const issuerDid = req.app.get('issuerDid');
    const issuerJwk = req.app.get('issuerJwk');
    // Reuse issuer keys to make a demo DID for the student
    const did = `did:example:${Buffer.from(data.email).toString('hex').slice(0, 32)}`;
    const walletJwk = issuerJwk;

    const user = await prisma.user.create({
      data: {
        username: data.username,
        email: data.email,
        fullName: data.fullName,
        passwordHash: 'not-applicable',
        accessType: 'student',
        student: {
          create: {
            name: data.fullName,
            email: data.email,
            status: 'active',
            did,
            walletJwk,
          },
        },
      },
      include: { student: true },
    });

    res.json(user);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/:id/wallet', async (req, res) => {
  const student = await prisma.student.findUnique({ where: { id: req.params.id } });
  if (!student) return res.status(404).json({ error: 'Not found' });
  res.json({ did: student.did, walletJwk: student.walletJwk });
});

router.get('/:id/credentials', async (req, res) => {
  const credentials = await prisma.credential.findMany({ where: { studentId: req.params.id } });
  res.json(credentials);
});

// List students with their credentials (lightweight)
router.get('/', async (_req, res) => {
  const students = await prisma.student.findMany({
    include: { credentials: true },
    orderBy: { name: 'asc' },
  });
  res.json(students);
});

export default router;

