# Estado de implementación

| Fase | Estado |
|---|---|
| 0 — Análisis y diseño | ✅ Completada (aprobada 2026-11-30) |
| 1 — Inicialización | ✅ Completada (2026-12-07) |
| 2 — Datos y multi-tenancy | ✅ Completada (2026-12-07) |
| 3 — Autenticación y permisos | ✅ Completada (2026-12-07) |
| 4 — Personas | ✅ Completada (2026-12-07) |
| 5 — Expedientes y participantes | ✅ Completada (2026-12-07) |
| 6 — Buscador global y dashboard | ✅ Completada (2026-12-07) |
| 7 — Documentos | ⏳ |
| 8 — OCR | ⏳ |
| 9 — Endurecimiento | ⏳ |

## Fase 0 — entregables
`docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/PERMISSIONS.md`, `docs/SECURITY.md`, `docs/DECISIONS.md`.

## Fase 1 — realizado
- `app/` movido a `src/app/`; alias `@/*` → `./src/*`; `lang="es"`, metadata y `robots: noindex`; página temporal sin botones ni enlaces.
- Assets de ejemplo eliminados de `public/`.
- Dependencias fijadas: Prisma 7.10.1 + adaptador MariaDB, Better Auth 1.7.29, Zod 4.6.7, React Hook Form 7.92, sonner, server-only; shadcn/ui (radix, new-york, neutral) con `button`, `input`, `label`, `card`, `sonner`; Vitest 5.1.2, Playwright 1.65.1, tsx. `@types/node` alineado a Node 22.
- `src/lib/env_schema.ts` + `src/lib/env.ts`: validación de entorno con Zod (claves de 32 bytes, key ring JSON, clave HMAC distinta, requisitos S3); los errores solo muestran nombres de variables.
- `.env.example` (sin secretos) y `.env` local generado con claves aleatorias (permiso 600, ignorado por git). `.storage/`, `src/generated/` y reportes de Playwright en `.gitignore`.
- Prisma: `prisma.config.ts`, `prisma/schema.prisma` (MySQL, modelo técnico `health_check`), `src/lib/db/prisma.ts` (singleton con adaptador), `prisma/seed.ts` vacío.
- `scripts/setup_local_mysql.sh` (crea `organizate_dev`, `organizate_test`, `organizate_shadow` con `utf8mb4_unicode_ci` y el usuario de la app) y `scripts/prepare_test_database.ts` (migra solo bases `*_test`).
- Cabeceras de seguridad en `next.config.ts`; `poweredByHeader: false`; se conservan `cacheComponents` y `partialPrefetching`.
- Vitest con proyectos `unit` e `integration`; Playwright con prueba de humo.

## Comandos ejecutados y resultados (2026-11-30)
| Comando | Resultado |
|---|---|
| `npm run lint` | ✅ sin errores |
| `npm run typecheck` | ✅ |
| `npm test` (unit) | ✅ 7/7 |
| `npm run build` | ✅ |
| `npm run test:e2e` | ✅ 1/1 |
| `npm run test:integration` | ❌ pendiente: la base MySQL local aún no existe (acceso denegado sin credenciales) |
| `npm run db:migrate` | ⏳ pendiente del paso anterior |

## Fase 2 — realizado (2026-12-05)
- `prisma/schema.prisma` completo: tablas de Better Auth (`user`, `session` con `active_law_firm_id`, `account`, `verification`, `rate_limit`), `law_firm`, `law_firm_member`, `member_permission_override`, `person`, `legal_case`, `case_participant`, `document`, `tag`, `person_tag`, `case_tag`, `audit_log`.
- Migración `prisma/migrations/20261205000000_init` generada sin conexión (`prisma migrate diff`), con **claves foráneas compuestas `(id, law_firm_id)`** en participantes, documentos, etiquetas y overrides. Se eliminó la tabla técnica `health_check`.
- Colación: Prisma fija `utf8mb4_unicode_ci` en cada tabla (también insensible a mayúsculas y acentos); las bases se crean con la misma colación.
- `src/lib/encryption/field_cipher.ts` (AES-256-GCM, key ring, AAD), `lookup_hash.ts` (HMAC por estudio y tipo), `src/lib/security/masking.ts`, `src/lib/utils/{text_normalization,uuid_v7}.ts`.
- `src/lib/auth/permissions.ts` (matriz de roles, overrides limitados, deny-by-default), `src/lib/auth/firm_context.ts` (`resolve_firm_context`, `list_active_memberships`).
- `src/lib/db/tenant_guard.ts` + `tenant_db` en `src/lib/db/prisma.ts`: rechaza consultas sobre modelos de negocio sin `law_firm_id`.
- `src/modules/audit/services/audit_service.ts`: auditoría con metadatos saneados (prohíbe claves con datos personales).
- `src/modules/persons/services/person_protected_fields.ts`: cifrado de campos protegidos de persona.
- `prisma/seed.ts`: dos estudios ficticios (Alfa con admin/abogado/asistente/lectura, Beta con admin/abogado), 6 personas y 3 expedientes por estudio. Usuarios `<rol>.<estudio>@example.test`, contraseña de desarrollo `Ficticio-2026!`. Se niega a correr en producción.
- Pruebas: 33 unitarias ✅; `tests/integration/tenant_isolation.test.ts` (contexto de estudio, guarda, FKs compuestas, unicidad por estudio, cifrado en reposo, auditoría) ✅ 16/16 pasan (más 2 de conexión).
- Pendiente para la Fase 3: conectar `resolve_firm_context` con la sesión de Better Auth (`get_firm_context`).

## Verificación final Fases 1 y 2 (2026-12-07)
| Comando | Resultado |
|---|---|
| `MYSQL_ADMIN_HOST=127.0.0.1 bash scripts/setup_local_mysql.sh` | ✅ bases y usuario creados en MariaDB XAMPP |
| `npx prisma migrate dev` | ✅ `20261205000000_init` aplicada en `organizate_dev` |
| `npm run db:test:prepare` | ✅ aplicada en `organizate_test` |
| `npm run test:integration` | ✅ 18/18 |
| `npm run db:seed` | ✅ 2 estudios, 6 usuarios, 12 personas, 6 expedientes, 12 participaciones |
| `npm run lint` / `typecheck` / `test` / `build` | ✅ / ✅ / ✅ 33/33 / ✅ |

## Fase 3 — Autenticación y permisos
- Better Auth con sesiones en base de datos (8 h, renovación cada hora), rate limit en BD (inicio de sesión configurable con `AUTH_SIGN_IN_MAX_PER_MINUTE`, 5 por defecto), recuperación de contraseña con mensaje genérico, cambio de contraseña con revocación de otras sesiones.
- Pantallas `/login`, `/register` (desactivable con `ALLOW_SIGN_UP=false`), `/forgot_password`, `/reset_password`, `/onboarding`.
- `proxy.ts` (chequeo optimista de cookie) + `get_firm_context()` (sesión + membresía en BD) en cada página y acción.
- Configuración: cuenta, estudio, miembros (alta con correo para definir contraseña, cambio de rol, desactivación, overrides) y auditoría.
- Correo transaccional con Brevo (en desarrollo, sin clave, los enlaces salen por consola).

## Fase 4 — Personas
- Listado paginado con búsqueda por nombre (sin acentos) o documento completo (HMAC, sin descifrar) y filtro activo/archivado.
- Alta con detección de duplicados al salir de los campos (mismo documento bloquea; mismo nombre advierte), ficha con datos enmascarados y botón **Mostrar** por campo (permiso + auditoría, se oculta a los 30 s), edición con confirmación explícita para cambiar el documento, archivar/restaurar, historial de actividad, expedientes relacionados y etiquetas.
- **Registro rápido** (`/quick_register`): formulario mínimo + asociación opcional a un expediente en la misma transacción.

## Fase 5 — Expedientes, participantes y etiquetas
- Listado con búsqueda (número normalizado, materia, juzgado, descripción), filtros por estado y etiqueta; alta/edición con aviso de número repetido; contexto de hasta 10 000 caracteres; archivar/restaurar.
- Participantes: asociar persona (buscador), cambiar rol, retirar; una persona puede tener varios roles distintos pero no repetir el mismo. Las FKs compuestas impiden mezclar estudios incluso si se salta el servicio.
- Etiquetas por estudio (gestión en Configuración, asignación en fichas).

## Fase 6 — Buscador global y dashboard
- `/search`: resultados agrupados (personas / expedientes), DNI solo por coincidencia exacta y nunca mostrado completo, nombres sin acentos, contexto con FULLTEXT (`IN BOOLEAN MODE`) y fragmento resaltado, etiquetas, "cargar más" por grupo, debounce y límite de 60 búsquedas/min por usuario. La consulta viaja por POST (server action), nunca en la URL.
- Dashboard: personas activas, expedientes abiertos y por estado, recientes, acciones rápidas y actividad (del estudio para admin; propia para el resto).

## Verificación Fases 3–6 (2026-12-07)
| Comando | Resultado |
|---|---|
| `npm run lint` / `npm run typecheck` | ✅ / ✅ |
| `npm test` (unit) | ✅ 39/39 |
| `npm run test:integration` | ✅ 51/51 (sesiones, miembros, personas, expedientes, participantes, etiquetas, búsqueda, aislamiento A↔B) |
| `npm run build` | ✅ |
| `npm run test:e2e` | ✅ 18/18 (login/logout, permisos, alta de persona, duplicado, revelar, expediente + participante, búsqueda, lectura, aislamiento) |

## Problemas conocidos
- `npm run dev` falla con "OS file watch limit reached" (límite inotify del sistema). Solución: `echo fs.inotify.max_user_watches=524288 | sudo tee /etc/sysctl.d/99-inotify.conf && sudo sysctl --system`. Mientras tanto se usa `npm run build && npm run start`.
- Desarrollo usa MariaDB 10.4 (XAMPP), producción será MySQL 8 (ADR-013).
- `npm audit`: 1 vulnerabilidad alta en `effect` (transitiva de `@prisma/config`, uso solo en CLI de desarrollo). Ver ADR-005.
