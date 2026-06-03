/* eslint-disable @typescript-eslint/no-require-imports */
const bcrypt = require("bcryptjs");
const { PrismaClient, Role } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const email = "torres19emmanuel@gmail.com";
  const passwordHash = await bcrypt.hash("0419", 10);

  await prisma.admin.upsert({
    where: { email },
    update: {
      password: passwordHash,
      role: Role.ADMIN,
    },
    create: {
      email,
      password: passwordHash,
      role: Role.ADMIN,
      name: "Administrador",
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
