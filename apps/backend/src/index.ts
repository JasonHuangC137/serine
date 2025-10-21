import Fastify from "fastify";
import { PrismaClient } from "@prisma/client";
const app = Fastify({ logger: true });
const prisma = new PrismaClient();

app.get("/health", async () => ({ ok: true }));
app.get("/api/tasks", async () => prisma.task.findMany());
app.post("/api/tasks", async (req:any) => prisma.task.create({ data: req.body }));
app.patch("/api/tasks/:id", async (req:any) =>
  prisma.task.update({ where: { id: Number(req.params.id) }, data: req.body })
);
app.delete("/api/tasks/:id", async (req:any) =>
  prisma.task.delete({ where: { id: Number(req.params.id) } })
);

app.listen({ host: "0.0.0.0", port: Number(process.env.PORT || 4000) });
