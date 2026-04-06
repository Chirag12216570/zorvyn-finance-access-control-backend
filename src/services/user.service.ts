import { Prisma, Role, UserStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { parsePagination } from "../utils/pagination";
import { HttpError } from "../utils/httpError";

type CreateUserInput = {
  name: string;
  email: string;
  password: string;
  role: Role;
  status: UserStatus;
};

type UpdateUserInput = {
  name?: string;
  role?: Role;
  status?: UserStatus;
  password?: string;
};

type ListUsersInput = {
  page: number;
  pageSize: number;
  search?: string;
  role?: Role;
  status?: UserStatus;
};

export async function createUser(input: CreateUserInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new HttpError(409, "Email already in use");
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  return prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
      status: input.status
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      updatedAt: true
    }
  });
}

export async function listUsers(input: ListUsersInput) {
  const { skip, take, page, pageSize } = parsePagination(input.page, input.pageSize);

  const where: Prisma.UserWhereInput = {};
  if (input.role) {
    where.role = input.role;
  }
  if (input.status) {
    where.status = input.status;
  }
  if (input.search) {
    where.OR = [{ name: { contains: input.search } }, { email: { contains: input.search } }];
  }

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true
      }
    }),
    prisma.user.count({ where })
  ]);

  return {
    items,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize)
    }
  };
}

export async function updateUser(id: string, input: UpdateUserInput) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    throw new HttpError(404, "User not found");
  }

  const data: Prisma.UserUpdateInput = {
    ...(typeof input.name !== "undefined" ? { name: input.name } : {}),
    ...(typeof input.role !== "undefined" ? { role: input.role } : {}),
    ...(typeof input.status !== "undefined" ? { status: input.status } : {})
  };

  if (input.password) {
    data.passwordHash = await bcrypt.hash(input.password, 10);
  }

  return prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      updatedAt: true
    }
  });
}

export async function getCurrentUser(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      updatedAt: true
    }
  });

  if (!user) {
    throw new HttpError(404, "User not found");
  }

  return user;
}
