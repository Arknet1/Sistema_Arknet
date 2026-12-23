/**
 * Configurações oficiais de faturação e propostas técnicas
 * Separação rigorosa de identidades:
 * - Loja / Compras de Equipamentos: J.Matos Tecnologia
 * - Serviços Técnicos / Telecomunicações: ARKNET Angola
 */

export const JMATOS_BANK_DETAILS = {
  holder: 'J.MATOS TECNOLOGIA, LDA.',
  nif: '5412398760',
  bfaIban: '0006.0000.0306.9439.3012.5',
  bciIban: '0005.0000.4382.6929.1019.7',
  bpcIban: '0010.0152.0329.2769.0117.3',
  accounts: [
    { bank: 'BFA', label: 'Banco BFA', iban: '0006.0000.0306.9439.3012.5' },
    { bank: 'BCI', label: 'Banco BCI', iban: '0005.0000.4382.6929.1019.7' },
    { bank: 'BPC', label: 'Banco BPC', iban: '0010.0152.0329.2769.0117.3' },
  ],
  phone: '+244 935 208 449',
  email: 'loja@jmatos.ao',
  address: 'Rua Directa do Kero, Casa Nº 32 R/C, Projecto Nova Vida / Kilamba, Luanda',
}

export const ARKNET_SERVICE_DETAILS = {
  company: 'ARKNET Angola — Telecomunicações e Soluções Tecnológicas, Lda.',
  nif: '5412398760',
  address: 'Kilamba / Central de Operações de Rede (NOC), Luanda, Angola',
  phone: '+244 935 208 449',
  email: 'comercial@arknet.co.ao',
  nocEmail: 'noc@arknet.co.ao',
  website: 'www.arknet.co.ao',
}
