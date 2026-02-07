import { prisma } from '../db.js';
import { comparePassword } from '../utils/password.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt.js';
import { NotFoundError, UnauthorizedError } from '../utils/errors.js';
import type { UserPayload, Role } from '@worker-scheduler/shared';

const REFRESH_TOKEN_EXPIRY_DAYS = 7;

function getRefreshTokenExpiry(): Date {
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);
  return expiry;
}

export async function login(
  email: string,
  password: string,
): Promise<{ id: string; email: string; role: Role; employeeId?: string }> {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { employee: true },
  });

  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role as Role,
    employeeId: user.employee?.id,
  };
}

export async function createTokens(user: {
  id: string;
  email: string;
  role: Role;
  employeeId?: string;
}): Promise<{ accessToken: string; refreshToken: string }> {
  const payload: UserPayload = {
    id: user.id,
    email: user.email,
    role: user.role,
    employeeId: user.employeeId,
  };

  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(user.id);

  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      expiresAt: getRefreshTokenExpiry(),
    },
  });

  return { accessToken, refreshToken };
}

export async function refreshTokens(
  token: string,
): Promise<{ accessToken: string; refreshToken: string; user: UserPayload }> {
  let decoded: { userId: string };
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw new UnauthorizedError('Invalid refresh token');
  }

  const existingToken = await prisma.refreshToken.findUnique({
    where: { token },
    include: {
      user: {
        include: { employee: true },
      },
    },
  });

  if (!existingToken) {
    throw new UnauthorizedError('Invalid refresh token');
  }

  // Reuse detection: if a revoked token is reused, revoke ALL tokens for the user
  if (existingToken.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: {
        userId: existingToken.userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
    throw new UnauthorizedError('Refresh token reuse detected — all sessions revoked');
  }

  // Check expiry
  if (existingToken.expiresAt < new Date()) {
    throw new UnauthorizedError('Refresh token expired');
  }

  const user = existingToken.user;
  const userPayload: UserPayload = {
    id: user.id,
    email: user.email,
    role: user.role as Role,
    employeeId: user.employee?.id,
  };

  // Create new tokens
  const accessToken = signAccessToken(userPayload);
  const newRefreshToken = signRefreshToken(user.id);

  // Rotate: revoke old token, store new one
  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: existingToken.id },
      data: {
        revokedAt: new Date(),
        replacedBy: newRefreshToken,
      },
    }),
    prisma.refreshToken.create({
      data: {
        token: newRefreshToken,
        userId: user.id,
        expiresAt: getRefreshTokenExpiry(),
      },
    }),
  ]);

  return { accessToken, refreshToken: newRefreshToken, user: userPayload };
}

export async function logout(token: string): Promise<void> {
  const existingToken = await prisma.refreshToken.findUnique({
    where: { token },
  });

  if (existingToken && !existingToken.revokedAt) {
    await prisma.refreshToken.update({
      where: { id: existingToken.id },
      data: { revokedAt: new Date() },
    });
  }
}

export async function getMe(userId: string): Promise<{
  id: string;
  email: string;
  role: Role;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    avatarUrl: string | null;
    team: { id: string; name: string; department: { id: string; name: string } } | null;
  } | null;
}> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      employee: {
        include: {
          team: {
            include: {
              department: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw new NotFoundError('User');
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role as Role,
    employee: user.employee
      ? {
          id: user.employee.id,
          firstName: user.employee.firstName,
          lastName: user.employee.lastName,
          phone: user.employee.phone,
          avatarUrl: user.employee.avatarUrl,
          team: user.employee.team
            ? {
                id: user.employee.team.id,
                name: user.employee.team.name,
                department: {
                  id: user.employee.team.department.id,
                  name: user.employee.team.department.name,
                },
              }
            : null,
        }
      : null,
  };
}
