import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create admin user
  const adminPasswordHash = await bcrypt.hash('admin123', 12);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@scheduler.local' },
    update: {},
    create: {
      email: 'admin@scheduler.local',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });
  console.log('Created admin user:', adminUser.email);

  // Create departments
  const operations = await prisma.department.upsert({
    where: { name: 'Operations' },
    update: {},
    create: { name: 'Operations', color: '#3B82F6' },
  });

  const logistics = await prisma.department.upsert({
    where: { name: 'Logistics' },
    update: {},
    create: { name: 'Logistics', color: '#10B981' },
  });
  console.log('Created departments');

  // Create teams
  const dayShift = await prisma.team.upsert({
    where: { name_departmentId: { name: 'Day Shift', departmentId: operations.id } },
    update: {},
    create: { name: 'Day Shift', departmentId: operations.id },
  });

  const nightShift = await prisma.team.upsert({
    where: { name_departmentId: { name: 'Night Shift', departmentId: operations.id } },
    update: {},
    create: { name: 'Night Shift', departmentId: operations.id },
  });

  const warehouse = await prisma.team.upsert({
    where: { name_departmentId: { name: 'Warehouse', departmentId: logistics.id } },
    update: {},
    create: { name: 'Warehouse', departmentId: logistics.id },
  });
  console.log('Created teams');

  // Create qualifications
  const cdl = await prisma.qualification.upsert({
    where: { code: 'CDL' },
    update: {},
    create: { name: 'Commercial Driver License', code: 'CDL', description: 'Class A CDL' },
  });

  const forklift = await prisma.qualification.upsert({
    where: { code: 'FORKLIFT' },
    update: {},
    create: { name: 'Forklift Certified', code: 'FORKLIFT', description: 'Forklift operator certification' },
  });

  const hazmat = await prisma.qualification.upsert({
    where: { code: 'HAZMAT' },
    update: {},
    create: { name: 'Hazmat Handling', code: 'HAZMAT', description: 'Hazardous materials handling certification' },
  });

  const firstAid = await prisma.qualification.upsert({
    where: { code: 'FIRSTAID' },
    update: {},
    create: { name: 'First Aid', code: 'FIRSTAID', description: 'CPR and First Aid certified' },
  });
  console.log('Created qualifications');

  // Create sample employees
  const employees = [
    { firstName: 'John', lastName: 'Smith', email: 'john.smith@scheduler.local', teamId: dayShift.id, qualIds: [forklift.id, firstAid.id] },
    { firstName: 'Sarah', lastName: 'Johnson', email: 'sarah.johnson@scheduler.local', teamId: dayShift.id, qualIds: [cdl.id, forklift.id] },
    { firstName: 'Mike', lastName: 'Williams', email: 'mike.williams@scheduler.local', teamId: nightShift.id, qualIds: [forklift.id] },
    { firstName: 'Emily', lastName: 'Brown', email: 'emily.brown@scheduler.local', teamId: nightShift.id, qualIds: [cdl.id, hazmat.id] },
    { firstName: 'David', lastName: 'Garcia', email: 'david.garcia@scheduler.local', teamId: warehouse.id, qualIds: [forklift.id, hazmat.id] },
    { firstName: 'Lisa', lastName: 'Martinez', email: 'lisa.martinez@scheduler.local', teamId: warehouse.id, qualIds: [firstAid.id] },
  ];

  const defaultPassword = await bcrypt.hash('changeme123', 12);

  for (const emp of employees) {
    const user = await prisma.user.upsert({
      where: { email: emp.email },
      update: {},
      create: {
        email: emp.email,
        passwordHash: defaultPassword,
        role: 'EMPLOYEE',
      },
    });

    await prisma.employee.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        firstName: emp.firstName,
        lastName: emp.lastName,
        userId: user.id,
        teamId: emp.teamId,
        hireDate: new Date('2024-01-15'),
        qualifications: {
          create: emp.qualIds.map((qId) => ({ qualificationId: qId })),
        },
      },
    });
  }
  console.log('Created employees');

  // Create jobs
  const jobs = [
    { name: 'Warehouse Loading', code: 'LOAD', startTime: '06:00', endTime: '14:00', color: '#3B82F6', minEmp: 2, maxEmp: 5, days: [0, 1, 2, 3, 4], qualIds: [forklift.id] },
    { name: 'Delivery Route A', code: 'DLVA', startTime: '07:00', endTime: '15:00', color: '#10B981', minEmp: 1, maxEmp: 2, days: [0, 1, 2, 3, 4], qualIds: [cdl.id] },
    { name: 'Delivery Route B', code: 'DLVB', startTime: '08:00', endTime: '16:00', color: '#F59E0B', minEmp: 1, maxEmp: 2, days: [0, 1, 2, 3, 4], qualIds: [cdl.id] },
    { name: 'Night Inventory', code: 'NINV', startTime: '22:00', endTime: '06:00', color: '#8B5CF6', minEmp: 1, maxEmp: 3, days: [0, 1, 2, 3, 4], qualIds: [] },
    { name: 'Weekend Shift', code: 'WKND', startTime: '08:00', endTime: '16:00', color: '#EC4899', minEmp: 2, maxEmp: 4, days: [5, 6], qualIds: [] },
  ];

  for (const job of jobs) {
    await prisma.job.upsert({
      where: { code: job.code },
      update: {},
      create: {
        name: job.name,
        code: job.code,
        startTime: job.startTime,
        endTime: job.endTime,
        color: job.color,
        minEmployees: job.minEmp,
        maxEmployees: job.maxEmp,
        allowedDays: {
          create: job.days.map((d) => ({ dayOfWeek: d })),
        },
        qualifications: {
          create: job.qualIds.map((qId) => ({ qualificationId: qId, isRequired: true })),
        },
      },
    });
  }
  console.log('Created jobs');

  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
