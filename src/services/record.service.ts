import { Prisma, RecordType } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { HttpError } from "../utils/httpError";
import { parsePagination } from "../utils/pagination";

type CreateRecordInput = {
  amount: number;
  type: RecordType;
  category: string;
  date: Date;
  notes?: string;
};

type UpdateRecordInput = {
  amount?: number;
  type?: RecordType;
  category?: string;
  date?: Date;
  notes?: string | null;
};

type ListRecordsInput = {
  page: number;
  pageSize: number;
  type?: RecordType;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  search?: string;
  includeDeleted: boolean;
};

export async function createRecord(input: CreateRecordInput, actorUserId: string) {
  const data: Prisma.FinancialRecordCreateInput = {
    amount: input.amount,
    type: input.type,
    category: input.category,
    date: input.date,
    createdBy: { connect: { id: actorUserId } },
    updatedBy: { connect: { id: actorUserId } },
    ...(typeof input.notes !== "undefined" ? { notes: input.notes } : {})
  };

  return prisma.financialRecord.create({
    data
  });
}

export async function listRecords(input: ListRecordsInput) {
  const { skip, take, page, pageSize } = parsePagination(input.page, input.pageSize);

  const where: Prisma.FinancialRecordWhereInput = {
    ...(input.includeDeleted ? {} : { isDeleted: false })
  };

  if (input.type) {
    where.type = input.type;
  }
  if (input.category) {
    where.category = { contains: input.category };
  }
  if (input.search) {
    where.OR = [
      { category: { contains: input.search } },
      { notes: { contains: input.search } }
    ];
  }
  if (input.startDate || input.endDate) {
    where.date = {
      ...(input.startDate ? { gte: input.startDate } : {}),
      ...(input.endDate ? { lte: input.endDate } : {})
    };
  }

  const [items, total] = await Promise.all([
    prisma.financialRecord.findMany({
      where,
      skip,
      take,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }]
    }),
    prisma.financialRecord.count({ where })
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

export async function updateRecord(id: string, input: UpdateRecordInput, actorUserId: string) {
  const existing = await prisma.financialRecord.findUnique({ where: { id } });
  if (!existing || existing.isDeleted) {
    throw new HttpError(404, "Record not found");
  }

  const data: Prisma.FinancialRecordUpdateInput = {
    updatedBy: { connect: { id: actorUserId } },
    ...(typeof input.amount !== "undefined" ? { amount: input.amount } : {}),
    ...(typeof input.type !== "undefined" ? { type: input.type } : {}),
    ...(typeof input.category !== "undefined" ? { category: input.category } : {}),
    ...(typeof input.date !== "undefined" ? { date: input.date } : {}),
    ...(typeof input.notes !== "undefined" ? { notes: input.notes } : {})
  };

  return prisma.financialRecord.update({
    where: { id },
    data
  });
}

export async function deleteRecord(id: string, actorUserId: string, hardDelete = false) {
  const existing = await prisma.financialRecord.findUnique({ where: { id } });
  if (!existing) {
    throw new HttpError(404, "Record not found");
  }

  if (hardDelete) {
    await prisma.financialRecord.delete({ where: { id } });
    return { message: "Record permanently deleted" };
  }

  if (existing.isDeleted) {
    throw new HttpError(400, "Record is already deleted");
  }

  await prisma.financialRecord.update({
    where: { id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      updatedById: actorUserId
    }
  });

  return { message: "Record soft-deleted" };
}
