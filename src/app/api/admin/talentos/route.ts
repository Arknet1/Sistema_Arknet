import { NextRequest, NextResponse } from 'next/server'
import { requireAdminAuth } from '@/lib/tickets/admin-auth-guard'
import { getTalentApplicationsServerAsync } from '@/lib/server-db'
import { getTalentosRecipientEmail } from '@/lib/notifications'

/**
 * GET /api/admin/talentos
 * Lista todas as candidaturas espontâneas da secção Talentos com filtros e estatísticas.
 */
export async function GET(request: NextRequest) {
  const auth = requireAdminAuth(request)
  if (!auth.isAuthorized) return auth.response!

  try {
    const allApplications = await getTalentApplicationsServerAsync()
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || ''
    const area = searchParams.get('area') || ''
    const q = (searchParams.get('q') || '').trim().toLowerCase()

    const filtered = allApplications.filter((app) => {
      if (status && status !== 'all' && app.status !== status) return false
      if (area && area !== 'all' && (app.interestArea || app.jobTitle) !== area) return false
      if (q) {
        const haystack = [
          app.name,
          app.email,
          app.phone,
          app.interestArea,
          app.academicBackground,
          app.presentation,
          app.id,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    const stats = {
      total: allApplications.length,
      recebidas: allApplications.filter((a) => a.status === 'recebida').length,
      emAnalise: allApplications.filter((a) => a.status === 'em_analise').length,
      entrevista: allApplications.filter((a) => a.status === 'entrevista').length,
      aceites: allApplications.filter((a) => a.status === 'aceite').length,
      rejeitadas: allApplications.filter((a) => a.status === 'rejeitada').length,
    }

    return NextResponse.json(
      {
        success: true,
        applications: filtered,
        stats,
        recipientEmail: getTalentosRecipientEmail(),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    console.error('[API /api/admin/talentos GET] Erro:', error)
    return NextResponse.json(
      { success: false, message: 'Erro ao carregar candidaturas de Talentos.' },
      { status: 500 }
    )
  }
}
