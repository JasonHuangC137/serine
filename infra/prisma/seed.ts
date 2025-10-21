import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const count = await prisma.task.count();
  if (count === 0) {
    await prisma.task.createMany({
      data: [{ title: "學會 Docker" }, { title: "完成 monorepo" }]
    });
  }
}
main().finally(()=>prisma.$disconnect());
