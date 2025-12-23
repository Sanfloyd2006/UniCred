import { Router } from 'express';
import { prisma } from '../db/prisma';

const router = Router();

// Precomputed bcrypt hash for password "password" with salt rounds=10
const HASH_PASSWORD = '$2b$10$CwTycUXWue0Thq9StjUM0uQ7yQbQYwR8X1YV7QYw2aQh5i1Q0wz66';

router.post('/all', async (_req, res) => {
  // 1) Users
  const users = [
    { username: 'STU001', email: 'student1@example.edu', fullName: 'Student One', accessType: 'student' as const },
    { username: 'STU002', email: 'student2@example.edu', fullName: 'Student Two', accessType: 'student' as const },
    { username: 'STU003', email: 'student3@example.edu', fullName: 'Student Three', accessType: 'student' as const },
    { username: 'REC001', email: 'recruiter1@example.edu', fullName: 'Recruiter One', accessType: 'recruiter' as const },
    { username: 'UNI001', email: 'admin1@university.edu', fullName: 'Admin One', accessType: 'university' as const },
  ];

  const createdUsers = [] as Array<{ id: string; username: string; accessType: string; email: string; fullName: string }>; 
  for (const u of users) {
    const user = await prisma.user.upsert({
      where: { username: u.username },
      create: { username: u.username, email: u.email, fullName: u.fullName, passwordHash: HASH_PASSWORD, accessType: u.accessType as any },
      update: {},
    });
    createdUsers.push(user as any);
  }

  // 2) Students linked to student users
  const studentUsers = createdUsers.filter(u => u.accessType === 'student');
  const studentMap: Record<string, string> = {}; // username -> student.id
  for (const su of studentUsers) {
    const existing = await prisma.student.findUnique({ where: { userId: su.id } });
    const student = existing || await prisma.student.create({
      data: {
        userId: su.id,
        name: su.fullName,
        email: su.email,
        status: 'active',
        did: 'did:example:' + su.username.toLowerCase(),
        walletJwk: { kty: 'OKP', crv: 'Ed25519', d: 'mock', x: 'mock' },
      },
    });
    studentMap[su.username] = student.id;
  }

  // 3) Credentials for STU001 and STU002
  const now = new Date();
  const credentials = [
    { id: 'bachelor_' + studentMap['STU001'], title: 'Bachelor of Computer Science', type: 'bachelor', institution: 'Tech University', dateIssued: new Date(now.getTime() - 1000*60*60*24*365), status: 'verified', username: 'STU001' },
    { id: 'certificate_' + studentMap['STU001'], title: 'Data Analysis Certificate', type: 'certificate', institution: 'Data Institute', dateIssued: new Date(now.getTime() - 1000*60*60*24*120), status: 'verified', username: 'STU001' },
    { id: 'diploma_' + studentMap['STU001'], title: 'Machine Learning Diploma', type: 'diploma', institution: 'AI Academy', dateIssued: new Date(now.getTime() - 1000*60*60*24*30), status: 'pending', username: 'STU001' },
    { id: 'master_' + studentMap['STU002'], title: 'Master of Data Science', type: 'master', institution: 'Tech University', dateIssued: new Date(now.getTime() - 1000*60*60*24*200), status: 'verified', username: 'STU002' },
  ];

  for (const c of credentials) {
    const sid = studentMap[c.username];
    if (!sid) continue;
    await prisma.credential.upsert({
      where: { id: c.id },
      create: {
        id: c.id,
        title: c.title,
        type: c.type as any,
        institution: c.institution,
        dateIssued: c.dateIssued,
        status: c.status as any,
        studentId: sid,
      },
      update: {},
    });
  }

  res.json({ ok: true, users: createdUsers.length, students: Object.keys(studentMap).length, credentials: credentials.length });
});

export default router;

