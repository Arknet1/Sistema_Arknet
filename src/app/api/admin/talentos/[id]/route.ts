import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminAuth } from '@/lib/tickets/admin-auth-guard'
import {
  updateTalentApplicationServerAsync,
  deleteTalentApplicationServerAsync,
  getTalentApplicationsServerAsync,
} from '@/lib/server-db'

const updateTalentSchema = z.object({
  status: z.enum(['recebida', 'em_analise', 'entrevista', 'aceite', 'rejeitada']).optional(),
  notes: z.string().max(4000, 'As notas internas não podem exceder 4000 caracteres.').optional(),
})

/**
 * PATCH /api/admin/talentos/[id]
 * Actualiza estado ou notas internas de uma candidatura de Talentos.
 */
export async function PATCH(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const auth = requireAdminAuth(request)
  if (!auth.isAuthorized) return auth.response!

  try {
    const { id } = await props.params
    const body = await request.json().catch(() => null)
    const parsed = updateTalentSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues?.[0]?.message || 'Dados inválidos.',
        },
        { status: 400 }
      )
    }

    const updated = await updateTalentApplicationServerAsync(id, parsed.data)
    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Candidatura não encontrada.' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      application: updated,
      message: 'Candidatura actualizada com sucesso.',
    })
  } catch (error) {
    console.error('[API /api/admin/talentos/[id] PATCH] Erro:', error)
    return NextResponse.json(
      { success: false, message: 'Erro ao actualizar candidatura.' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/admin/talentos/[id]
 * Elimina a candidatura da base de dados e apaga o ficheiro PDF correspondente.
 */
export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const auth = requireAdminAuth(request)
  if (!auth.isAuthorized) return auth.response!

  try {
    const { id } = await props.params
    const all = await getTalentApplicationsServerAsync()
    if (!all.some((a) => a.id === id)) {
      return NextResponse.json(
        { success: false, message: 'Candidatura não encontrada.' },
        { status: 404 }
      )
    }

    await deleteTalentApplicationServerAsync(id)
    return NextResponse.json({
      success: true,
      message: 'Candidatura eliminada com sucesso.',
    })
  } catch (error) {
    console.error('[API /api/admin/talentos/[id] DELETE] Erro:', error)
    return NextResponse.json(
      { success: false, message: 'Erro ao eliminar candidatura.' },
      { status: 500 }
    )
  }
}
