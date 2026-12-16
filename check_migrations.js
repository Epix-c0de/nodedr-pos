const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient({ datasourceUrl: 'file:/app/data/pos.db' });
prisma.$queryRaw`SELECT * FROM _prisma_migrations`.then(r => {
  console.log(JSON.stringify(r, null, 2));
  return prisma.$disconnect();
}).catch(e => {
  console.error(e);
  return prisma.$disconnect();
});