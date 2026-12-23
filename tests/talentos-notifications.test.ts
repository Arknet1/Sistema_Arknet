import { describe, it } from 'node:test'
import assert from 'node:assert'
import {
  TALENTOS_DEFAULT_EMAIL,
  getTalentosRecipientEmail,
  buildTalentNotificationEmails,
} from '../src/lib/notifications'

describe('Notificações e Encaminhamento de Currículos (Talentos)', () => {
  it('deve encaminhar por defeito para recrutamento@jmatostecnologias.net', () => {
    const prevTalentosEmail = process.env.TALENTOS_EMAIL
    const prevRecipientEmail = process.env.TALENTOS_RECIPIENT_EMAIL
    delete process.env.TALENTOS_EMAIL
    delete process.env.TALENTOS_RECIPIENT_EMAIL

    try {
      assert.strictEqual(TALENTOS_DEFAULT_EMAIL, 'recrutamento@jmatostecnologias.net')
      assert.strictEqual(getTalentosRecipientEmail(), 'recrutamento@jmatostecnologias.net')
    } finally {
      if (prevTalentosEmail !== undefined) process.env.TALENTOS_EMAIL = prevTalentosEmail
      if (prevRecipientEmail !== undefined) process.env.TALENTOS_RECIPIENT_EMAIL = prevRecipientEmail
    }
  })

  it('deve respeitar substituição por variável de ambiente TALENTOS_EMAIL', () => {
    const prev = process.env.TALENTOS_EMAIL
    process.env.TALENTOS_EMAIL = 'rh-custom@jmatostecnologias.net'
    try {
      assert.strictEqual(getTalentosRecipientEmail(), 'rh-custom@jmatostecnologias.net')
    } finally {
      if (prev !== undefined) process.env.TALENTOS_EMAIL = prev
      else delete process.env.TALENTOS_EMAIL
    }
  })

  it('deve anexar o PDF do currículo e definir replyTo para o candidato', () => {
    const prev = process.env.TALENTOS_EMAIL
    process.env.TALENTOS_EMAIL = 'recrutamento@jmatostecnologias.net'
    try {
      const pdfBuffer = Buffer.from('%PDF-1.4\n%Teste\n%%EOF')
      const { recipientEmail, internalMail, candidateMail } = buildTalentNotificationEmails(
        {
          id: 'app-test-123',
          name: 'Ana Silva',
          email: 'ana.silva@exemplo.ao',
          phone: '+244923000111',
          interestArea: 'Redes e Telecomunicações',
          academicBackground: 'Engenharia Informática',
          presentation: 'Experiência em suporte e redes empresariais.',
          cvFileName: 'cv_ana_silva.pdf',
          cvBuffer: pdfBuffer,
        },
        '"ARKNET Sistema" <arknet133@gmail.com>'
      )

      assert.strictEqual(recipientEmail, 'recrutamento@jmatostecnologias.net')
      assert.strictEqual(internalMail.to, 'recrutamento@jmatostecnologias.net')
      assert.strictEqual(internalMail.replyTo, 'ana.silva@exemplo.ao')
      assert.strictEqual(internalMail.attachments.length, 1)
      assert.strictEqual(internalMail.attachments[0].filename, 'cv_ana_silva.pdf')
      assert.strictEqual(internalMail.attachments[0].contentType, 'application/pdf')
      assert.ok(Buffer.isBuffer(internalMail.attachments[0].content))
      assert.ok(candidateMail)
      assert.strictEqual(candidateMail.to, 'ana.silva@exemplo.ao')
    } finally {
      if (prev !== undefined) process.env.TALENTOS_EMAIL = prev
      else delete process.env.TALENTOS_EMAIL
    }
  })
})
