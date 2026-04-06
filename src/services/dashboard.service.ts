import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

type DashboardInput = {
  startDate?: Date;
  endDate?: Date;
  groupBy: "monthly" | "weekly";
  recentLimit: number;
};

function getTrendKey(date: Date, groupBy: "monthly" | "weekly") {
  const iso = new Date(date);
  if (groupBy === "monthly") {
    return `${iso.getUTCFullYear()}-${String(iso.getUTCMonth() + 1).padStart(2, "0")}`;
  }

  const firstDayOfYear = new Date(Date.UTC(iso.getUTCFullYear(), 0, 1));
  const pastDays = Math.floor((iso.getTime() - firstDayOfYear.getTime()) / 86400000);
  const week = Math.ceil((pastDays + firstDayOfYear.getUTCDay() + 1) / 7);
  return `${iso.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export async function getDashboardSummary(input: DashboardInput) {
  const where: Prisma.FinancialRecordWhereInput = { isDeleted: false };
  if (input.startDate || input.endDate) {
    where.date = {
      ...(input.startDate ? { gte: input.startDate } : {}),
      ...(input.endDate ? { lte: input.endDate } : {})
    };
  }

  const [records, recentActivity] = await Promise.all([
    prisma.financialRecord.findMany({
      where,
      select: {
        id: true,
        amount: true,
        type: true,
        category: true,
        date: true,
        notes: true,
        createdAt: true
      },
      orderBy: [{ date: "asc" }]
    }),
    prisma.financialRecord.findMany({
      where,
      take: input.recentLimit,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        amount: true,
        type: true,
        category: true,
        date: true,
        notes: true,
        createdAt: true
      }
    })
  ]);

  const totals = records.reduce(
    (acc, item) => {
      if (item.type === "INCOME") {
        acc.totalIncome += item.amount;
      } else {
        acc.totalExpenses += item.amount;
      }
      return acc;
    },
    {
      totalIncome: 0,
      totalExpenses: 0
    }
  );

  const categoryMap = new Map<string, { income: number; expense: number }>();
  const trendMap = new Map<string, { income: number; expense: number }>();

  for (const item of records) {
    const categoryState = categoryMap.get(item.category) ?? { income: 0, expense: 0 };
    if (item.type === "INCOME") {
      categoryState.income += item.amount;
    } else {
      categoryState.expense += item.amount;
    }
    categoryMap.set(item.category, categoryState);

    const trendKey = getTrendKey(item.date, input.groupBy);
    const trendState = trendMap.get(trendKey) ?? { income: 0, expense: 0 };
    if (item.type === "INCOME") {
      trendState.income += item.amount;
    } else {
      trendState.expense += item.amount;
    }
    trendMap.set(trendKey, trendState);
  }

  const categoryTotals = [...categoryMap.entries()].map(([category, value]) => ({
    category,
    income: Number(value.income.toFixed(2)),
    expense: Number(value.expense.toFixed(2)),
    net: Number((value.income - value.expense).toFixed(2))
  }));

  const trends = [...trendMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, value]) => ({
      period,
      income: Number(value.income.toFixed(2)),
      expense: Number(value.expense.toFixed(2)),
      net: Number((value.income - value.expense).toFixed(2))
    }));

  return {
    totals: {
      totalIncome: Number(totals.totalIncome.toFixed(2)),
      totalExpenses: Number(totals.totalExpenses.toFixed(2)),
      netBalance: Number((totals.totalIncome - totals.totalExpenses).toFixed(2))
    },
    categoryTotals,
    trends,
    recentActivity
  };
}
