import { prisma } from '../../db.js';
import { eachDayOfInterval, parseISO, format } from 'date-fns';
import type { AutoScheduleInput, AutoSchedulePreview, FairnessReport } from '@worker-scheduler/shared';
import { NotFoundError } from '../../utils/errors.js';

interface Slot {
  date: Date;
  jobId: string;
  jobName: string;
  minEmployees: number;
  maxEmployees: number;
  requiredQualificationIds: string[];
  startTime: string;
  endTime: string;
}

interface EmployeeCandidate {
  id: string;
  name: string;
  qualificationIds: string[];
  unavailableDates: Set<string>;
}

interface ProposedAssignment {
  employeeId: string;
  employeeName: string;
  jobId: string;
  jobName: string;
  date: string;
}

export async function runAutoSchedule(
  params: AutoScheduleInput,
  userId: string
): Promise<AutoSchedulePreview> {
  const { startDate, endDate, departmentId, teamId, jobIds } = params;
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  const dates = eachDayOfInterval({ start, end });

  // 1. Get active jobs with their constraints
  const jobsQuery = prisma.job.findMany({
    where: {
      isActive: true,
      ...(jobIds?.length && { id: { in: jobIds } }),
    },
    include: {
      allowedDays: true,
      qualifications: {
        where: { isRequired: true },
        select: { qualificationId: true },
      },
    },
  });

  // 2. Get active employees with their qualifications and unavailability
  const employeesQuery = prisma.employee.findMany({
    where: {
      isActive: true,
      ...(departmentId && { team: { departmentId } }),
      ...(teamId && { teamId }),
    },
    include: {
      qualifications: { select: { qualificationId: true } },
      unavailability: {
        where: {
          startDate: { lte: end },
          endDate: { gte: start },
        },
      },
    },
  });

  // 3. Get existing assignments in the range
  const existingAssignmentsQuery = prisma.assignment.findMany({
    where: {
      date: { gte: start, lte: end },
      status: { not: 'CANCELLED' },
    },
    select: {
      employeeId: true,
      jobId: true,
      date: true,
      job: { select: { startTime: true, endTime: true } },
    },
  });

  // 4. Get historical assignment counts for fairness
  const countsQuery = prisma.assignment.groupBy({
    by: ['employeeId', 'jobId'],
    _count: { id: true },
    where: {
      status: { not: 'CANCELLED' },
    },
  });

  const [jobs, employees, existingAssignments, historicalCounts] = await Promise.all([
    jobsQuery,
    employeesQuery,
    existingAssignmentsQuery,
    countsQuery,
  ]);

  // Build employee candidates
  const candidates: EmployeeCandidate[] = employees.map((e) => {
    const unavailableDates = new Set<string>();
    for (const u of e.unavailability) {
      const uDates = eachDayOfInterval({
        start: u.startDate,
        end: u.endDate,
      });
      uDates.forEach((d) => unavailableDates.add(format(d, 'yyyy-MM-dd')));
    }
    return {
      id: e.id,
      name: `${e.firstName} ${e.lastName}`,
      qualificationIds: e.qualifications.map((q) => q.qualificationId),
      unavailableDates,
    };
  });

  // Build historical count map: employeeId -> jobId -> count
  const historyMap = new Map<string, Map<string, number>>();
  for (const c of historicalCounts) {
    if (!historyMap.has(c.employeeId)) {
      historyMap.set(c.employeeId, new Map());
    }
    historyMap.get(c.employeeId)!.set(c.jobId, c._count.id);
  }

  // Build existing assignments map: "date:employeeId" -> [{jobId, startTime, endTime}]
  const existingMap = new Map<string, Array<{ jobId: string; startTime: string; endTime: string }>>();
  for (const a of existingAssignments) {
    const key = `${format(a.date, 'yyyy-MM-dd')}:${a.employeeId}`;
    if (!existingMap.has(key)) {
      existingMap.set(key, []);
    }
    existingMap.get(key)!.push({
      jobId: a.jobId,
      startTime: a.job.startTime,
      endTime: a.job.endTime,
    });
  }

  // 5. Generate slots
  const slots: Slot[] = [];
  for (const date of dates) {
    const jsDay = date.getDay();
    const dayOfWeek = jsDay === 0 ? 6 : jsDay - 1; // Convert to Monday=0

    for (const job of jobs) {
      if (job.allowedDays.some((ad) => ad.dayOfWeek === dayOfWeek)) {
        slots.push({
          date,
          jobId: job.id,
          jobName: job.name,
          minEmployees: job.minEmployees,
          maxEmployees: job.maxEmployees,
          requiredQualificationIds: job.qualifications.map((q) => q.qualificationId),
          startTime: job.startTime,
          endTime: job.endTime,
        });
      }
    }
  }

  // Sort slots by most-constrained-first
  slots.sort((a, b) => {
    const aQualified = countQualifiedCandidates(a, candidates);
    const bQualified = countQualifiedCandidates(b, candidates);
    return aQualified - bQualified;
  });

  // 6. Assign employees to slots
  const proposedAssignments: ProposedAssignment[] = [];
  const runCounts = new Map<string, Map<string, number>>(); // Track counts during this run
  const assignedSlots = new Map<string, Set<string>>(); // "date:jobId" -> Set of employeeIds

  const warnings: string[] = [];

  for (const slot of slots) {
    const dateKey = format(slot.date, 'yyyy-MM-dd');
    const slotKey = `${dateKey}:${slot.jobId}`;

    // Get already assigned count for this slot
    const existingCount = (existingMap.get(`${dateKey}:`)?.filter((a) => a.jobId === slot.jobId) ?? []).length;
    const alreadyAssigned = assignedSlots.get(slotKey) ?? new Set();
    const currentCount = existingCount + alreadyAssigned.size;
    const needed = slot.maxEmployees - currentCount;

    if (needed <= 0) continue;

    // Find qualified and available employees
    const qualifiedCandidates = candidates.filter((c) => {
      // Check qualifications
      if (slot.requiredQualificationIds.length > 0) {
        const hasAll = slot.requiredQualificationIds.every((qId) =>
          c.qualificationIds.includes(qId)
        );
        if (!hasAll) return false;
      }

      // Check availability
      if (c.unavailableDates.has(dateKey)) return false;

      // Check not already assigned to this slot
      if (alreadyAssigned.has(c.id)) return false;

      // Check not already assigned to overlapping job this day
      const dayKey = `${dateKey}:${c.id}`;
      const dayAssigns = existingMap.get(dayKey) ?? [];
      const hasConflict = dayAssigns.some((a) => timesOverlap(a.startTime, a.endTime, slot.startTime, slot.endTime));
      if (hasConflict) return false;

      // Also check proposed assignments for this run
      const proposedForDay = proposedAssignments.filter(
        (p) => p.date === dateKey && p.employeeId === c.id
      );
      const job = jobs.find((j) => j.id === slot.jobId);
      for (const p of proposedForDay) {
        const pJob = jobs.find((j) => j.id === p.jobId);
        if (pJob && timesOverlap(pJob.startTime, pJob.endTime, slot.startTime, slot.endTime)) {
          return false;
        }
      }

      return true;
    });

    // Score and sort candidates
    const avgCount = getAverageCount(historyMap, runCounts);
    const scored = qualifiedCandidates.map((c) => {
      const histCount = historyMap.get(c.id)?.get(slot.jobId) ?? 0;
      const runCount = runCounts.get(c.id)?.get(slot.jobId) ?? 0;
      const totalCount = histCount + runCount;

      // Lower score is better (fewer assignments = higher priority)
      const score = totalCount - avgCount + Math.random() * 0.1;
      return { candidate: c, score };
    });

    scored.sort((a, b) => a.score - b.score);

    // Assign top candidates
    const toAssign = Math.min(needed, scored.length);
    for (let i = 0; i < toAssign; i++) {
      const { candidate } = scored[i];
      proposedAssignments.push({
        employeeId: candidate.id,
        employeeName: candidate.name,
        jobId: slot.jobId,
        jobName: slot.jobName,
        date: dateKey,
      });

      // Update tracking
      if (!assignedSlots.has(slotKey)) {
        assignedSlots.set(slotKey, new Set());
      }
      assignedSlots.get(slotKey)!.add(candidate.id);

      if (!runCounts.has(candidate.id)) {
        runCounts.set(candidate.id, new Map());
      }
      const empCounts = runCounts.get(candidate.id)!;
      empCounts.set(slot.jobId, (empCounts.get(slot.jobId) ?? 0) + 1);
    }

    // Check if understaffed
    const finalCount = currentCount + toAssign;
    if (finalCount < slot.minEmployees) {
      warnings.push(`${slot.jobName} on ${dateKey}: ${finalCount}/${slot.minEmployees} minimum employees`);
    }
  }

  // 7. Calculate fairness report
  const fairnessReport: FairnessReport[] = candidates.map((c) => {
    const assignmentsByJob: Record<string, number> = {};
    let totalAssignments = 0;

    // Historical + proposed
    const hist = historyMap.get(c.id) ?? new Map();
    const run = runCounts.get(c.id) ?? new Map();

    for (const job of jobs) {
      const count = (hist.get(job.id) ?? 0) + (run.get(job.id) ?? 0);
      if (count > 0) {
        assignmentsByJob[job.name] = count;
        totalAssignments += count;
      }
    }

    return {
      employeeId: c.id,
      employeeName: c.name,
      totalAssignments,
      assignmentsByJob,
      fairnessScore: totalAssignments,
    };
  });

  // Sort by total assignments for easier viewing
  fairnessReport.sort((a, b) => a.totalAssignments - b.totalAssignments);

  // 8. Create preview run record
  const run = await prisma.autoScheduleRun.create({
    data: {
      startDate: start,
      endDate: end,
      parameters: params as object,
      result: { assignments: proposedAssignments, warnings } as object,
      status: 'preview',
      createdBy: userId,
    },
  });

  return {
    runId: run.id,
    assignments: proposedAssignments,
    warnings,
    fairnessReport,
    stats: {
      totalSlots: slots.length,
      filledSlots: slots.length - warnings.length,
      understaffedSlots: warnings.length,
    },
  };
}

export async function applyAutoSchedule(runId: string): Promise<void> {
  const run = await prisma.autoScheduleRun.findUnique({ where: { id: runId } });
  if (!run) throw new NotFoundError('Auto-schedule run');
  if (run.status !== 'preview') {
    throw new Error('Run has already been applied or cancelled');
  }

  const result = run.result as { assignments: ProposedAssignment[] };

  await prisma.$transaction(async (tx) => {
    // Create all assignments
    for (const a of result.assignments) {
      await tx.assignment.create({
        data: {
          employeeId: a.employeeId,
          jobId: a.jobId,
          date: parseISO(a.date),
          status: 'SCHEDULED',
        },
      });
    }

    // Update run status
    await tx.autoScheduleRun.update({
      where: { id: runId },
      data: { status: 'applied', appliedAt: new Date() },
    });
  });
}

export async function cancelAutoSchedule(runId: string): Promise<void> {
  const run = await prisma.autoScheduleRun.findUnique({ where: { id: runId } });
  if (!run) throw new NotFoundError('Auto-schedule run');
  if (run.status !== 'preview') {
    throw new Error('Run has already been applied or cancelled');
  }

  await prisma.autoScheduleRun.update({
    where: { id: runId },
    data: { status: 'cancelled' },
  });
}

export async function getRunHistory(page = 1, pageSize = 20) {
  const [runs, total] = await Promise.all([
    prisma.autoScheduleRun.findMany({
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.autoScheduleRun.count(),
  ]);

  return {
    data: runs,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

// Helper functions
function countQualifiedCandidates(slot: Slot, candidates: EmployeeCandidate[]): number {
  return candidates.filter((c) => {
    if (slot.requiredQualificationIds.length === 0) return true;
    return slot.requiredQualificationIds.every((qId) => c.qualificationIds.includes(qId));
  }).length;
}

function timesOverlap(start1: string, end1: string, start2: string, end2: string): boolean {
  // Times are in HH:MM format
  const toMinutes = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  const s1 = toMinutes(start1);
  const e1 = toMinutes(end1);
  const s2 = toMinutes(start2);
  const e2 = toMinutes(end2);
  return s1 < e2 && s2 < e1;
}

function getAverageCount(
  historyMap: Map<string, Map<string, number>>,
  runCounts: Map<string, Map<string, number>>
): number {
  let total = 0;
  let count = 0;
  for (const [empId, jobs] of historyMap) {
    for (const [jobId, c] of jobs) {
      const runC = runCounts.get(empId)?.get(jobId) ?? 0;
      total += c + runC;
      count++;
    }
  }
  for (const [empId, jobs] of runCounts) {
    for (const [jobId, c] of jobs) {
      if (!historyMap.get(empId)?.has(jobId)) {
        total += c;
        count++;
      }
    }
  }
  return count > 0 ? total / count : 0;
}
