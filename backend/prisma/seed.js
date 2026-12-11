const { PrismaClient, RoomStatus } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
require('dotenv').config();
const prisma = new PrismaClient();

// Senha publicada pela versão anterior. Só serve para reconhecê-la e substituí-la.
const LEGACY_ADMIN_PASSWORD = 'admin123456';

function randomPassword() {
  return crypto.randomBytes(18).toString('base64url');
}

function configuredAdminPassword() {
  const value = (process.env.ADMIN_PASSWORD || '').trim();
  if (!value || value === LEGACY_ADMIN_PASSWORD) return '';
  return value;
}

async function isLegacyPassword(passwordHash) {
  try {
    return await bcrypt.compare(LEGACY_ADMIN_PASSWORD, passwordHash);
  } catch {
    return false;
  }
}

async function ensureAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@clinic.local').trim() || 'admin@clinic.local';
  const configuredPassword = configuredAdminPassword();
  const users = await prisma.user.findMany();

  for (const user of users) {
    if (!(await isLegacyPassword(user.passwordHash))) continue;
    const useConfigured = user.email === email && configuredPassword;
    const pass = useConfigured ? configuredPassword : randomPassword();
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(pass, 10) } });
    if (useConfigured) {
      console.log(`[seed] Senha padrão antiga de ${user.email} substituída pela ADMIN_PASSWORD.`);
    } else {
      console.log(`[seed] Senha padrão antiga de ${user.email} substituída. Nova senha, exibida uma única vez: ${pass}`);
    }
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return;

  const generated = !configuredPassword;
  const pass = configuredPassword || randomPassword();
  try {
    await prisma.user.create({
      data: { name: 'Administrador', email, passwordHash: await bcrypt.hash(pass, 10) }
    });
  } catch (err) {
    if (err && err.code === 'P2002') return;
    throw err;
  }
  if (generated) {
    console.log(`[seed] ADMIN_PASSWORD não definido. Senha aleatória do administrador (${email}), exibida uma única vez: ${pass}`);
  }
}

async function main(){
  await ensureAdmin();
  const docs = await Promise.all([
    prisma.doctor.upsert({where:{id:'seed-doc-1'},update:{},create:{id:'seed-doc-1',name:'Dra. Ana Ribeiro',specialty:'Clínica Geral',crm:'CRM 00001'}}),
    prisma.doctor.upsert({where:{id:'seed-doc-2'},update:{},create:{id:'seed-doc-2',name:'Dr. Bruno Costa',specialty:'Cardiologia',crm:'CRM 00002'}}),
    prisma.doctor.upsert({where:{id:'seed-doc-3'},update:{},create:{id:'seed-doc-3',name:'Dra. Camila Souza',specialty:'Dermatologia',crm:'CRM 00003'}})
  ]);
  for (let i=1;i<=3;i++) await prisma.room.upsert({where:{id:`seed-room-${i}`},update:{},create:{id:`seed-room-${i}`,name:`Sala ${i}`,floor:'Térreo',doctorId:docs[i-1].id,status:i===1?RoomStatus.IN_SERVICE:RoomStatus.AVAILABLE}});
  for (let i=1;i<=3;i++) await prisma.device.upsert({where:{deviceCode:`tablet-sala-${i}`},update:{},create:{name:`Tablet Sala ${i}`,deviceCode:`tablet-sala-${i}`,pairingCode:`PAIR-${i}000`,roomId:`seed-room-${i}`}});
}
main().finally(()=>prisma.$disconnect());
