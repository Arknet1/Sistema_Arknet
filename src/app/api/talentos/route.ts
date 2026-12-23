import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import fs from 'fs'
import path from 'path'
import { z } from 'zod'
import { appendServerApplicationAsync } from '@/lib/server-db'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { notifyNewTalentApplication } from '@/lib/notifications'

const TALENTOS_UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads', 'talentos')
const MAX_CV_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

const talentApplicationSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, 'Indique o seu nome completo (mínimo 3 caracteres).')
    .max(120, 'O nome completo não pode exceder 120 caracteres.'),
  email: z
    .string()
    .trim()
    .email('Introduza um endereço de e-mail válido.')
    .max(150, 'O e-mail não pode exceder 150 caracteres.'),
  phone: z
    .string()
    .trim()
    .min(7, 'Introduza um número de telefone válido.')
    .max(30, 'O número de telefone não pode exceder 30 caracteres.'),
  interestArea: z
    .string()
    .trim()
    .min(2, 'Seleccione ou indique a área de interesse.')
    .max(120, 'A área de interesse não pode exceder 120 caracteres.'),
  academicBackground: z
    .string()
    .trim()
    .min(2, 'Indique a sua formação académica.')
    .max(180, 'A formação académica não pode exceder 180 caracteres.'),
  presentation: z
    .string()
    .trim()
    .min(20, 'A apresentação pessoal deve conter pelo menos 20 caracteres.')
    .max(3000, 'A apresentação pessoal não pode exceder 3000 caracteres.'),
})

function sanitizeText(value: string): string {
  return value
    .replace(/<[^>]*>?/gm, '')
    .replace(/[\u0000-\u0008\u000B-\u000C\u000E-\u001F]/g, '')
    .trim()
}

function sanitizePdfFileName(originalName: string): string {
  const base = path.basename(originalName, path.extname(originalName))
  const clean = base
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^[._-]+/, '')
    .toLowerCase()
    .slice(0, 70)

  return clean || 'curriculo'
}

function isPdfMagicBytes(buffer: Buffer): boolean {
  // Assinatura padrão PDF: %PDF-
  if (buffer.length < 5) return false
  return (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  )
}

/**
 * POST /api/talentos
 * Recebe candidaturas espontâneas com currículo em PDF, valida, guarda o PDF
 * e persiste na tabela JobApplication (Prisma) e no JSON backup (data/arknet-db.json).
 */
export async function POST(request: NextRequest) {
  const rateLimit = checkRateLimit(request, { limit: 5, windowSeconds: 300, prefix: 'talentos' })
  if (!rateLimit.success) {
    return createRateLimitResponse(rateLimit)
  }

  let savedFilePath: string | null = null

  try {
    const contentType = request.headers.get('content-type') || ''
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(
        { success: false, message: 'Formato de pedido inválido. Envie o formulário com o currículo em PDF.' },
        { status: 400 }
      )
    }

    const formData = await request.formData()

    const rawFields = {
      fullName: String(formData.get('fullName') ?? ''),
      email: String(formData.get('email') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      interestArea: String(formData.get('interestArea') ?? ''),
      academicBackground: String(formData.get('academicBackground') ?? ''),
      presentation: String(formData.get('presentation') ?? ''),
    }

    const parsed = talentApplicationSchema.safeParse(rawFields)
    if (!parsed.success) {
      const firstIssue = parsed.error.issues?.[0]?.message || 'Verifique os campos obrigatórios da candidatura.'
      return NextResponse.json(
        { success: false, message: firstIssue, errors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const cvFile = formData.get('cv')
    if (!(cvFile instanceof File) || cvFile.size === 0) {
      return NextResponse.json(
        { success: false, message: 'É obrigatório anexar o seu currículo em formato PDF.' },
        { status: 400 }
      )
    }

    if (cvFile.size > MAX_CV_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, message: 'O ficheiro PDF excede o tamanho máximo permitido de 10 MB.' },
        { status: 400 }
      )
    }

    const ext = path.extname(cvFile.name || '').toLowerCase()
    const isDeclaredPdf = ext === '.pdf' || cvFile.type === 'application/pdf'
    if (!isDeclaredPdf) {
      return NextResponse.json(
        { success: false, message: 'Apenas são aceites currículos em formato PDF (.pdf).' },
        { status: 400 }
      )
    }

    const bytes = await cvFile.arrayBuffer()
    const buffer = Buffer.from(bytes)

    if (!isPdfMagicBytes(buffer)) {
      return NextResponse.json(
        { success: false, message: 'O ficheiro enviado não corresponde a um documento PDF válido.' },
        { status: 400 }
      )
    }

    if (!fs.existsSync(TALENTOS_UPLOAD_DIR)) {
      fs.mkdirSync(TALENTOS_UPLOAD_DIR, { recursive: true })
    }

    const cleanBase = sanitizePdfFileName(cvFile.name || 'curriculo.pdf')
    const shortId = randomUUID().slice(0, 8)
    const storedFileName = `${cleanBase}-${Date.now()}-${shortId}.pdf`
    savedFilePath = path.join(TALENTOS_UPLOAD_DIR, storedFileName)
    fs.writeFileSync(savedFilePath, buffer)

    const resumeUrl = `/uploads/talentos/${storedFileName}`

    const fullName = sanitizeText(parsed.data.fullName)
    const email = sanitizeText(parsed.data.email).toLowerCase()
    const phone = sanitizeText(parsed.data.phone)
    const interestArea = sanitizeText(parsed.data.interestArea)
    const academicBackground = sanitizeText(parsed.data.academicBackground)
    const presentation = sanitizeText(parsed.data.presentation)
    const nowIso = new Date().toISOString()
    const applicationId = `app-${randomUUID()}`

    const structuredMessage = [
      `Área de interesse: ${interestArea}`,
      `Formação académica: ${academicBackground}`,
      '',
      'Apresentação pessoal:',
      presentation,
    ].join('\n')

    const applicationRecord = {
      id: applicationId,
      jobId: null,
      jobTitle: interestArea,
      name: fullName,
      candidateName: fullName,
      email,
      candidateEmail: email,
      phone,
      candidatePhone: phone,
      interestArea,
      academicBackground,
      presentation,
      message: structuredMessage,
      resumeUrl,
      cvUrl: resumeUrl,
      cvFileName: cvFile.name || storedFileName,
      status: 'recebida',
      createdAt: nowIso,
      updatedAt: nowIso,
      appliedAt: nowIso,
    }

    const persisted = await appendServerApplicationAsync(applicationRecord)
    if (!persisted) {
      if (savedFilePath && fs.existsSync(savedFilePath)) {
        fs.unlinkSync(savedFilePath)
      }
      return NextResponse.json(
        { success: false, message: 'Não foi possível registar a candidatura no servidor. Tente novamente.' },
        { status: 500 }
      )
    }

    notifyNewTalentApplication({
      id: applicationId,
      name: fullName,
      email,
      phone,
      interestArea,
      academicBackground,
      presentation,
      cvFileName: cvFile.name || storedFileName,
      cvBuffer: buffer,
      cvFilePath: savedFilePath,
    }).catch(() => undefined)

    return NextResponse.json(
      {
        success: true,
        applicationId,
        resumeUrl,
        submittedAt: nowIso,
        message: 'A sua candidatura foi recebida e registada com sucesso pela equipa da ARKNET.',
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('[API /api/talentos POST] Erro:', error)
    if (savedFilePath && fs.existsSync(savedFilePath)) {
      try {
        fs.unlinkSync(savedFilePath)
      } catch {}
    }
    return NextResponse.json(
      { success: false, message: 'Ocorreu um erro ao processar a sua candidatura. Por favor, tente novamente.' },
      { status: 500 }
    )
  }
}
