import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";

let adminToken = "";
let viewerToken = "";
let createdRecordId = "";

beforeAll(async () => {
  await prisma.financialRecord.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("Password@123", 10);

  const adminUser = await prisma.user.create({
    data: {
      name: "Admin",
      email: "admin@test.com",
      passwordHash,
      role: "ADMIN",
      status: "ACTIVE"
    }
  });

  const viewerUser = await prisma.user.create({
    data: {
      name: "Viewer",
      email: "viewer@test.com",
      passwordHash,
      role: "VIEWER",
      status: "ACTIVE"
    }
  });

  expect(adminUser).toBeDefined();
  expect(viewerUser).toBeDefined();

  const adminLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: "admin@test.com", password: "Password@123" });

  const viewerLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: "viewer@test.com", password: "Password@123" });

  adminToken = adminLogin.body.token;
  viewerToken = viewerLogin.body.token;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("RBAC and finance flows", () => {
  it("denies viewer from creating records", async () => {
    const response = await request(app)
      .post("/api/records")
      .set("Authorization", `Bearer ${viewerToken}`)
      .send({
        amount: 100,
        type: "INCOME",
        category: "Salary",
        date: new Date().toISOString(),
        notes: "Not allowed"
      });

    expect(response.status).toBe(403);
  });

  it("allows admin to create and list records", async () => {
    const createResponse = await request(app)
      .post("/api/records")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        amount: 5000,
        type: "INCOME",
        category: "Salary",
        date: new Date().toISOString(),
        notes: "Monthly salary"
      });

    expect(createResponse.status).toBe(201);
    createdRecordId = createResponse.body.id;

    const listResponse = await request(app)
      .get("/api/records?page=1&pageSize=10")
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(listResponse.status).toBe(200);
    expect(Array.isArray(listResponse.body.items)).toBe(true);
  });

  it("returns dashboard summary", async () => {
    const response = await request(app)
      .get("/api/dashboard/summary?groupBy=monthly")
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(response.status).toBe(200);
    expect(response.body.totals).toBeDefined();
    expect(response.body.recentActivity.length).toBeGreaterThan(0);
  });

  it("soft deletes a record", async () => {
    const response = await request(app)
      .delete(`/api/records/${createdRecordId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
  });
});
