export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "Finance Data Processing and Access Control API",
    version: "1.0.0",
    description: "Backend assignment solution with RBAC, summaries, validation, and persistence."
  },
  servers: [{ url: "http://localhost:4000" }],
  components: {
    schemas: {
      ErrorResponse: {
        type: "object",
        properties: {
          message: { type: "string" },
          errors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                path: { type: "string" },
                message: { type: "string" }
              }
            }
          }
        },
        required: ["message"]
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email", example: "admin@zorvyn.local" },
          password: { type: "string", minLength: 8, example: "Admin@12345" }
        }
      },
      LoginResponse: {
        type: "object",
        properties: {
          token: { type: "string" },
          user: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              email: { type: "string", format: "email" },
              role: { type: "string", enum: ["VIEWER", "ANALYST", "ADMIN"] },
              status: { type: "string", enum: ["ACTIVE", "INACTIVE"] }
            }
          }
        },
        required: ["token", "user"]
      },
      CreateUserRequest: {
        type: "object",
        required: ["name", "email", "password", "role", "status"],
        properties: {
          name: { type: "string", minLength: 2, example: "Demo Viewer" },
          email: { type: "string", format: "email", example: "demo.viewer@test.local" },
          password: { type: "string", minLength: 8, example: "Password@123" },
          role: { type: "string", enum: ["VIEWER", "ANALYST", "ADMIN"], example: "VIEWER" },
          status: { type: "string", enum: ["ACTIVE", "INACTIVE"], example: "ACTIVE" }
        }
      },
      UpdateUserRequest: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 2, example: "Updated User" },
          password: { type: "string", minLength: 8, example: "Password@123" },
          role: { type: "string", enum: ["VIEWER", "ANALYST", "ADMIN"], example: "ANALYST" },
          status: { type: "string", enum: ["ACTIVE", "INACTIVE"], example: "INACTIVE" }
        },
        minProperties: 1
      },
      CreateRecordRequest: {
        type: "object",
        required: ["amount", "type", "category", "date"],
        properties: {
          amount: { type: "number", minimum: 0, exclusiveMinimum: true, example: 5000 },
          type: { type: "string", enum: ["INCOME", "EXPENSE"], example: "INCOME" },
          category: { type: "string", minLength: 2, example: "Salary" },
          date: { type: "string", format: "date-time", example: "2026-04-02T00:00:00.000Z" },
          notes: { type: "string", maxLength: 500, example: "April salary" }
        }
      },
      UpdateRecordRequest: {
        type: "object",
        properties: {
          amount: { type: "number", minimum: 0, exclusiveMinimum: true, example: 5200 },
          type: { type: "string", enum: ["INCOME", "EXPENSE"], example: "INCOME" },
          category: { type: "string", minLength: 2, example: "Salary" },
          date: { type: "string", format: "date-time", example: "2026-04-02T00:00:00.000Z" },
          notes: { type: "string", maxLength: 500, example: "Updated note" }
        },
        minProperties: 1
      }
    },
    responses: {
      BadRequest: {
        description: "Bad request or validation error",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ErrorResponse" }
          }
        }
      },
      Unauthorized: {
        description: "Missing/invalid/expired authentication token",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ErrorResponse" }
          }
        }
      },
      Forbidden: {
        description: "Authenticated but insufficient permissions",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ErrorResponse" }
          }
        }
      },
      NotFound: {
        description: "Requested resource not found",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ErrorResponse" }
          }
        }
      }
    },
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT"
      }
    }
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/api/health": {
      get: { summary: "Health check", responses: { "200": { description: "OK" } } }
    },
    "/api/auth/login": {
      post: {
        summary: "Login user",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LoginRequest" }
            }
          }
        },
        responses: {
          "200": {
            description: "Logged in",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/LoginResponse" }
              }
            }
          },
          "400": { $ref: "#/components/responses/BadRequest" },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "403": { $ref: "#/components/responses/Forbidden" }
        }
      }
    },
    "/api/auth/me": {
      get: {
        summary: "Current user profile",
        responses: {
          "200": { description: "Current user" },
          "401": { $ref: "#/components/responses/Unauthorized" }
        }
      }
    },
    "/api/users": {
      get: {
        summary: "List users (Admin)",
        responses: {
          "200": { description: "Users list" },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "403": { $ref: "#/components/responses/Forbidden" }
        }
      },
      post: {
        summary: "Create user (Admin)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateUserRequest" }
            }
          }
        },
        responses: {
          "201": { description: "Created" },
          "400": { $ref: "#/components/responses/BadRequest" },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "403": { $ref: "#/components/responses/Forbidden" }
        }
      }
    },
    "/api/users/{id}": {
      patch: {
        summary: "Update user (Admin)",
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UpdateUserRequest" }
            }
          }
        },
        responses: {
          "200": { description: "Updated" },
          "400": { $ref: "#/components/responses/BadRequest" },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "403": { $ref: "#/components/responses/Forbidden" },
          "404": { $ref: "#/components/responses/NotFound" }
        }
      }
    },
    "/api/records": {
      get: {
        summary: "List financial records",
        responses: {
          "200": { description: "Records list" },
          "400": { $ref: "#/components/responses/BadRequest" },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "403": { $ref: "#/components/responses/Forbidden" }
        }
      },
      post: {
        summary: "Create record (Admin)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateRecordRequest" }
            }
          }
        },
        responses: {
          "201": { description: "Created" },
          "400": { $ref: "#/components/responses/BadRequest" },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "403": { $ref: "#/components/responses/Forbidden" }
        }
      }
    },
    "/api/records/{id}": {
      patch: {
        summary: "Update record (Admin)",
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UpdateRecordRequest" }
            }
          }
        },
        responses: {
          "200": { description: "Updated" },
          "400": { $ref: "#/components/responses/BadRequest" },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "403": { $ref: "#/components/responses/Forbidden" },
          "404": { $ref: "#/components/responses/NotFound" }
        }
      },
      delete: {
        summary: "Delete record (Admin)",
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
        responses: {
          "200": { description: "Deleted" },
          "400": { $ref: "#/components/responses/BadRequest" },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "403": { $ref: "#/components/responses/Forbidden" },
          "404": { $ref: "#/components/responses/NotFound" }
        }
      }
    },
    "/api/dashboard/summary": {
      get: {
        summary: "Dashboard summary",
        responses: {
          "200": { description: "Summary data" },
          "400": { $ref: "#/components/responses/BadRequest" },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "403": { $ref: "#/components/responses/Forbidden" }
        }
      }
    }
  }
};
