# Arquitectura


- **Next.js App Router** (Server Components por defecto; Client Components solo para interacción). Con `cacheComponents` activo, toda lectura de sesión va detrás de `<Suspense>` (patrón de `node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md`).
- **Capas por módulo** (`src/modules/<modulo>/`): `schemas` (Zod, compartidos cliente/servidor) → `actions` (Server Actions: validar + autorizar + llamar servicio) → `services` (lógica de negocio, transacciones) → `repositories` (único sitio con Prisma; siempre reciben `firm_context`). Los componentes nunca importan Prisma. Todo módulo servidor usa `import "server-only"`.
- **Data Access Layer central**: `get_firm_context()` lee sesión (Better Auth), resuelve `active_law_firm_id`, verifica membresía activa en DB y devuelve `{ user_id, law_firm_id, role, permissions }`. Nunca se acepta `law_firm_id` ni rol del cliente.
- **`proxy.ts`** (Next 16 renombró middleware → proxy): solo chequeo optimista de cookie y redirección a `/login` + cabeceras de seguridad. La autorización real vive en el DAL.
- **Env validado** con Zod en `src/lib/env.ts` al iniciar; secretos solo en servidor.


## Estrategia multi-tenant
1. Contexto autorizado solo desde sesión + DB (`get_firm_context`), memoizado por request con `cache()` de React.
2. Repositorios exigen `firm_context` y siempre filtran `where: { law_firm_id }`; búsquedas por id usan `findFirst({ id, law_firm_id })` → 404 si no pertenece (no 403, para no revelar existencia).
3. **FKs compuestas `(x_id, law_firm_id)`** en participantes, documentos y etiquetas: la DB impide relacionar entidades de estudios distintos aunque falle el código.
4. Extensión Prisma de guarda (`src/lib/db/tenant_guard.ts`) que falla si una consulta sobre modelo tenant no incluye `law_firm_id` (red de seguridad en dev/test).
5. Suite de pruebas de aislamiento A↔B (lectura, escritura, asociación, descarga, búsqueda).
6. Cambio de estudio activo: action que valida membresía y actualiza `session.active_law_firm_id`.

## Flujos principales
**Registro manual / rápido:** formulario (React Hook Form + Zod compartido) → al salir del campo documento, action `check_person_duplicates` (por HMAC exacto + nombre normalizado, devuelve solo id, nombre y sufijo enmascarado) → advertencia con enlace a ficha existente → guardar (transacción: persona + participante opcional + auditoría) → toast. Edición de campos identificatorios requiere confirmación explícita (`confirm_identity_change: true` validado en servidor).

**OCR (Fase 8):** subida → validación → almacenamiento temporal privado → interfaz `ocr_engine` (impl. inicial `tesseract_engine` con Tesseract.js en servidor, límites de tamaño/dimensión/tiempo) → parser devuelve `{ value: string | null, confidence, detected }` por campo, nunca inventa → formulario editable con indicador de confianza → confirmación explícita → flujo de duplicados → guardado → borrado del temporal (TTL 24 h) salvo que se conserve como documento. Texto OCR nunca en logs.

## Estructura de carpetas
```
src/
  app/
    (auth)/login/  forgot_password/  reset_password/
    (dashboard)/layout.tsx  dashboard/  persons/[person_id]/  cases/[case_id]/
                documents/  quick_register/  settings/
    api/auth/[...all]/route.ts   api/documents/[document_id]/download/route.ts
  components/ui/ (shadcn, vendorizado)  layout/  shared/
  modules/
    auth/ law_firms/ persons/ cases/ participants/ documents/ search/ ocr/ audit/ tags/
      (cada uno: actions/ services/ repositories/ schemas/ types/ components/)
  lib/ env.ts  db/prisma.ts  db/tenant_guard.ts  auth/{auth.ts, auth_client.ts, firm_context.ts, permissions.ts}
       encryption/  storage/  security/{rate_limit.ts, safe_logger.ts}  utils/
  proxy.ts
prisma/ schema.prisma  migrations/  seed.ts
tests/ unit/ integration/ e2e/
docs/ ARCHITECTURE.md SECURITY.md DATA_MODEL.md DECISIONS.md IMPLEMENTATION_STATUS.md PERMISSIONS.md
```
Se mueve `app/` actual a `src/app/` y `@/*` → `./src/*`.

## Dependencias
- `prisma`, `@prisma/client` + adaptador de driver MySQL (`@prisma/adapter-mariadb`, requerido por Prisma 7; verificar docs) — ORM.
- `better-auth` — autenticación, sesiones DB, reset, verificación, rate limit.
- `zod`, `react-hook-form`, `@hookform/resolvers` — validación compartida y formularios.
- shadcn/ui (`radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`), `sonner` (toasts).
- `server-only` — impedir import de servidor en cliente.
- Dev: `vitest`, `@vitejs/plugin-react`, `vite-tsconfig-paths`, `@testing-library/react`, `jsdom`, `@playwright/test`, `tsx` (seed/scripts).
- Fases posteriores (no ahora): `file-type`, `@aws-sdk/client-s3`, `tesseract.js`, proveedor de email (Brevo).

## Plan de pruebas
- **Unit (Vitest):** cifrado/descifrado, AAD, rotación, HMAC/normalización, enmascarado, matriz de permisos, esquemas Zod.
- **Integración (Vitest + MySQL `organizate_test`):** servicios y actions con 2 estudios ficticios; aislamiento A↔B en lectura/escritura/asociación/búsqueda/descarga; duplicados; auditoría sin datos sensibles.
- **E2E (Playwright):** login/logout, redirección sin sesión, CRUD de persona, expediente + participantes, búsqueda, revelar con/sin permiso.
- Cada fase: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` (cuando aplique), `npm run build`.

