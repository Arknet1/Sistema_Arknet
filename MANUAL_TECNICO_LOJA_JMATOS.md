# Manual Técnico — Loja Online J.Matos Tecnologias

---

## Capa e Controlo do Documento

| Campo | Informação |
| :--- | :--- |
| **Título** | Manual Técnico — Loja Online J.Matos Tecnologias |
| **Identificador do Projecto** | `jmatos-site` (repositório partilhado com o portal institucional ARKNET) |
| **Versão** | 1.0 |
| **Data** | 15 de Dezembro de 2026 |
| **Autor** | Jedy Suco, Departamento de Desenvolvimento, J.Matos Tecnologias |
| **Base de referência** | Código-fonte actual do repositório e `LEVANTAMENTO_TECNICO.md` |

### Histórico de versões

| Versão | Data | Autor | Descrição |
| :--- | :--- | :--- | :--- |
| `1.0` | 15/12/2026 | Jedy Suco (Depto. Desenvolvimento) | Emissão inicial do Manual Técnico completo com base na auditoria ao código-fonte. |

---

## 1. Introdução

### 1.1 Objectivo, destinatários e como usar este manual
Este manual explica como funciona a **Loja Online J.Matos Tecnologias**, como instalá-la, configurá-la, operá-la e resolver problemas técnicos no dia-a-dia. Destina-se a programadores, administradores de sistemas, equipa técnica de suporte e operadores de backoffice da loja.

- Para subir ou manter o ambiente, consulta as **Secções 3, 4, 10 e 11**.
- Para perceber as páginas, o fluxo de compra e o backoffice, consulta as **Secções 6, 7 e 8**.
- Para integrar ou depurar endpoints, consulta a **Secção 9** e os **Anexos A e C**.
- Antes de qualquer alteração em produção, revê a **Secção 13 (Segurança e Limitações conhecidas)** e a **Secção 15 (Pontos a confirmar)**.

### 1.2 Descrição da loja e perfis de utilizador
A Loja J.Matos Tecnologia vende hardware, equipamentos de rede, computadores, impressoras, sistemas de energia/UPS e consumíveis em Kwanzas (Kz). Funciona sob o grupo `/loja` dentro da mesma aplicação Next.js que alberga o portal institucional da **ARKNET Angola** (rotas como `/`, `/empresa`, `/servicos`, `/projetos`, `/eventos` e `/privacidade` pertencem à parte comum/institucional).

Os perfis de utilizador confirmados no código (`src/lib/data-store.ts`, `src/middleware.ts`, `src/lib/auth-context.tsx`, `src/lib/customer-auth-context.tsx`) são:

| Perfil | Onde é guardado | O que pode fazer na loja |
| :--- | :--- | :--- |
| **Visitante** | Sem conta (estado local no browser) | Ver catálogo, pesquisar, filtrar, gerir carrinho (`localStorage`) e favoritos, pedir reserva de produtos em trânsito, subscrever newsletter e abrir reclamações. |
| **Cliente autenticado** | Tabela `Customer` / `db.customers` (`role: "customer"`) | Tudo o que o visitante faz + concluir encomendas em `/loja/checkout`, ver histórico de pedidos, imprimir Fatura Proforma/Comercial, consultar respostas a reclamações e gerir o seu perfil em `/cliente/perfil`. |
| **Editor** | Tabela `AdminUser` / `db.users` (`role: "editor"`) | Gerir catálogo, categorias, carrossel, encomendas, reservas, clientes, leads, reclamações, newsletter, WhatsApp Bot e definições da loja no painel `/admin`. Não vê o menu de utilizadores na barra lateral nem pode restaurar backups do servidor. |
| **Administrador** | Tabela `AdminUser` / `db.users` (`role: "admin"`) | Acesso total a todos os módulos do `/admin`, incluindo gestão de contas em `/admin/utilizadores` e restauro de backups em `/api/admin/backups/restore`. |

*(Nota sobre partilha com ARKNET: existem contas antigas do módulo de RH já removido com roles `ADMINISTRADOR`, `TECNICO_RH` e `FUNCIONARIO` na tabela `AdminUser`, e algumas secções de `/admin` gerem conteúdos do portal institucional ARKNET.)*

---

## 2. Arquitectura

### 2.1 Visão geral
A loja corre numa aplicação **Next.js App Router** monolítica que serve simultaneamente:
- O frontend público da loja e área de cliente (Client e Server Components em `src/app/(store)/`).
- O painel de administração (`/admin`).
- Uma API REST própria (`src/app/api/*`) que persiste dados no **Prisma ORM** (SQLite por omissão; suporte alternativo a PostgreSQL) com cópia de segurança síncrona em JSON (`data/arknet-db.json`).

### 2.2 Stack tecnológica e versões (`package.json`)
- **Framework:** `next` `16.2.1` (App Router)
- **Biblioteca UI:** `react` `19.2.4` e `react-dom` `19.2.4`
- **Linguagem:** `typescript` `^5` (`strict: true` em `tsconfig.json`)
- **Estilos:** `tailwindcss` `^4`, `@tailwindcss/postcss` `^4`, `tw-animate-css` `^1.4.0`, `shadcn` `^4.1.2`, `clsx` `^2.1.1`, `tailwind-merge` `^3.5.0`, `class-variance-authority` `^0.7.1`
- **Componentes UI e ícones:** `radix-ui` `^1.4.3`, `@base-ui/react` `^1.3.0`, `lucide-react` `^1.7.0`, `react-icons` `^5.6.0`
- **Animações e carrosséis:** `framer-motion` `^12.38.0`, `embla-carousel-react` `^8.6.0`, `embla-carousel-autoplay` `^8.6.0`
- **Estado:** `zustand` `^5.0.12` (carrinho persistente), React Context e singleton `DataStoreManager` (`src/lib/data-store.ts`)
- **Base de dados:** `prisma` `^6.19.3` e `@prisma/client` `^6.19.3`
- **Validação e email:** `zod` `^4.6.5` e `nodemailer` `^9.1.1`
- **Processamento de imagem:** `sharp` `^0.35.5` (usado no upload de imagens da newsletter)
- **Testes:** `tsx` `^4.23.13` (`tsx --test`); `puppeteer-core` `^25.16.0` em `devDependencies`; `axios` `^1.15.0` instalado sem uso activo

### 2.3 Estrutura de pastas
- `src/app/main.css`: tokens CSS, tema ARKNET, tema `.tema-jmatos` e regras de impressão A4.
- `src/app/(store)/`: páginas da loja (`/loja/*`), cliente (`/cliente/*`), autenticação (`/login`, `/registo`), reclamações (`/reclamacoes`) e backoffice (`/admin/*`), além das páginas institucionais partilhadas com a ARKNET.
- `src/app/api/`: Route Handlers da API REST.
- `src/middleware.ts`: cabeçalhos HTTP de segurança e protecção Edge de `/admin/*`, `/api/admin/*` e `/api/upload`.
- `src/components/`: componentes reutilizáveis da loja (`loja/`), do painel admin (`admin/`), UI base (`ui/`), SEO (`seo/`) e componentes partilhados do portal.
- `src/lib/`: regras de negócio (`cart.ts`, `wishlist-store.ts`, `format-produto-price.ts`, `fatura-config.ts`, `data-store.ts`, `server-db.ts`), segurança (`server-auth.ts`, `edge-auth.ts`, `rate-limit.ts`), integrações (`email/`, `tickets/`, `whatsapp/`) e utilitários.
- `prisma/`: `schema.prisma`, `schema.postgres.prisma`, `dev.db`, `seed.ts` e migração SQL histórica do RH.
- `data/`: `arknet-db.json`, `backup-config.json` e pasta `backups/`.
- `public/uploads/`: imagens e ficheiros carregados pela loja e subpasta `newsletter/`.
- `scripts/` e `tests/`: scripts CLI operacionais e testes automatizados.

### 2.4 Diagrama de arquitectura

```mermaid
flowchart TB
    User["Browser do Cliente / Operador Admin"] --> MW["Next.js Middleware (src/middleware.ts)\nCSP, Headers HTTP, Auth Edge /admin"]
    MW --> UI["Frontend Next.js App Router\n/loja, /cliente, /login, /admin"]
    UI -->|"Estado local"| LS["localStorage\narknet-cart, wishlist, cache dataStore"]
    UI -->|"Fetch REST + Cookies HttpOnly"| API["Route Handlers (src/app/api/*)"]
    API --> AUTH["server-auth.ts\nscrypt + HMAC-SHA256"]
    API --> SDB["server-db.ts\nLeitura/Escrita Prisma + JSON"]
    SDB --> PRISMA["Prisma ORM (prisma/dev.db ou PostgreSQL)"]
    SDB --> JSONDB["data/arknet-db.json + data/backups/"]
    API --> FS["public/uploads/\nMedia de produtos e newsletter"]
    API --> SMTP["Nodemailer SMTP\nEmails e Newsletters CID"]
    API --> META["Meta WhatsApp Cloud API\n+ Motor Domingas Manuel"]
```

---

## 3. Instalação e ambiente

### 3.1 Requisitos
- **Node.js:** `20.x LTS` ou superior (`README.md`).
- **npm:** `10.x` ou superior (`README.md`).
- **Sistema Operativo:** Windows ou Linux (VPS HostGator em produção).

### 3.2 Instalação passo a passo
1. Clonar o repositório e entrar na pasta raiz do projecto.
2. Instalar as dependências:
   ```bash
   npm install
   ```
3. Criar o ficheiro `.env` (ou `.env.local`) a partir de `.env.example` e gerar o segredo de sessão:
   ```bash
   npm run generate-secrets
   ```
4. Gerar o cliente Prisma e sincronizar o esquema com a base de dados:
   ```bash
   npm run db:generate
   npm run db:push
   ```
5. *(Apenas em ambiente novo/demonstração)* Carregar dados iniciais a partir de `data/arknet-db.json`:
   ```bash
   npm run db:seed
   ```
6. Iniciar em desenvolvimento (porta `3001`):
   ```bash
   npm run dev
   ```
   *(No Windows podes também usar `iniciar.bat` ou `.\iniciar.ps1`.)*

### 3.3 Variáveis de ambiente
*(Apenas nomes e funções — nunca colocar valores reais neste documento.)*

| Variável | Obrigatória | Onde é usada | Função |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | Sim | `prisma/schema.prisma` | Caminho SQLite (`file:./dev.db`) ou URL de ligação PostgreSQL. |
| `AUTH_SECRET` | Sim (prod.) | `server-auth.ts`, `edge-auth.ts`, `ticket-service.ts`, `/api/health` | Segredo HMAC-SHA256 para assinar cookies/tokens e gerar hash de IP nos tickets. |
| `NEXT_PUBLIC_SITE_URL` | Sim (prod.) | `email-service.ts`, `notifications.ts`, `newsletter-template.ts`, `tickets/email-templates.ts` | URL pública da loja usada para links absolutos em emails e newsletters. |
| `SITE_URL` | Não | `email-service.ts`, `newsletter-template.ts`, `scripts/verify-tickets-module.mjs` | Alternativa de servidor caso `NEXT_PUBLIC_SITE_URL` não esteja definida. |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Não | `email/brand.ts`, `newsletter-template.ts` | Número oficial de WhatsApp da loja com indicativo internacional. |
| `SMTP_HOST` | Para emails | `email-service.ts`, `notifications.ts`, `/api/health` | Endereço do servidor SMTP. |
| `SMTP_PORT` | Para emails | `email-service.ts`, `notifications.ts` | Porta SMTP (`587` TLS ou `465` SSL). |
| `SMTP_SECURE` | Não | `email-service.ts`, `notifications.ts` | Define ligação SSL directa (`true`/`false`). |
| `SMTP_USER` | Para emails | `email-service.ts`, `notifications.ts`, `email/brand.ts`, `tickets/email-templates.ts` | Conta SMTP e fallback de destinatário administrativo/cancelamento. |
| `SMTP_PASS` | Para emails | `email-service.ts`, `notifications.ts` | Senha ou App Password da conta SMTP. |
| `SMTP_FROM` | Não | `email-service.ts`, `notifications.ts` | Nome e endereço remetente nos emails enviados. |
| `TICKETS_NOTIFY_EMAIL` | Não | `src/lib/tickets/email-templates.ts` | Email que recebe alertas de novas reclamações/pedidos de informação. |
| `WHATSAPP_PHONE_NUMBER_ID` | Para Meta API | `src/lib/whatsapp/meta-api.ts` | ID do número registado na Meta Cloud API. |
| `WHATSAPP_ACCESS_TOKEN` | Para Meta API | `src/lib/whatsapp/meta-api.ts` | Token Bearer da Meta Graph API (sem ele, o bot corre em modo simulado). |
| `WHATSAPP_API_VERSION` | Não | `src/lib/whatsapp/meta-api.ts` | Versão da Meta Graph API (omissão usa `v21.0`). |
| `WHATSAPP_VERIFY_TOKEN` | Para webhook | `src/app/api/whatsapp/webhook/route.ts` | Token de validação inicial do webhook da Meta. |
| `NODE_ENV` | Automática | `prisma.ts`, `server-auth.ts`, `edge-auth.ts`, `session/route.ts` | Activa modo `production` (cookies `Secure`, exigência estrita de `AUTH_SECRET`). |
| `HR_STORAGE_PATH`, `CRON_SECRET`, `HR_WHATSAPP_ENABLED`, `HR_ADMIN_INITIAL_PASSWORD`, `HR_TECH_INITIAL_PASSWORD`, `HR_EMPLOYEE_INITIAL_PASSWORD` | Não | `.env.example`, `.env` | Variáveis legadas do antigo módulo de RH já removido; sem uso no código actual da loja. |

### 3.4 Scripts do `package.json` e testes

| Comando | Acção executada |
| :--- | :--- |
| `npm run dev` | Inicia o servidor de desenvolvimento Next.js na porta `3001`. |
| `npm run dev:webpack` | Inicia o servidor de desenvolvimento na porta `3001` usando Webpack em vez de Turbopack. |
| `npm run build` | Compila a aplicação para produção na pasta `.next/`. |
| `npm run start` | Arranca o servidor de produção Next.js na porta `3001`. |
| `npm run export` | Executa `next build` e depois `scripts/clean-export.mjs` (legado para exportação estática `out/`). |
| `npm test` | Executa os 5 ficheiros de teste unitário em `tests/**/*.test.ts` via `tsx --test`. |
| `npm run generate-secrets` | Gera um novo `AUTH_SECRET` de 64 caracteres hexadecimais no `.env`. |
| `npm run db:generate` | Gera o cliente `@prisma/client`. |
| `npm run db:push` | Aplica o `prisma/schema.prisma` à base de dados configurada. |
| `npm run db:seed` | Executa `prisma/seed.ts` (apaga todos os dados existentes e repõe a partir de `data/arknet-db.json`). |
| `npm run db:studio` | Abre o Prisma Studio no browser para inspecção visual das tabelas. |

**Como correr os testes:**
```bash
npm test
```
Suites existentes em `tests/`: `auth.test.ts` (hashing `scrypt`, tokens e complexidade de senha), `pricing-and-cart.test.ts` (formatação Kz e cálculo de linhas), `products-customization.test.ts` (garantia, ficha técnica, caixa e aplicações), `recovery.test.ts` (código 6 dígitos, TTL e rate limit) e `whatsapp-and-branding.test.ts` (constantes J.Matos/ARKNET e mensagens).

---

## 4. Base de dados

### 4.1 Motores e persistência dupla
A camada de dados usa **Prisma ORM** (`prisma/schema.prisma` configurado para `sqlite` via `DATABASE_URL`) em conjunto com um ficheiro JSON local (`data/arknet-db.json`) mantido por `src/lib/server-db.ts`. Existe também o ficheiro `prisma/schema.postgres.prisma` com os mesmos modelos adaptados para `postgresql`.

### 4.2 Modelos da Loja e backoffice (`prisma/schema.prisma`)

*(Modelos exclusivamente institucionais da ARKNET no mesmo esquema — `Project`, `DailyActivity`, `Partner`, `Testimonial`, `Course`, `Job`, `JobApplication` — são partilhados na mesma base de dados.)*

| Modelo | Chave Primária | Campos Principais e Chaves Únicas | Relações |
| :--- | :--- | :--- | :--- |
| `AdminUser` | `id` (`cuid`) | `name`, `email` (`@unique`), `password?`, `passwordHash?`, `role`, `avatar?`, `status`, `createdAt`, `lastLogin?` | — |
| `Customer` | `id` (`cuid`) | `name`, `email` (`@unique`), `password?`, `passwordHash?`, `phone`, `company?`, `nif?`, `address?`, `city?`, `avatar?`, `status`, `notes?`, `createdAt`, `lastLogin?` | `orders`, `reservations`, `tickets` |
| `ProductCategory` | `id` (`cuid`) | `name` (`@unique`), `icon`, `description?`, `order`, `hideWhenEmpty` | `products` |
| `Product` | `id` (`cuid`) | `name`, `slug?` (`@unique`), `description`, `categoryId?`, `category`, `brand?`, `price?` (`null` = Sob Consulta), `image`, `images?`, `inStock`, `quantity`, `featured`, `sku?`, `baseSpecs?`, `warranty?`, `warrantyDetails?`, `technicalSpecs?`, `packageContents?`, `applications?`, `createdAt`, `updatedAt` | `categoryRef`, `variants`, `orderItems`, `reservations` |
| `ProductOption` | `id` (`cuid`) | `name` (`@unique`), `order` | `values` |
| `ProductOptionValue` | `id` (`cuid`) | `optionId`, `value`, `hex?`, `order`; `@@unique([optionId, value])` | `optionRef`, `variants` |
| `ProductVariant` | `id` (`cuid`) | `productId`, `sku` (`@unique`), `price?`, `stock`, `images?`, `specs?`, `active`, `order`, `createdAt`, `updatedAt` | `productRef`, `options`, `orderItems` |
| `ProductVariantOption` | `id` (`cuid`) | `variantId`, `optionValueId`; `@@unique([variantId, optionValueId])` | Liga `ProductVariant` e `ProductOptionValue` |
| `StoreOrder` | `id` (`cuid`) | `orderNumber` (`@unique`), `customerId?`, dados do cliente, `deliveryMethod?`, `paymentMethod?`, `total?`, `status`, `notes?`, `whatsappPhone?`, `botStatus?`, `receiptUrl?`, `receiptFilename?`, `receiptReceivedAt?`, `conversationHistory?`, `confirmedAt?`, `createdAt`, `updatedAt` | `customerRef`, `items` |
| `StoreOrderItem` | `id` (`cuid`) | `orderId`, `productId?`, `variantId?`, `productName`, `variantSku?`, `variantLabel?`, `price?`, `quantity`, `image?` | `orderRef` (Cascade), `productRef` (SetNull), `variantRef` (SetNull) |
| `ProductReservation` | `id` (`cuid`) | `reservationNumber` (`@unique`), `productId?`, `customerId?`, `productName`, `productImage?`, `productPrice?`, dados cliente, `quantity`, `notes?`, `status`, `createdAt`, `updatedAt` | `productRef` (SetNull), `customerRef` (SetNull) |
| `ServiceLead` | `id` (`cuid`) | `name`, `email`, `phone`, `service`, `message`, `status`, `notes?`, `source?`, `createdAt`, `updatedAt` | — |
| `NewsletterSubscriber` | `id` (`cuid`) | `email` (`@unique`), `status`, `subscribedAt` | — |
| `NewsletterCampaign` | `id` (`cuid`) | `subject`, `body`, `coverImage?`, `coverImageAlt?`, `offerBannerImage?`, `offerBannerAlt?`, `offerBannerLink?`, `featuredProducts?`, `recipientCount`, `successCount`, `failCount`, `status`, `sentBy?`, `sentAt?`, `createdAt`, `updatedAt` | — |
| `Event` & `EventRegistration` | `id` (`cuid`) | Gestão de eventos (`slug` único) e inscrições (`ticketCode?`, `status`) | `Event` 1:N `EventRegistration` |
| `CompanySetting` | `id` (`"global"`) | `companyName`, `tagline?`, `phones?`, `emails?`, `address?`, `city?`, `country?`, `whatsappChannelUrl?`, `whatsappNumber?`, `socialLinks?`, `institutionalText?`, `presentationLetter?`, `executiveTeam?`, `carouselSlides?`, `updatedAt` | — |
| `AuditActivity` | `id` (`cuid`) | `userId?`, `userName`, `action`, `target`, `targetId?`, `timestamp`, `details?` | — |
| `Ticket` | `id` (`cuid`) | `protocol` (`@unique`), `type`, `category`, `name`, `email`, `phone?`, `subject`, `message`, `orderNumber?`, `customerId?`, `status`, `priority`, `consentAccepted`, `consentAt`, `ipHash?`, `createdAt`, `updatedAt`, `resolvedAt?` | `customerRef`, `notes`, `replies` |
| `TicketNote` & `TicketReply` | `id` (`cuid`) | Notas internas (`adminId`, `content`) e respostas ao cliente (`channel`: `EMAIL`/`WHATSAPP`) | `ticketRef` (Cascade) |

### 4.3 Diagrama ER (Mermaid)

```mermaid
erDiagram
    ProductCategory ||--o{ Product : "contem"
    Product ||--o{ ProductVariant : "tem"
    ProductOption ||--o{ ProductOptionValue : "possui"
    ProductVariant ||--o{ ProductVariantOption : "associa"
    ProductOptionValue ||--o{ ProductVariantOption : "usado_em"

    Customer ||--o{ StoreOrder : "efectua"
    Customer ||--o{ ProductReservation : "faz"
    Customer ||--o{ Ticket : "abre"

    StoreOrder ||--o{ StoreOrderItem : "inclui"
    Product ||--o{ StoreOrderItem : "referenciado"
    ProductVariant ||--o{ StoreOrderItem : "variante"
    Product ||--o{ ProductReservation : "reservado"

    Ticket ||--o{ TicketNote : "regista"
    Ticket ||--o{ TicketReply : "recebe"
```

### 4.4 Migrações e seeds
- **Migrações:** O repositório inclui apenas `prisma/migrations/20261029120000_remove_hr_from_arknet_postgres.sql`, que removeu 32 tabelas antigas de RH em PostgreSQL. A evolução normal do esquema em desenvolvimento usa `npm run db:push`.
- **Seed (`prisma/seed.ts`):** Lê `data/arknet-db.json`, **apaga todas as tabelas** via `deleteMany()` e volta a inserir tudo. Não deve ser corrido sobre uma base de produção com encomendas ou clientes activos.

---

## 5. Autenticação e permissões

### 5.1 Fluxo de login e recuperação
1. **Entrada única (`/login` em `src/app/(store)/login/page.tsx`):**
   - `/admin/login`, `/cliente/login` e `/registo` redireccionam para `/login`.
   - Ao submeter o formulário, se o email terminar em `@arknet.ao`, `@arknet.co.ao` ou corresponder ao email de administração configurado no frontend, tenta autenticar como `admin` (`POST /api/auth/session` com `kind: 'admin'`).
   - Outros emails autenticam primeiro como `customer`, tentando fallback como `admin` caso falhe.
2. **Validação no servidor (`src/app/api/auth/session/route.ts`, `src/lib/server-auth.ts`):**
   - Consulta `prisma.adminUser` ou `prisma.customer` com fallback para `data/arknet-db.json`.
   - Verifica `status === 'active'` e valida a palavra-passe com `verifyStoredPassword` (`scryptSync` + `timingSafeEqual`; aceita formato legado em contas antigas e converte automaticamente para `$scrypt$...` no login).
   - Emite token HMAC-SHA256 guardado em cookie `HttpOnly`, `SameSite=lax` (`arknet_admin_token` ou `arknet_customer_token`) e devolve o token para `localStorage` nos contextos React (`src/lib/auth-context.tsx`, `src/lib/customer-auth-context.tsx`).
   - Duração da sessão: `7 dias` quando `rememberMe !== false`, ou `12 horas` caso contrário.
3. **Recuperação de palavra-passe (`src/app/api/auth/recovery/route.ts`):**
   - Envia código aleatório de 6 dígitos por email (guardado em hash SHA-256 com TTL de 15 minutos e limite de 5 envios / 5 tentativas), valida complexidade estrita (`validatePasswordStrength` em `src/lib/security-utils.ts`: mínimo 8 caracteres, maiúscula, minúscula, dígito e símbolo) e actualiza Prisma e `data/arknet-db.json`.

### 5.2 Quadro de permissões por perfil

| Funcionalidade / Área | Visitante | Cliente (`customer`) | Editor (`editor`) | Administrador (`admin`) |
| :--- | :---: | :---: | :---: | :---: |
| Navegar em `/loja`, `/loja/[id]`, `/loja/carrinho`, `/loja/favoritos` | Sim | Sim | Sim | Sim |
| Finalizar compra (`/loja/checkout`) | Não | Sim | Não | Não |
| Aceder a `/cliente/perfil` e `/api/customer/tickets` | Não | Sim | Não | Não |
| Submeter reclamação (`/reclamacoes` → `POST /api/tickets`) | Sim | Sim | Sim | Sim |
| Aceder ao painel `/admin/*` | Não | Não | Sim | Sim |
| Gerir produtos, categorias, encomendas, reservas, leads, newsletter, tickets | Não | Não | Sim | Sim |
| Restaurar backups no servidor (`POST /api/admin/backups/restore`) | Não | Não | Não | Sim |
| Menu Utilizadores (`/admin/utilizadores`) | Não | Não | Oculto na sidebar *(ver Secção 13)* | Sim |

---

## 6. Módulos da loja (frente do cliente)

*(Nota de partilha com a ARKNET: o mesmo repositório serve as páginas institucionais `/`, `/empresa`, `/servicos`, `/servicos/[slug]`, `/projetos`, `/projetos/[slug]`, `/eventos` e `/privacidade`, além de `robots.ts`, `sitemap.ts` e `not-found.tsx`, sob o tema base ARKNET.)*

### 6.1 Páginas da Loja, Cliente e Apoio

| Página | Ficheiros | Finalidade | O que o cliente vê | O que pode fazer |
| :--- | :--- | :--- | :--- | :--- |
| **Catálogo (`/loja`)** | `src/app/(store)/loja/page.tsx`, `src/app/(store)/loja/loja-client.tsx`, `src/app/(store)/loja/layout.tsx` | Montra principal da Loja J.Matos | Cabeçalho com pesquisa e mega-menu (`LojaHeader`), carrossel de banners (`HeroCarousel`), barra de confiança, carrossel de destaques, barra lateral de categorias e grelha de produtos (`ProductCard`) | Pesquisar por texto/SKU/marca, filtrar por categoria, ordenar por relevância ou preço, adicionar ao carrinho, guardar nos favoritos, abrir detalhe do produto |
| **Detalhe do Produto (`/loja/[id]`)** | `src/app/(store)/loja/[id]/page.tsx`, `src/app/(store)/loja/[id]/product-detail-client.tsx` | Ficha técnica e configuração do artigo | Galeria de imagens, marca, SKU, garantia, preço Kz, disponibilidade, selectores de variantes (cor com amostra hex, RAM, disco, etc.), tabs (Visão Geral, Ficha Técnica, O que vem na Caixa, Garantia, Envios) e relacionados | Seleccionar variante e quantidade, adicionar ao carrinho, ir directo para checkout, reservar produto sem stock (`ReserveProductModal`), abrir modal de cotação proforma, encomendar via WhatsApp, favoritar e partilhar link |
| **Carrinho (`/loja/carrinho`)** | `src/app/(store)/loja/carrinho/page.tsx`, `src/components/loja/loja-mini-cart.tsx` | Revisão dos itens seleccionados | Lista de artigos com variante, SKU, preço unitário, subtotal por linha, total geral e estado da sessão do cliente | Aumentar/diminuir quantidade, remover artigo, limpar carrinho, avançar para `/loja/checkout` (redirecciona para `/login` se não autenticado) |
| **Favoritos (`/loja/favoritos`)** | `src/app/(store)/loja/favoritos/page.tsx`, `src/app/(store)/loja/favoritos/favoritos-client.tsx` | Lista de produtos guardados | Grelha de `ProductCard` lida de `localStorage` (`arknet_wishlist_items_v1`) | Consultar produtos guardados, adicionar ao carrinho ou remover dos favoritos |
| **Checkout (`/loja/checkout`)** | `src/app/(store)/loja/checkout/page.tsx` | Registo formal da encomenda | Formulário pré-preenchido com dados do cliente autenticado, entrega, 4 métodos de pagamento, notas, resumo com IVA 14%; após envio, tela de sucesso com Proforma e dados bancários | Escolher entrega/pagamento, submeter encomenda (`create_order`), abrir WhatsApp com resumo pré-preenchido para envio do comprovativo, ir ao perfil |
| **Login / Registo (`/login`, `/registo`, `/cliente/login`, `/cliente/registo`)** | `src/app/(store)/login/page.tsx`, `registo/page.tsx`, `cliente/login/page.tsx`, `cliente/registo/page.tsx` | Autenticação, registo e recuperação | Formulário único com 3 separadores (`Entrar`, `Criar Conta`, `Recuperar Palavra-passe`) | Iniciar sessão, criar conta de cliente, recuperar palavra-passe em 3 passos (email → código 6 dígitos → nova senha) |
| **Perfil do Cliente (`/cliente/perfil`)** | `src/app/(store)/cliente/perfil/page.tsx`, `src/components/fatura-jmatos.tsx` | Portal privado pós-compra | 6 separadores: Perfil, Encomendas (com botão de Fatura Proforma/Comercial), Reclamações (`/api/customer/tickets`), Serviços, Eventos e Segurança | Editar dados cadastrais, alterar palavra-passe, visualizar/imprimir `FaturaJMatos`, enviar comprovativo por WhatsApp, acompanhar reclamações e terminar sessão |
| **Livro de Reclamações (`/reclamacoes`)** | `src/app/(store)/reclamacoes/page.tsx`, `src/app/(store)/reclamacoes/reclamacoes-client.tsx` | Submissão de reclamações e pedidos | Formulário com tipo (`RECLAMACAO`/`INFORMACAO`), categoria, assunto, mensagem (mín. 20 caracteres), nº encomenda e consentimento | Enviar pedido (`POST /api/tickets`), copiar código de protocolo gerado (`ARK-AAAA-NNNNNN`) |

### 6.2 Catálogo, variantes, preços, pesquisa e filtros
- **Campos do produto (`StoreProduct` em `src/lib/data-store.ts` e `Product` em `prisma/schema.prisma`):** nome, slug, SKU, marca, categoria, descrição, aplicações, garantia e detalhes de garantia, ficha técnica (`technicalSpecs`), conteúdo da embalagem (`packageContents`), preço base (`null` = Sob Consulta), quantidade em stock, flag `inStock`, flag `featured`, imagem principal, galeria de imagens, atributos (`options`) e variantes (`variants`).
- **Variantes e cores:** Cada variante tem `sku` único, preço opcional, stock próprio, fotos próprias e combinações de `ProductOptionValue`. A cor é mapeada para hexadecimal automaticamente via `guessColorHex` (`src/lib/color-utils.ts`).
- **Preços e moeda:** `formatProdutoPrice` (`src/lib/format-produto-price.ts`) formata valores positivos em Kwanzas (`Kz`). Valores `null` ou `<= 0` exibem **"Sob Consulta"**. Não existem preços promocionais ou descontos no modelo de dados actual.
- **Pesquisa, filtros e ordenação (`loja-client.tsx`):** A pesquisa filtra no browser por `name`, `description`, `brand`, `sku` e variantes. As categorias aplicam correspondência flexível (`isCategoryMatch`). A ordenação suporta `Relevância`, `Menor Preço` e `Maior Preço`. Não há paginação implementada na listagem.

### 6.3 Carrinho, checkout, pedidos e reservas
1. **Carrinho (`src/lib/cart.ts`):** Store Zustand persistida no `localStorage` sob a chave `arknet-cart`. Cada linha identifica-se por `${product.id}` ou `${product.id}_${variant.id}`.
2. **Checkout (`src/app/(store)/loja/checkout/page.tsx`):** Exige sessão de cliente (`customer`). Regista o pedido via `dataStore.addOrder` → `POST /api/db` (`action: 'create_order'`), que grava `StoreOrder` + `StoreOrderItem` no Prisma e em `data/arknet-db.json` e dispara `notifyNewOrder` por email.
3. **Pedidos sem stock / Reservas (`src/components/reserve-product-modal.tsx`):** Quando `inStock === false`, `quantity === 0` ou a variante está sem stock, a interface exibe o badge **"Em Trânsito"** e abre o modal de reserva (`POST /api/db` com `action: 'create_reservation'`), gravando `ProductReservation` com estado inicial `pendente`.

---

## 7. Painel de administração

O backoffice corre sob `/admin/*`, protegido por `src/middleware.ts` e `AdminLayoutWrapper` (`src/components/admin/admin-layout.tsx`). *(Nota de partilha com a ARKNET: os módulos de Leads, Projectos, Eventos, Testemunhos e Parceiros servem também conteúdos institucionais do portal ARKNET.)*

### 7.1 Os 19 módulos do painel `/admin`

| Módulo | Rota | O que gere | Permissão prevista |
| :--- | :--- | :--- | :--- |
| **Visão Geral** | `/admin` | Resumo de produtos, alertas de stock, encomendas novas, leads, reservas e procura de produtos em trânsito | `admin` / `editor` |
| **Relatórios & Analytics** | `/admin/relatorios` | Métricas por período, facturação, encomendas, modo documento executivo e exportação CSV (`analytics-utils.ts`) | `admin` / `editor` |
| **Produtos** | `/admin/produtos` | Catálogo, variantes, atributos, stock, ficha técnica, garantia e upload de imagens | `admin` / `editor` |
| **Categorias** | `/admin/categorias` | Criação, edição, ícones, ordenação e opção `hideWhenEmpty` | `admin` / `editor` |
| **Carrossel da Loja** | `/admin/carrossel` | Slides do banner principal de `/loja` (`settings.carouselSlides`) | `admin` / `editor` |
| **Pedidos e Cotações** | `/admin/pedidos` | Gestão de encomendas, alteração de estado, chat WhatsApp, comprovativos, Fatura `FaturaJMatos` e CSV | `admin` / `editor` |
| **Reservas** | `/admin/reservas` | Pedidos de reserva de equipamentos sem stock (`pendente`, `em_contacto`, `confirmada`, `notificado`, `cancelada`) | `admin` / `editor` |
| **Clientes** | `/admin/clientes` | Contas da loja (`Customer`), NIF, cidade e activação/desactivação | `admin` / `editor` |
| **Pedidos de Serviço** | `/admin/leads` | Cotações enviadas pelo site (`ServiceLead`: `novo`, `contactado`, `convertido`, `arquivado`) | `admin` / `editor` |
| **Reclamações & Apoio** | `/admin/reclamacoes` | Lista paginada, filtros e exportação CSV dos tickets do Livro de Reclamações | `admin` / `editor` |
| **Detalhe de Reclamação** | `/admin/reclamacoes/[id]` | Alteração de estado/prioridade, notas internas, resposta por Email/WhatsApp e anonimização | `admin` / `editor` |
| **Newsletter** | `/admin/newsletter` | Subscritores (importação em lote/CSV), compositor visual com 3 produtos/imagens CID e histórico | `admin` / `editor` |
| **Bot WhatsApp (Domingas)** | `/admin/whatsapp` | Regras, configuração e simulador interactivo local da assistente Domingas Manuel | `admin` / `editor` |
| **Projectos e Portfólio** | `/admin/projetos` | Casos de sucesso e actividades diárias (conteúdo institucional ARKNET) | `admin` / `editor` |
| **Eventos e Oficinas** | `/admin/eventos` | Eventos, inscrições e disparo de email de confirmação | `admin` / `editor` |
| **Testemunhos** | `/admin/testemunhos` | Depoimentos exibidos na página inicial | `admin` / `editor` |
| **Parceiros e Clientes** | `/admin/parceiros` | Logótipos, ordem e estado activo de parceiros | `admin` / `editor` |
| **Definições Gerais** | `/admin/definicoes` | Contactos, textos institucionais, equipa executiva e gestão/restauro de backups | `admin` / `editor` *(restauro exige `admin`)* |
| **Utilizadores** | `/admin/utilizadores` | Contas de `AdminUser` (criação, edição de perfil/estado, redefinição de senha e remoção) | `admin` na sidebar *(ver Limitações na Secção 13)* |

### 7.2 Tarefas administrativas mais comuns (passo a passo)

**A. Adicionar ou editar um produto com variantes (`/admin/produtos`)**
1. Aceder a `/admin/produtos` e clicar em **Novo Produto** (ou ícone de edição num produto existente).
2. Preencher nome, categoria, marca, SKU, preço base (ou deixar vazio para *Sob Consulta*), stock e descrição.
3. Carregar a imagem principal e galeria através do componente `ImageUpload` (envia para `POST /api/upload`).
4. Preencher garantia, ficha técnica, itens na caixa e aplicações recomendadas.
5. Na secção de opções/variantes, adicionar atributos (ex.: `Cor`, `RAM`, `Armazenamento`) e gerar/ajustar cada variante com SKU, preço e stock próprios.
6. Guardar para persistir em simultâneo via `POST /api/products` (ou `PUT /api/products/[id]`) no Prisma e em `data/arknet-db.json`.

**B. Validar pagamento e confirmar encomenda (`/admin/pedidos`)**
1. Abrir `/admin/pedidos` e seleccionar a encomenda pendente.
2. Conferir o separador **Comprovativo** ou **WhatsApp** após o cliente enviar a imagem/PDF.
3. Clicar no botão de confirmação de pagamento em 1 clique (`confirmOrderPayment` + `POST /api/whatsapp/send` com `isConfirmation: true`): o estado passa a `fechado`, `confirmedAt` é registado e a mensagem de confirmação é enviada ao cliente.
4. Clicar em **Ver / Imprimir Fatura** para abrir `FaturaJMatos`, que passa automaticamente de **Fatura Proforma (`FP`)** para **Fatura Comercial (`FT`)**.

**C. Gerir e responder a uma reclamação (`/admin/reclamacoes`)**
1. Abrir `/admin/reclamacoes` e clicar no protocolo pretendido (tickets em estado `NOVO` passam automaticamente para `EM_ANALISE` ao abrir).
2. Registar notas internas para a equipa se necessário (`POST /api/admin/tickets/[id]/notes`).
3. Escrever a resposta oficial no formulário de resposta e escolher canal Email (com cópia opcional para WhatsApp) via `POST /api/admin/tickets/[id]/reply`.

**D. Criar e enviar uma campanha de newsletter (`/admin/newsletter`)**
1. Verificar ou importar subscritores no separador **Subscritores**.
2. No separador **Compor**, definir assunto, rótulo de edição, corpo HTML, imagens (carregadas em `POST /api/upload/newsletter`) e seleccionar até 3 produtos em destaque.
3. Enviar primeiro um teste para um email interno (`testEmail`) antes de disparar para todos os subscritores activos (`POST /api/newsletter/send`, que aplica pausa de 1,5s entre emails).

**E. Criar ou restaurar backup (`/admin/definicoes`)**
1. Aceder a `/admin/definicoes` e abrir a secção de cópias de segurança.
2. Clicar em **Criar Backup Agora** (`POST /api/admin/backups`) para gravar um snapshot JSON em `data/backups/`, ou descarregar directamente (`/api/admin/backup`).
3. Para repor um snapshot do servidor, clicar em **Restaurar** na linha do backup pretendido (`POST /api/admin/backups/restore` — apenas contas com `role === 'admin'`).

---

## 8. WhatsApp e bot Domingas Manuel

### 8.1 Fluxo da conversa (`src/lib/whatsapp/state-machine.ts`, `domingas-engine.ts`)
Quando uma mensagem chega através do webhook oficial (`POST /api/whatsapp/webhook`) ou do simulador local (`POST /api/whatsapp/simulate`), `processIncomingWhatsAppMessage()` executa o fluxo seguinte:

```mermaid
flowchart TD
    IN["Mensagem recebida (Webhook Meta ou Simulador)"] --> SESS["sessionStore.getSession(telefone)\nTimeout: 4 horas em memória"]
    SESS --> FIND["Procurar pedido por:\n1) Regex #PED-AAAA-XXXX no texto\n2) Telefone do remetente\n3) activeOrderNumber na sessão"]
    FIND -->|"Pedido NÃO encontrado"| DOM["Motor Domingas Manuel\n(domingas-engine.ts)\nSaudação Luanda, catálogo, preços, horário"]
    FIND -->|"Pedido encontrado"| MEDIA{"Tem imagem ou PDF?"}
    MEDIA -->|"Sim"| REC["Grava comprovativo (receiptUrl)\nEstado -> receipt_received\nEnvia confirmação de recepção"]
    MEDIA -->|"Não"| START{"É mensagem inicial\nou pedido novo?"}
    START -->|"Sim e não fechado"| PAY["Envia Resumo do Pedido +\nInstruções de Pagamento\nEstado -> waiting_receipt"]
    START -->|"Não"| CLOSE{"Pedido fechado\nou saudação simples?"}
    CLOSE -->|"Sim"| ACK["Confirma recepção ou informa pedido confirmado"]
    CLOSE -->|"Não (dúvida/alteração)"| HUM["Escala para operador humano\nEstado -> needs_human"]
```

### 8.2 Integração com a Meta Cloud API (`src/lib/whatsapp/meta-api.ts`)
- **Envio real:** Quando `WHATSAPP_PHONE_NUMBER_ID` e `WHATSAPP_ACCESS_TOKEN` estão definidos no ambiente, envia requisições `POST` para `https://graph.facebook.com/<WHATSAPP_API_VERSION>/.../messages` (texto, imagem ou documento PDF). Para media recebida no webhook, obtém a URL via `getMetaMediaUrl()`.
- **Modo simulado:** Se faltar qualquer uma das duas variáveis, não falha — regista o envio no log do servidor (`[WHATSAPP MOCK SEND]`) e devolve sucesso simulado (`mock-msg-...`).
- **Botões directos `wa.me`:** Independentemente da Meta API, vários pontos da loja (produto, checkout, reserva, perfil e admin) constroem hiperligações `https://wa.me/...` usando o número configurado para abrir conversa directa no WhatsApp do cliente.

### 8.3 Mensagens e regras de funcionamento (`templates.ts`, `domingas-engine.ts`, `session-store.ts`)
- **Tratamento e horário:** `getAngolaGreeting()` adapta *Bom dia / Boa tarde / Boa noite* e `isWithinWorkingHours()` verifica atendimento comercial de segunda a sábado das 08h às 17h (Domingo fechado).
- **Extracção de nome e memória:** `domingas-engine.ts` evita falsos positivos com `FORBIDDEN_NAME_WORDS` e guarda `clientName`, `clientTitle`, `activeOrderNumber` e até 30 mensagens por sessão durante 4 horas em memória (`WhatsAppSessionStore`).
- **Templates oficiais (`src/lib/whatsapp/templates.ts`):**
  1. Resumo do pedido (`getOrderSummaryMessage`).
  2. Instruções de pagamento MCX Express e transferência bancária (`getPaymentInstructionsMessage`).
  3. Confirmação de recepção do comprovativo + aviso antifraude (`getReceiptReceivedMessage`).
  4. Confirmação final de pagamento + prazo logístico 24h–48h úteis (`getOrderConfirmedMessage`).
  5. Escalamento para operador humano (`getEscalateToHumanMessage`) e pedido não encontrado (`getOrderNotFoundMessage`).

---

## 9. API

Todos os endpoints residem em `src/app/api/`. O middleware `src/middleware.ts` intercepta previamente `/api/admin/*` e `/api/upload` exigindo token administrativo válido.

| Método(s) | Rota | Parâmetros / Corpo | Resposta de Sucesso | Erros Possíveis | Autenticação Exigida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | — | `200` `{ status, uptimeSeconds, services }` | `503` se Prisma e JSON falharem | Nenhuma (público) |
| `GET`, `POST`, `DELETE` | `/api/auth/session` | `POST`: `action` (`login`, `register`, `change-password`), `email`, `password`, dados cliente | `200` `{ authenticated/success, kind, token, user }` + cookie `HttpOnly` | `400`, `401`, `409`, `429`, `500` | `GET`/`change-password`: Sessão; `login`/`register`: Público |
| `POST` | `/api/auth/recovery` | `action` (`send`, `verify`, `reset`), `email`, `code`, `password` | `200` `{ success, message }` | `400`, `429`, `503`, `500` | Nenhuma (público) |
| `GET`, `POST` | `/api/db` | `POST`: `action` público (`create_order`, `create_lead`, `create_reservation`, `subscribe_newsletter`, `register_event`, `register_customer`, `create_application`) ou `reset` / payload completo | `GET`: `{ success, db }` (sanitizado para público); `POST`: `200`/`201` | `400`, `401`, `409`, `429`, `500` | `GET`: opcional; `POST`: público nas 7 acções granulares, `admin`/`editor` nas restantes |
| `GET`, `POST` | `/api/products` | `POST`: `StoreProduct` (`name` obrigatório) | `200` lista produtos / `201` produto criado | `400`, `401`, `500` | `GET`: Público; `POST`: `admin`/`editor` |
| `GET`, `PUT`, `DELETE` | `/api/products/[id]` | Path `id`; `PUT`: campos do produto | `200` produto ou confirmação | `400`, `401`, `404`, `500` | `GET`: Público; `PUT`/`DELETE`: `admin`/`editor` |
| `GET`, `POST` | `/api/products/recover` | `POST`: `{ files?: string[] }` | `200` fotos órfãs ou produtos criados | `401`, `404`, `500` | `POST`: `admin`/`editor`; `GET`: **sem auth** *(Secção 13)* |
| `GET`, `PATCH`, `DELETE` | `/api/reservations/[id]` | Path `id`; `PATCH`: campos a actualizar | `200` reserva ou confirmação | `400`, `401`, `404`, `500` | `PATCH`/`DELETE`: `admin`/`editor`; `GET`: **sem auth** *(Secção 13)* |
| `DELETE` | `/api/admin/orders/[id]` | Path `id` | `200` `{ success: true }` | `401`, `403`, `404`, `500` | `admin`/`editor` + middleware |
| `POST` | `/api/tickets` | JSON `publicTicketSubmissionSchema` (Zod) | `201` `{ success: true, protocol }` | `400`, `429`, `500` | Nenhuma (público c/ rate limit e honeypot; associa cliente se tiver cookie) |
| `GET` | `/api/customer/tickets` | Cookie `arknet_customer_token` | `200` lista de tickets e respostas | `401`, `500` | Cliente (`role === 'customer'`) |
| `GET` | `/api/admin/tickets` | Query: `type`, `status`, `category`, `priority`, `q`, `startDate`, `endDate`, `page`, `limit` | `200` lista paginada + estatísticas | `401`, `403`, `500` | `admin`/`editor` + middleware |
| `GET`, `PATCH`, `DELETE` | `/api/admin/tickets/[id]` | Path `id`; `PATCH`: `{ status, priority }`; `DELETE`: `?anonymize=true` | `200` ticket actualizado ou eliminado/anonimizado | `400`, `401`, `403`, `404`, `500` | `admin`/`editor` + middleware |
| `POST` | `/api/admin/tickets/[id]/notes` | Path `id`; `{ content }` | `201` nota interna | `400`, `401`, `403`, `500` | `admin`/`editor` + middleware |
| `POST` | `/api/admin/tickets/[id]/reply` | Path `id`; `{ content, channel, sendWhatsAppCopy }` | `201` resposta + flags de envio | `400`, `401`, `403`, `500` | `admin`/`editor` + middleware |
| `GET` | `/api/admin/tickets/export` | Mesmos filtros de pesquisa | `200` ficheiro `text/csv` (UTF-8 BOM) | `401`, `403`, `500` | `admin`/`editor` + middleware |
| `POST` | `/api/events/confirm-registration` | Dados do participante e evento | `200` resultado do envio SMTP | `400`, `500` | **Sem auth no handler** *(Secção 13)* |
| `POST` | `/api/newsletter/subscribe` | `{ email }` | `200` subscritor activado | `400`, `429`, `500` | Público (rate limit 5/min) |
| `GET`, `POST`, `PATCH`, `DELETE` | `/api/newsletter/subscribers` | `POST`: `email`/`emails[]`; `PATCH`: `{ id, status }`; `DELETE`: `?id=` | `200` lista/resultado | `400`, `401`, `500` | `PATCH`/`DELETE`: `admin`/`editor`; `GET`/`POST`: **sem auth** *(Secção 13)* |
| `POST`, `GET` | `/api/newsletter/send` | `POST`: assunto, `htmlBody`, banners, `featuredProducts`, `testEmail` | `200` campanha + estatísticas / histórico | `400`, `401`, `500` | `admin`/`editor` |
| `POST`, `GET` | `/api/upload` | `POST`: `FormData` (`file`) ou JSON Base64 (`dataUrl`, `filename`) | `200` `{ url, fileName, size }` ou lista media | `400`, `401`, `403`, `500` | Middleware (`admin`/`editor`) |
| `POST` | `/api/upload/newsletter` | `FormData` (`file`, `slot`), máx 2 MB, JPEG/PNG/WebP | `200` `{ url, relativeUrl, width, height }` | `400`, `401`, `500` | `admin`/`editor` |
| `GET` | `/api/admin/backup` | — | `200` download JSON integral | `401`, `403`, `500` | `admin`/`editor` + middleware |
| `GET`, `POST`, `DELETE` | `/api/admin/backups` | `POST`: `{ trigger }`; `DELETE`: `?filename=` | `200` lista, criação ou remoção em `data/backups/` | `400`, `401`, `403`, `404`, `500` | `admin`/`editor` + middleware |
| `GET`, `POST` | `/api/admin/backups/config` | `POST`: `{ enabled, frequency, maxBackups, autoClean }` | `200` configuração em `data/backup-config.json` | `401`, `403`, `500` | `admin`/`editor` + middleware |
| `GET` | `/api/admin/backups/download/[filename]` | Path `filename` | `200` download do ficheiro JSON | `401`, `403`, `404`, `500` | `admin`/`editor` + middleware |
| `POST` | `/api/admin/backups/restore` | `{ filename }` | `200` estatísticas do restauro | `400`, `401`, `403`, `500` | **Apenas `role === 'admin'`** + middleware |
| `GET`, `POST` | `/api/whatsapp/webhook` | `GET`: parâmetros `hub.*`; `POST`: payload Meta Cloud API | `GET`: challenge; `POST`: `{ status: 'success' }` | `403`, `500` | `GET`: `WHATSAPP_VERIFY_TOKEN`; `POST`: **sem assinatura** *(Secção 13)* |
| `POST` | `/api/whatsapp/send` | `{ orderId, text, agentName, isConfirmation }` | `200` `{ success, order }` | `400`, `401`, `403`, `404`, `500` | `admin`/`editor` |
| `POST` | `/api/whatsapp/simulate` | `{ senderPhone, senderName, text, media, orderNumber }` | `200` `{ success, result, order }` | `500` | **Sem auth no handler** *(Secção 13)* |

---

## 10. Integrações externas

| Serviço / Tecnologia | O que faz | Onde é chamado | Variáveis utilizadas |
| :--- | :--- | :--- | :--- |
| **Meta WhatsApp Cloud API** | Envio e recepção de mensagens de texto, imagens e PDFs com o bot Domingas Manuel. Sem tokens configurados, funciona em modo mock no terminal. | `src/lib/whatsapp/meta-api.ts`, `state-machine.ts`, `/api/whatsapp/webhook`, `/api/whatsapp/send`, `ticket-service.ts` | `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_API_VERSION`, `WHATSAPP_VERIFY_TOKEN` |
| **Links directos `wa.me`** | Abre conversa WhatsApp no dispositivo do cliente com resumo do produto, reserva ou encomenda pré-preenchido. | `product-detail-client.tsx`, `checkout/page.tsx`, `cliente/perfil/page.tsx`, `reserve-product-modal.tsx`, `loja-header.tsx`, `admin/pedidos`, `admin/leads`, `admin/reservas` | `NEXT_PUBLIC_WHATSAPP_NUMBER` (e fallback interno) |
| **Servidor SMTP (Nodemailer)** | Envia códigos de recuperação de senha, confirmações de encomenda/lead (`notifications.ts`), confirmações de eventos, respostas de tickets (`tickets/email-templates.ts`) e campanhas de newsletter com imagens CID (`email-service.ts`). Sem SMTP definido, tenta criar conta de teste **Ethereal**. | `src/lib/email-service.ts`, `src/lib/notifications.ts`, `src/lib/tickets/email-templates.ts` | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `TICKETS_NOTIFY_EMAIL`, `NEXT_PUBLIC_SITE_URL`, `SITE_URL` |
| **Google Fonts (`Inter`)** | Descarrega e empacota a tipografia `Inter` via `next/font/google` durante o build/execução. | `src/app/(store)/layout.tsx` | Nenhuma |
| **Armazenamento de ficheiros** | Não usa cloud externa (S3/Cloudinary); grava todos os ficheiros enviados em disco local (`public/uploads/`). | `src/app/api/upload/route.ts`, `src/app/api/upload/newsletter/route.ts` | Nenhuma |
| **Pagamentos e Analytics** | **Sem integrações externas:** pagamentos são conferidos manualmente por transferência/MCX/TPA e os relatórios de `/admin/relatorios` calculam métricas localmente (`src/lib/analytics-utils.ts`). | `checkout/page.tsx`, `fatura-jmatos.tsx`, `analytics-utils.ts` | Nenhuma |

---

## 11. Deploy e operação

### 11.1 Alojamento e servidor web
- **Alojamento em produção:** VPS HostGator (**detalhes do servidor, sistema operativo, gestor de processos e configuração de proxy reverso: A CONFIRMAR**).
- No repositório não existem ficheiros `Dockerfile`, `ecosystem.config.js` (PM2) nem ficheiros de configuração Nginx/Apache. O `README.md` descreve o arranque padrão com Node.js 20 LTS, `pm2 start npm --name "arknet-portal" -- start` e reverse proxy (Nginx/Caddy/IIS) com SSL.
- A porta configurada nos scripts `dev` e `start` do `package.json` é a **`3001`** (`next dev -p 3001` / `next start -p 3001`). A porta final exposta atrás do proxy na VPS é **A CONFIRMAR**.

### 11.2 Processo de publicação (Deploy)
- O workflow `.github/workflows/main.yml` corre no push para a branch `main`, executa `npm install` e `npm run build`, e tenta publicar a pasta `out/` por FTP (`SamKirkland/FTP-Deploy-Action@v4.3.4`).
- No entanto, `next.config.ts` não activa `output: 'export'`, pelo que `npm run build` gera `.next/` (modo servidor Node SSR + APIs + Prisma) e não `out/`. Os ficheiros estáticos em `out/` (como `out/.htaccess`) pertencem a exportações antigas.
- **Fluxo efectivo usado para actualizar e reiniciar a aplicação Node na VPS HostGator:** **A CONFIRMAR**.

### 11.3 Domínios e SSL
- **Domínios identificados:**
  - `arknet.co.ao` / `www.arknet.co.ao` — definido em `src/app/(store)/layout.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`, `.env.example` e `.env.local`.
  - `loja.jmatostecnologias.net` — domínio de produção usado no acesso à loja (e referido em registos de cliente em `data/arknet-db.json`).
- **Relação entre os dois domínios** (se apontam para a mesma instância Node/BD ou para servidores independentes) e **configuração dos certificados SSL**: **A CONFIRMAR**.

### 11.4 Email e Base de dados em produção
- **Email:** Enviado por SMTP via Nodemailer (`src/lib/email-service.ts` e `src/lib/notifications.ts`) com base nas variáveis `SMTP_*`. Conta SMTP oficial de produção e entregabilidade (SPF/DKIM/DMARC): **A CONFIRMAR**.
- **Base de dados em produção:** O esquema activo (`prisma/schema.prisma`) usa SQLite (`file:./dev.db`); existe também `prisma/schema.postgres.prisma` para PostgreSQL. Qual dos dois motores está em uso na VPS HostGator: **A CONFIRMAR**.

### 11.5 Backups e logs
- **Backups na aplicação (`src/lib/backup-service.ts`, `data/backup-config.json`):**
  - Gravados em `data/backups/` em formato JSON.
  - A configuração padrão prevê execução diária (`daily`), retenção máxima de **15 ficheiros** e limpeza automática (`autoClean: true`).
  - A verificação automática (`checkAndRunScheduledBackup()`) é accionada quando um utilizador abre o painel de backups ou chama `GET /api/admin/backups`.
  - Download integral imediato disponível em `GET /api/admin/backup`.
- **Backup por CLI (`scripts/backup-db.mjs`):** Copia `data/arknet-db.json` e `prisma/dev.db` para a pasta `backups/`.
- **Política de cópia externa fora da VPS** (para outro servidor/cloud): **A CONFIRMAR**.
- **Logs:**
  - Acções de auditoria (como envio de newsletters e alterações administrativas via `dataStore`) ficam em `AuditActivity` (Prisma) e `db.activities` (JSON).
  - Erros de API, códigos de recuperação em debug e simulações WhatsApp vão para `stdout`/`stderr` do Node (`console.log` / `console.error`). Caminho dos ficheiros de log na VPS (ex.: PM2): **A CONFIRMAR**.

### 11.6 Como recuperar o catálogo em caso de perda
1. **Via painel `/admin/definicoes` (método recomendado):**
   - Abrir `/admin/definicoes` autenticado como `admin`.
   - Na lista de backups do servidor, escolher o snapshot mais recente íntegro e clicar em **Restaurar** (`POST /api/admin/backups/restore`).
   - Em alternativa, importar um ficheiro `.json` exportado manualmente através da ferramenta de importação em `/admin/definicoes`.
2. **A partir das imagens órfãs em `public/uploads/`:**
   - Caso as fotos continuem no disco (`public/uploads/`) mas os registos dos produtos tenham sido perdidos:
     - Via API: chamar `POST /api/products/recover` autenticado como administrador/editor.
     - Via terminal do servidor: executar `node scripts/recover-products.mjs`.
   - O sistema cria produtos rascunho ligados às imagens órfãs e infere a categoria a partir do nome do ficheiro.
3. **A partir de cópia de segurança em `backups/` ou `data/backups/`:**
   - Parar a aplicação, restaurar os ficheiros `data/arknet-db.json` e `prisma/dev.db` e reiniciar o servidor. *(Se usar `npm run db:seed`, confirmar primeiro que `data/arknet-db.json` contém todos os dados actuais, pois o seed apaga todas as tabelas antes de reinserir.)*

---

## 12. Interface e design system

### 12.1 Paleta de cores e tokens CSS (`src/app/main.css`)
A loja aplica a classe `.tema-jmatos` no wrapper `src/app/(store)/loja/layout.tsx`, sobrepondo os tokens base do portal ARKNET:

| Token | Tema Loja J.Matos (`.tema-jmatos`) | Tema Base Partilhado ARKNET (`:root`) | Utilização |
| :--- | :--- | :--- | :--- |
| `--cor-primaria` / `--color-primary` | `#1E78C2` (Azul J.Matos) | `#1F62B8` (Azul ARKNET) | Botões principais, links activos, badges e cabeçalhos |
| `--cor-destaque` / `--color-secondary` | `#F7941D` (Laranja J.Matos) | `#E30613` (Vermelho ARKNET) | Botões de compra, checkout e badges de destaque |
| `--cor-destaque-texto` | `#0f172a` (escuro — regra WCAG AA) | `#ffffff` (branco) | Texto e ícones SVG sobre fundos laranja/destaque |
| `--color-background` | `#f5f7fa` | `#f5f7fa` | Fundo geral das páginas |
| `--color-foreground` | `#0f172a` | `#0f172a` | Texto principal |
| `--radius` | `0.75rem` | `0.75rem` | Arredondamento base |

### 12.2 Tipografia e componentes
- **Fonte:** `Inter` carregada via `next/font/google` (`src/app/(store)/layout.tsx`), aplicada com fallback `system-ui, -apple-system, sans-serif` em `src/app/main.css`. Valores numéricos e preços usam `tabular-nums` e `font-mono` em SKUs e tabelas financeiras.
- **Componentes principais da loja:**
  - Navegação e estrutura: `LojaHeader`, `LojaMegaMenu`, `LojaMobileDrawer`, `LojaCategoryCarousel`, `LojaMiniCart`, `LojaFooter` (`src/components/loja/`).
  - Produto e compra: `ProductCard` (`src/components/product-card.tsx`), `ReserveProductModal` (`src/components/reserve-product-modal.tsx`), `FaturaJMatos` (`src/components/fatura-jmatos.tsx`).
  - Backoffice e UI base: `AdminLayoutWrapper`, `AdminSidebar`, `AdminHeader`, `ImageUpload`, `NewsletterImageSlot`, `ConfirmModal`, `ExportButton`, `StatCard`, `WhatsAppSimulatorModal` (`src/components/admin/`); `Button` e `Sheet` (`src/components/ui/`).

### 12.3 Responsividade e estados da interface
- **Responsividade:** Layout mobile-first em Tailwind CSS v4 (`min-[420px]`, `sm`, `md`, `lg`, `xl`), viewport configurada em `src/app/(store)/layout.tsx` (`width=device-width, initialScale=1, maximumScale=5`), alvos tácteis mínimos de `44px` (`min-h-[44px] min-w-[44px]`) e inputs com `text-base lg:text-sm` para evitar zoom automático no iOS. Regras `@media print` em `src/app/main.css` formatam faturas e relatórios para impressão A4.
- **Estados:**
  - **Carregamento:** Indicadores `Loader2 animate-spin` e `Suspense` no `LojaLayout`, `/login`, `/loja/checkout`, `/cliente/perfil` e `/admin`.
  - **Erro e bloqueio:** Mensagens em linha nos formulários, ecrãs de bloqueio para checkout sem login ou acesso sem permissão e página `src/app/(store)/not-found.tsx` para rotas inexistentes.
  - **Vazio:** Vistas próprias com botão de acção quando carrinho, favoritos ou resultados de pesquisa estão vazios.
  - **Notificações visuais:** Sistema de toasts (`ToastProvider` em `src/lib/toast-context.tsx`) para acções de carrinho, favoritos e gravações no admin.

---

## 13. Segurança

### 13.1 Protecções existentes
- **Cabeçalhos HTTP (`src/middleware.ts`):** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restritiva, `Strict-Transport-Security` (1 ano) e `Content-Security-Policy` aplicados globalmente.
- **Criptografia de palavras-passe e sessões (`src/lib/server-auth.ts`, `src/lib/edge-auth.ts`):**
  - Hashes com `scryptSync` (salt aleatório de 16 bytes, chave derivada de 64 bytes) e comparação com `timingSafeEqual`.
  - Tokens assinados com HMAC-SHA256 usando `AUTH_SECRET` (exigido em produção) e armazenados em cookies `HttpOnly` e `SameSite=lax`.
- **Protecção anti-abuso e validação de uploads:**
  - Rate limit no login (`5` tentativas / `15 min`), recuperação (`5` envios / `5` tentativas), tickets (`1/min` e `5/hora` + honeypot `website_url_hp`), newsletter (`5/min`), criação de encomenda (`10/min`) e leads (`5/min`).
  - Validação `zod` e sanitização HTML nos tickets (`src/lib/tickets/schemas.ts`, `ticket-service.ts`).
  - Bloqueio de extensões executáveis em `/api/upload` e verificação estrita de **magic bytes** + reprocessamento `sharp` em `/api/upload/newsletter`.

### 13.2 Limitações conhecidas

| Ponto | Estado actual no código | Impacto | Correcção recomendada |
| :--- | :--- | :--- | :--- |
| **1. Endpoints sensíveis sem autenticação** | `GET`/`POST /api/newsletter/subscribers` definem `getAdminPayload` mas não o chamam; `POST /api/whatsapp/simulate`, `POST /api/events/confirm-registration`, `GET /api/products/recover` e `GET /api/reservations/[id]` não verificam sessão administrativa. | Exposição de emails de subscritores e dados de reservas; disparo arbitrário de emails via `/api/events/confirm-registration` e manipulação do simulador WhatsApp. | Exigir `getAdminPayload` / `requireAdminAuth` em todos estes handlers antes de processar qualquer acção. |
| **2. Webhook WhatsApp sem validação de assinatura** | `POST /api/whatsapp/webhook` processa mensagens sem verificar `x-hub-signature-256`; `VERIFY_TOKEN` tem fallback literal no código. | Terceiros podem forjar payloads de webhook simulando comprovativos ou mensagens de clientes. | Validar assinatura HMAC `x-hub-signature-256` com o App Secret da Meta e remover o fallback literal do token. |
| **3. Controlo de acesso fraco para o perfil `editor`** | `src/app/(store)/admin/layout.tsx` não passa `requireAdmin` para `AdminLayoutWrapper`; `AdminSidebar` apenas esconde o link de `/admin/utilizadores`. Além disso, `POST /api/db` aceita `editor` para sincronizar toda a BD e não sincroniza/encripta `users` no `prisma.adminUser`. | Um `editor` pode aceder por URL directa a `/admin/utilizadores`, e alterações de utilizadores no painel não ficam imediatamente consistentes no Prisma. | Aplicar `requireAdmin` na página `/admin/utilizadores`, restringir alterações de utilizadores e definições críticas a `role === 'admin'` no backend e criar endpoint dedicado para CRUD de `AdminUser` com `hashPassword`. |
| **4. Registo de clientes com validação inconsistente** | `/cliente/registo` aceita 6 caracteres no frontend, enquanto `POST /api/auth/session` exige complexidade de 8+ caracteres; além disso, `POST /api/db` (`action: 'register_customer'`) aceita registo sem `validatePasswordStrength` nem `hashPassword` obrigatório. | Erro confuso na página `/cliente/registo` e possível bypass de complexidade de senha via `/api/db`. | Unificar registo apenas através de `/api/auth/session` e aplicar `validatePasswordStrength` no `/cliente/registo`. |
| **5. Dados bancários de teste e divergentes** | `src/lib/fatura-config.ts`, `src/app/(store)/loja/checkout/page.tsx` e `src/lib/whatsapp/templates.ts` contêm IBANs de exemplo/teste e misturam titular J.Matos com ARKNET e Atlântico vs BIC. | Clientes podem receber coordenadas bancárias de teste ou com titular trocado na Proforma e no WhatsApp. | Centralizar os IBANs e titular oficiais num único módulo ou `CompanySetting` e substituir os dados fictícios pelos reais antes de facturar. |
| **6. Divergência de deploy (`main.yml` vs `next.config.ts`)** | `.github/workflows/main.yml` envia `out/` via FTP, mas `next.config.ts` não tem `output: 'export'` e a app depende de servidor Node para APIs e Prisma. | Risco de publicar versão desactualizada ou quebrar rotas `/api/*` se alguém depender apenas do deploy FTP de `out/`. | Alinhar o CI/CD para fazer build e deploy SSR na VPS HostGator (ou documentar o fluxo real após confirmação). |
| **7. Segredos, base de dados e scripts no Git** | `scripts/update-admin-credentials.mjs`, `prisma/schema.postgres.prisma`, `data/arknet-db.json` e `prisma/dev.db` estão versionados no repositório Git. | Exposição da senha do script, URL PostgreSQL padrão e cópia histórica de dados de clientes/encomendas no histórico Git. | Remover credenciais de scripts, usar `env("DATABASE_URL")` em `schema.postgres.prisma`, retirar BDs com dados reais do controlo de versões e rodar senhas após limpeza. |
| **8. Protecções parciais / em memória** | `notifications.ts` define `tls: { rejectUnauthorized: false }`; CSP em `middleware.ts` permite `'unsafe-inline'` e `'unsafe-eval'`; rate limit e `WhatsAppSessionStore` vivem em memória; `localStorage` guarda cópias de tokens; `/cliente/perfil` lista sessões simuladas; SSR de `/loja/[id]` lê `INITIAL_DB` em vez de Prisma; falta paginação em `/loja`. | Perda de estado de rate limit/bot ao reiniciar servidor; menor precisão de SEO para produtos novos; risco acrescido em caso de XSS. | Activar verificação TLS no SMTP, mover rate limit/sessões para armazenamento persistente se escalar, ler produtos/projectos do Prisma no SSR e implementar paginação em `/loja`. |

---

## 14. Manutenção e resolução de problemas

### 14.1 Tarefas de rotina
- **Diária:** Verificar encomendas novas em `/admin/pedidos`, reservas pendentes em `/admin/reservas` e novos tickets em `/admin/reclamacoes`.
- **Semanal:** Confirmar em `/admin/definicoes` que os backups automáticos em `data/backups/` estão a ser gerados e descarregar uma cópia externa de segurança.
- **Mensal:** Verificar integridade da BD (`GET /api/health`), limpar imagens órfãs antigas em `public/uploads/` (com precaução) e rever utilizadores administrativos activos em `/admin/utilizadores`.

### 14.2 Problemas frequentes e como resolver

| Sintoma | Causa provável | Como resolver |
| :--- | :--- | :--- |
| **"Email ou palavra-passe inválidos" ao entrar em produção** | A base de dados do servidor de produção ainda tem o email/hash antigo (ex.: `admin@arknet.co.ao` ou senha anterior), distinto do `prisma/dev.db` local. | Testar recuperação em `/login?tab=recuperar` se o SMTP estiver activo, ou actualizar apenas o registo `AdminUser` directamente na BD do servidor (sem correr `db:seed`). |
| **Login admin redirecciona sempre para `/login` em `next start` local** | `npm run start` corre com `NODE_ENV=production` e define cookie `Secure`, que browsers não guardam em `http://localhost` (sem HTTPS). | Usar `npm run dev` em ambiente HTTP local, ou servir atrás de HTTPS em produção. |
| **Alteração de utilizador em `/admin/utilizadores` não funciona no login** | `POST /api/db` grava alterações em `data/arknet-db.json` sem sincronizar `AdminUser` nem gerar hash `scrypt` no Prisma. | Usar o fluxo de recuperação `/login?tab=recuperar` ou `POST /api/auth/session` (`change-password`), ou actualizar o hash no Prisma. |
| **Emails não chegam (modo Ethereal/simulado)** | Faltam `SMTP_HOST`, `SMTP_USER` ou `SMTP_PASS` no `.env` do servidor. | Configurar as variáveis SMTP reais no servidor, reiniciar o processo e verificar `services.smtp.isConfigured` em `GET /api/health`. |
| **Erro ao executar `npm run build` em servidor sem internet** | `next/font/google` descarrega a fonte `Inter` durante o build. | Garantir acesso HTTPS de saída no servidor durante `npm run build`. |
| **Produtos desaparecem após correr `npm run db:seed`** | `prisma/seed.ts` executa `deleteMany()` em todas as tabelas antes de importar `data/arknet-db.json`. | Nunca correr `db:seed` em produção. Restaurar o último backup via `/admin/definicoes` ou `data/backups/`. |

### 14.3 Checklist de publicação

**Antes de publicar:**
1. Correr `npm test` e confirmar que todas as suites passam (`25/25`).
2. Correr `npx tsc --noEmit` e `npm run build` sem erros.
3. Confirmar que `.env` de produção não foi sobrescrito e contém `AUTH_SECRET`, `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL` e `SMTP_*`.
4. Garantir cópia de segurança recente da base de dados de produção (`data/arknet-db.json` e `prisma/dev.db` ou dump PostgreSQL) e de `public/uploads/`.

**Depois de publicar:**
1. Aceder a `/api/health` e confirmar `status: "healthy"`, `prisma.status: "healthy"`, `auth.hasSecretConfigured: true` e `smtp.isConfigured: true`.
2. Abrir `/loja` e um produto `/loja/[id]` para verificar carregamento de imagens e variantes.
3. Testar login em `/login` (conta de cliente e conta admin).
4. Confirmar que `/admin/pedidos` e `/admin/produtos` carregam dados sem erros no log do servidor.

---

## 15. Pontos a confirmar

| Tema | O que está no código | Pergunta exacta a responder (**A CONFIRMAR**) |
| :--- | :--- | :--- |
| **Infra-estrutura VPS HostGator** | Sem ficheiros Nginx, Apache ou PM2 no repositório; `package.json` usa porta `3001`, `README.md` cita `3000`. | Qual é o SO da VPS HostGator, que proxy reverso está configurado (Nginx/Apache), em que porta corre o Node/PM2 e onde ficam os logs? |
| **Deploy efectivo** | `.github/workflows/main.yml` envia `out/` por FTP, mas `next.config.ts` corre em modo SSR/API. | O deploy actual para produção é feito por `git pull` + `npm run build` + `pm2 restart` directo na VPS ou por outro mecanismo? |
| **Domínios e SSL** | O código refere `arknet.co.ao`; a loja em produção usa `loja.jmatostecnologias.net`. | `loja.jmatostecnologias.net` e `arknet.co.ao` apontam para o mesmo servidor/base de dados ou têm instâncias separadas, e como é renovado o SSL? |
| **Base de dados em produção** | Existem `prisma/schema.prisma` (SQLite) e `prisma/schema.postgres.prisma` (PostgreSQL). | Em produção na VPS corre SQLite (`prisma/dev.db`) ou PostgreSQL? |
| **Backups externos** | Existem backups automáticos apenas no disco local (`data/backups/` e `backups/`). | Existe algum backup automático fora da VPS HostGator (ex.: snapshot do servidor ou armazenamento externo)? |
| **Dados bancários oficiais** | `fatura-config.ts`, `checkout/page.tsx` e `whatsapp/templates.ts` usam IBANs de exemplo e misturam titular J.Matos / ARKNET / BIC / Atlântico. | Quais são os IBANs reais oficiais (BAI, BFA, Atlântico/BIC) e o nome exato do titular a exibir nas faturas e no WhatsApp? |
| **Meta WhatsApp API & SMTP** | Código preparado para Meta Cloud API e SMTP, com fallback mock/Ethereal. | As credenciais reais da Meta Cloud API (`WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`) e do SMTP oficial já estão activas no ambiente de produção? |
| **Contas RH e Carreiras** | Tabelas `Job`/`JobApplication` e contas `*.rh@*` continuam na BD apesar de o RH ter sido removido e não haver página `/carreiras`. | As contas legadas de RH e os modelos de Carreiras devem ser removidos ou mantidos para uso futuro? |

---

## Anexos

### Anexo A — Tabela-resumo de páginas, funcionalidades e endpoints

#### Páginas da Loja, Cliente e Autenticação
| Rota | Ficheiro principal | Finalidade | Acesso |
| :--- | :--- | :--- | :--- |
| `/loja` | `src/app/(store)/loja/page.tsx` | Catálogo principal, pesquisa, categorias, filtros e destaques | Público |
| `/loja/[id]` | `src/app/(store)/loja/[id]/page.tsx` | Detalhe do produto, variantes, reserva, WhatsApp e proforma | Público |
| `/loja/carrinho` | `src/app/(store)/loja/carrinho/page.tsx` | Carrinho de compras persistente | Público |
| `/loja/favoritos` | `src/app/(store)/loja/favoritos/page.tsx` | Lista de favoritos | Público |
| `/loja/checkout` | `src/app/(store)/loja/checkout/page.tsx` | Checkout, métodos de entrega/pagamento e emissão de Proforma | Cliente |
| `/login` | `src/app/(store)/login/page.tsx` | Login unificado (Cliente/Admin), Registo e Recuperação | Público |
| `/registo`, `/cliente/login`, `/cliente/registo` | `src/app/(store)/registo/page.tsx`, `cliente/*` | Redireccionamentos e registo dedicado de cliente | Público |
| `/cliente/perfil` | `src/app/(store)/cliente/perfil/page.tsx` | Perfil, pedidos/faturas, reclamações, serviços, eventos e segurança | Cliente |
| `/reclamacoes` | `src/app/(store)/reclamacoes/page.tsx` | Livro de Reclamações e pedidos de informação | Público |
| `/`, `/empresa`, `/servicos*`, `/projetos*`, `/eventos`, `/privacidade` | `src/app/(store)/*` | Portal institucional partilhado com a ARKNET | Público |

#### Páginas do Painel `/admin`
| Rota | Finalidade | Acesso |
| :--- | :--- | :--- |
| `/admin/login` | Redirecciona para `/login` | Público |
| `/admin`, `/admin/relatorios` | Dashboard geral e relatórios analíticos | Admin / Editor |
| `/admin/produtos`, `/admin/categorias`, `/admin/carrossel` | Gestão do catálogo, categorias e banners | Admin / Editor |
| `/admin/pedidos`, `/admin/reservas`, `/admin/clientes` | Gestão de encomendas, reservas e contas de clientes | Admin / Editor |
| `/admin/leads`, `/admin/reclamacoes`, `/admin/reclamacoes/[id]` | Gestão de cotações e Livro de Reclamações | Admin / Editor |
| `/admin/newsletter`, `/admin/whatsapp` | Campanhas email CID e bot Domingas Manuel | Admin / Editor |
| `/admin/projetos`, `/admin/eventos`, `/admin/testemunhos`, `/admin/parceiros` | Gestão de conteúdos partilhados ARKNET | Admin / Editor |
| `/admin/definicoes`, `/admin/utilizadores` | Definições, backups/restauro e gestão de contas admin | Admin / Editor *(restauro/utilizadores: Admin)* |

#### Endpoints da API (`src/app/api/`)
| Endpoint | Métodos | Função | Auth |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | Estado da BD, JSON, `AUTH_SECRET` e SMTP | Público |
| `/api/auth/session` | `GET`, `POST`, `DELETE` | Sessão, login, registo e alteração de senha | Público / Sessão |
| `/api/auth/recovery` | `POST` | Envio/verificação de código e reset de senha | Público |
| `/api/db` | `GET`, `POST` | Leitura e sincronização geral / acções públicas granulares | Público parcial / Admin-Editor |
| `/api/products`, `/api/products/[id]` | `GET`, `POST`, `PUT`, `DELETE` | CRUD de produtos e variantes | `GET` Público / Escrita Admin-Editor |
| `/api/products/recover` | `GET`, `POST` | Recuperação de produtos por fotos órfãs | `GET` Aberto / `POST` Admin-Editor |
| `/api/reservations/[id]` | `GET`, `PATCH`, `DELETE` | Consulta, edição e remoção de reserva | `GET` Aberto / Escrita Admin-Editor |
| `/api/admin/orders/[id]` | `DELETE` | Eliminação permanente de encomenda | Admin / Editor |
| `/api/tickets`, `/api/customer/tickets` | `POST`, `GET` | Submissão pública e consulta de tickets do cliente | Público / Cliente |
| `/api/admin/tickets*` | `GET`, `PATCH`, `DELETE`, `POST` | Gestão completa, notas, respostas e exportação CSV de tickets | Admin / Editor |
| `/api/events/confirm-registration` | `POST` | Email de confirmação de inscrição em evento | Aberto |
| `/api/newsletter/subscribe` | `POST` | Subscrição pública de newsletter | Público (rate limit) |
| `/api/newsletter/subscribers` | `GET`, `POST`, `PATCH`, `DELETE` | Gestão de subscritores | `GET`/`POST` Aberto / `PATCH`/`DELETE` Admin-Editor |
| `/api/newsletter/send` | `POST`, `GET` | Envio e histórico de campanhas | Admin / Editor |
| `/api/upload`, `/api/upload/newsletter` | `POST`, `GET` | Carregamento e listagem de media | Middleware / Admin-Editor |
| `/api/admin/backup`, `/api/admin/backups*` | `GET`, `POST`, `DELETE` | Backups locais, download, configuração e restauro | Admin / Editor *(restauro: Admin)* |
| `/api/whatsapp/webhook`, `/api/whatsapp/send`, `/api/whatsapp/simulate` | `GET`, `POST` | Webhook Meta, envio manual e simulador local | `send` Admin-Editor / restantes abertos |

---

### Anexo B — Glossário
- **App Router:** Arquitectura de rotas baseada em pastas de `src/app/` no Next.js 16.
- **CID (Content-ID):** Técnica usada em newsletters para embutir imagens directamente no email sem depender apenas de links externos.
- **Fatura Proforma (`FP`) / Fatura Comercial (`FT`):** Documentos emitidos por `FaturaJMatos` antes (`FP`) e depois (`FT`) da validação do pagamento.
- **HMAC-SHA256:** Algoritmo criptográfico usado para assinar os tokens de sessão.
- **HttpOnly Cookie:** Cookie não acessível via JavaScript no browser, usado para guardar o token da sessão.
- **Lazy Cron:** Tarefa periódica que só corre quando um pedido verifica a expiração do intervalo (usado nos backups automáticos).
- **Magic Bytes:** Primeiros bytes binários de um ficheiro usados para confirmar o formato real (JPEG/PNG/WebP).
- **Prisma ORM:** Biblioteca de acesso tipado à base de dados SQLite/PostgreSQL.
- **`scrypt`:** Algoritmo de derivação de palavras-passe com salt aleatório resistente a força bruta.
- **SKU:** Código único identificador de um produto ou variante específica.
- **Sob Consulta:** Produto ou variante cujo preço é `null` ou `<= 0`.

---

### Anexo C — Mapa de ficheiros importantes

| Área | Ficheiro | Responsabilidade |
| :--- | :--- | :--- |
| **Configuração global** | `package.json`, `next.config.ts`, `tsconfig.json`, `.env.example` | Dependências, scripts, configuração Next.js/imagens e modelo de variáveis |
| **Estilos & Tema** | `src/app/main.css`, `src/app/(store)/loja/layout.tsx` | Tokens ARKNET, tema `.tema-jmatos`, contraste WCAG e impressão A4 |
| **Segurança & Middleware** | `src/middleware.ts`, `src/lib/server-auth.ts`, `src/lib/edge-auth.ts`, `src/lib/security-utils.ts`, `src/lib/rate-limit.ts` | Cabeçalhos HTTP, protecção Edge, `scrypt`, HMAC-SHA256 e rate limiting |
| **Dados & Persistência** | `prisma/schema.prisma`, `prisma/schema.postgres.prisma`, `prisma/seed.ts`, `src/lib/prisma.ts`, `src/lib/server-db.ts`, `src/lib/data-store.ts`, `data/arknet-db.json` | Modelos BD, seed, sincronização Prisma ↔ JSON e store client-side |
| **Catálogo & Compras** | `src/lib/cart.ts`, `src/lib/wishlist-store.ts`, `src/lib/format-produto-price.ts`, `src/lib/color-utils.ts`, `src/lib/fatura-config.ts` | Carrinho Zustand, favoritos, moeda Kz, cores hex e dados da fatura |
| **Componentes Loja** | `src/components/product-card.tsx`, `src/components/reserve-product-modal.tsx`, `src/components/fatura-jmatos.tsx`, `src/components/loja/*` | UI pública da loja, reservas e faturação |
| **Autenticação Client** | `src/lib/auth-context.tsx`, `src/lib/customer-auth-context.tsx`, `src/app/(store)/login/page.tsx` | Contextos de sessão admin/cliente e centro unificado de login |
| **Backoffice Admin** | `src/components/admin/*`, `src/app/(store)/admin/**` | Layout, barra lateral e todos os 19 módulos de gestão |
| **WhatsApp & Bot** | `src/lib/whatsapp/state-machine.ts`, `domingas-engine.ts`, `meta-api.ts`, `session-store.ts`, `templates.ts` | Motor conversacional Domingas Manuel e integração Meta Cloud API |
| **Email & Tickets** | `src/lib/email-service.ts`, `src/lib/notifications.ts`, `src/lib/newsletter-template.ts`, `src/lib/tickets/*` | SMTP Nodemailer, templates editoriais CID e Livro de Reclamações |
| **Backups & Operação** | `src/lib/backup-service.ts`, `data/backup-config.json`, `scripts/*`, `tests/*` | Snapshots JSON, scripts de manutenção/recuperação e testes automatizados |
