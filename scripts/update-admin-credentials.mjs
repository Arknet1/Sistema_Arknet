import { randomBytes, scryptSync } from 'crypto'
import { readFileSync, writeFileSync } from 'fs'
import { PrismaClient } from '@prisma/client'

const ADMIN_EMAIL = 'arknet133@gmail.com'
const ADMIN_PASS = 'Ark2026%2028!'
const ADMIN_AVATAR =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'

const EDITOR_EMAIL = 'editor@arknet.ao'
const EDITOR_AVATAR =
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
const EDITOR_FALLBACK_HASH =
  '$scrypt$a8b1ac2627be32c513b12f71b681ffba$4ab5f60075250767462af07cc3585917c31b16c093352f7937da8ae57346480f6096a066ee4766f42456ee8552e136c21875d8ecc9815ac0a90043227bbcc942'

function hashPassword(pwd) {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(pwd, salt, 64).toString('hex')
  return `$scrypt$${salt}$${hash}`
}

async function main() {
  const newAdminHash = hashPassword(ADMIN_PASS)
  const nowIso = new Date().toISOString()

  const jsonPath = 'data/arknet-db.json'
  const db = JSON.parse(readFileSync(jsonPath, 'utf8'))
  const prevAdminJson = (db.users || []).find(
    (u) => u.email?.toLowerCase() === ADMIN_EMAIL || u.id === 'user-admin'
  )
  const prevEditorJson = (db.users || []).find(
    (u) => u.email?.toLowerCase() === EDITOR_EMAIL || u.id === 'user-editor-ao'
  )

  let editorHash =
    prevEditorJson?.passwordHash?.startsWith('$scrypt$')
      ? prevEditorJson.passwordHash
      : EDITOR_FALLBACK_HASH

  // ── 1. Prisma (SQLite ou PostgreSQL conforme DATABASE_URL) ──────────────────
  const prisma = new PrismaClient()
  try {
    const existingEditor = await prisma.adminUser.findUnique({
      where: { email: EDITOR_EMAIL },
    })
    if (existingEditor?.passwordHash?.startsWith('$scrypt$')) {
      editorHash = existingEditor.passwordHash
    }

    await prisma.adminUser.deleteMany({
      where: {
        email: { notIn: [ADMIN_EMAIL, EDITOR_EMAIL] },
      },
    })

    await prisma.adminUser.upsert({
      where: { email: ADMIN_EMAIL },
      create: {
        id: 'user-admin',
        name: 'Administrador ARKNET',
        email: ADMIN_EMAIL,
        password: null,
        passwordHash: newAdminHash,
        role: 'admin',
        avatar: ADMIN_AVATAR,
        status: 'active',
      },
      update: {
        name: 'Administrador ARKNET',
        password: null,
        passwordHash: newAdminHash,
        role: 'admin',
        status: 'active',
      },
    })

    await prisma.adminUser.upsert({
      where: { email: EDITOR_EMAIL },
      create: {
        id: 'user-editor-ao',
        name: 'Gestor de Conteúdo',
        email: EDITOR_EMAIL,
        password: null,
        passwordHash: editorHash,
        role: 'editor',
        avatar: EDITOR_AVATAR,
        status: 'active',
        lastLogin: new Date('2026-09-08T15:29:27.786Z'),
      },
      update: {
        name: 'Gestor de Conteúdo',
        password: null,
        passwordHash: editorHash,
        role: 'editor',
        status: 'active',
      },
    })

    const totalAdmins = await prisma.adminUser.count()
    console.log(`✅ Prisma AdminUser unificado (total de contas: ${totalAdmins})`)
  } catch (e) {
    console.error('❌ Prisma:', e.message)
  } finally {
    await prisma.$disconnect()
  }

  // ── 2. data/arknet-db.json ─────────────────────────────────────────────────
  try {
    db.users = [
      {
        id: prevAdminJson?.id || 'user-admin',
        name: 'Administrador ARKNET',
        email: ADMIN_EMAIL,
        password: null,
        passwordHash: newAdminHash,
        role: 'admin',
        avatar: prevAdminJson?.avatar || ADMIN_AVATAR,
        status: 'active',
        createdAt: prevAdminJson?.createdAt || '2026-01-01T00:00:00.000Z',
        lastLogin: prevAdminJson?.lastLogin || nowIso,
      },
      {
        id: prevEditorJson?.id || 'user-editor-ao',
        name: 'Gestor de Conteúdo',
        email: EDITOR_EMAIL,
        password: null,
        passwordHash: editorHash,
        role: 'editor',
        avatar: prevEditorJson?.avatar || EDITOR_AVATAR,
        status: 'active',
        createdAt: prevEditorJson?.createdAt || '2026-01-10T00:00:00.000Z',
        lastLogin: prevEditorJson?.lastLogin || '2026-09-08T15:29:27.786Z',
      },
    ]

    writeFileSync(jsonPath, JSON.stringify(db, null, 2), 'utf8')
    console.log(`✅ JSON unificado em ${jsonPath} (${ADMIN_EMAIL} + ${EDITOR_EMAIL})`)
  } catch (e) {
    console.error('❌ JSON:', e.message)
  }

  console.log(`\n🔑 Acessos Administrativos Activos (ARKNET & Loja J.Matos):`)
  console.log(`   Admin  : ${ADMIN_EMAIL} / ${ADMIN_PASS}`)
  console.log(`   Editor : ${EDITOR_EMAIL} (hash scrypt preservado)`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
