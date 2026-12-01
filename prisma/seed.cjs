/* eslint-disable @typescript-eslint/no-require-imports */
const bcrypt = require("bcryptjs");
const { PrismaClient, admin_role } = require("@prisma/client");
const { randomUUID } = require("crypto");

const prisma = new PrismaClient();

async function main() {
  const username = process.env.ADMIN_USERNAME || "admin_Khabzs_01";
  const name = process.env.ADMIN_NAME || "Administrador";
  const plainPassword = process.env.ADMIN_PASSWORD;

  if (!plainPassword) {
    throw new Error("ADMIN_PASSWORD no esta configurado");
  }

  const password = await bcrypt.hash(plainPassword, 10);
  const previous = await prisma.admin.findUnique({ where: { username: "admin" } });
  const legacyEmail = await prisma.admin.findUnique({
    where: { username: "torres19emmanuel@gmail.com" },
  });
  const target = await prisma.admin.findUnique({ where: { username } });

  let admin;
  if (previous && target && previous.id !== target.id) {
    admin = await prisma.admin.update({
      where: { id: target.id },
      data: { name, password, updatedAt: new Date() },
    });
    await prisma.admin.delete({ where: { id: previous.id } });
  } else if (previous) {
    admin = await prisma.admin.update({
      where: { id: previous.id },
      data: { username, name, password, updatedAt: new Date() },
    });
  } else {
    admin = await prisma.admin.upsert({
      where: { username },
      update: { name, password, updatedAt: new Date() },
      create: {
        id: randomUUID(),
        username,
        name,
        password,
        role: "ADMIN",
        updatedAt: new Date(),
      },
    });
  }

  if (legacyEmail && legacyEmail.id !== admin.id) {
    await prisma.admin.delete({ where: { id: legacyEmail.id } });
  }

  console.log("Admin actualizado o creado:", admin.username);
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
