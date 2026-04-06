"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    const adminEmail = "admin@zorvyn.local";
    const adminPassword = "Admin@12345";
    const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (existing) {
        console.log("Seed already applied.");
        return;
    }
    const passwordHash = await bcryptjs_1.default.hash(adminPassword, 10);
    await prisma.user.create({
        data: {
            name: "Default Admin",
            email: adminEmail,
            passwordHash,
            role: client_1.Role.ADMIN,
            status: client_1.UserStatus.ACTIVE
        }
    });
    console.log("Seed complete. Admin credentials:");
    console.log(`email: ${adminEmail}`);
    console.log(`password: ${adminPassword}`);
}
main()
    .catch((error) => {
    console.error(error);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map