// Which customer-display banner (if any) is running right now. Time is the
// server's local clock, so the shop's TZ (docker-compose sets Africa/Nairobi)
// decides what "5pm" means.
const prisma = require('./prisma');

const pad = (n) => String(n).padStart(2, '0');

function isLive(b, now = new Date()) {
  if (!b.active) return false;
  const clock = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const overnight = b.endTime < b.startTime;
  // After midnight, an overnight banner still belongs to the day it started on.
  const startDay = overnight && clock < b.endTime ? new Date(now.getTime() - 86400000) : now;
  const startKey = `${startDay.getFullYear()}-${pad(startDay.getMonth() + 1)}-${pad(startDay.getDate())}`;
  if (!b.days.includes(String(startDay.getDay()))) return false;
  if (b.startDate && startKey < b.startDate) return false;
  if (b.endDate && startKey > b.endDate) return false;
  return overnight ? clock >= b.startTime || clock < b.endTime : clock >= b.startTime && clock < b.endTime;
}

async function liveBanner(now = new Date()) {
  const all = await prisma.displayBanner.findMany({ where: { active: true }, orderBy: { id: 'desc' } });
  const b = all.find((x) => isLive(x, now));
  return b ? { id: b.id, title: b.title, subtitle: b.subtitle, theme: b.theme } : null;
}

module.exports = { isLive, liveBanner };
