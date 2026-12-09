# Registro de decisiones (ADR)

Formato: ID · fecha · estado · decisión · motivo · consecuencias.

## ADR-001 · 2026-11-30 · Aprobada — MySQL en lugar de PostgreSQL
- **Decisión:** usar MySQL 8.4 (local) como base de datos. Sustituye a PostgreSQL indicado en la especificación.
- **Motivo:** elección del propietario del producto.
- **Consecuencias:** no hay Row Level Security → el aislamiento se garantiza con claves foráneas compuestas `(id, law_firm_id)`, repositorios que exigen `firm_context`, una extensión Prisma de guarda y pruebas A↔B. No hay pgvector → la búsqueda semántica futura queda detrás de una interfaz (`semantic_search_provider`). Ventaja: la colación `utf8mb4_unicode_ci` da búsquedas insensibles a mayúsculas y acentos sin extensiones.

## ADR-002 · 2026-11-30 · Aprobada — Convención de nombres
- **Decisión:** funciones, variables, archivos, carpetas, rutas, modelos Prisma, columnas y enums en **inglés y snake_case**. Componentes React y tipos TypeScript en **Pascal_Snake** (`Person_Card`, `Server_Env`). Texto de interfaz en español.
- **Motivo:** instrucción del propietario; JSX exige mayúscula inicial para componentes.
- **Excepciones:** archivos con nombre fijo del framework (`page.tsx`, `layout.tsx`, `not-found.tsx`, `route.ts`, `proxy.ts`, `*.config.ts`, `eslint.config.mjs`); `src/components/ui/` (shadcn/ui vendorizado, se conservan nombres upstream para poder actualizar con la CLI); APIs de terceros y código generado (`src/generated/`); variables de entorno en MAYÚSCULAS; scripts npm con `:`.

## ADR-003 · 2026-11-30 · Aprobada — Better Auth
- **Decisión:** Better Auth 1.7.x con adaptador Prisma y sesiones en base de datos (revocables). Campos mapeados a snake_case.
- **Motivo:** mantenido activamente (Auth.js pasó a su equipo y v5 sigue en beta); incluye reset de contraseña, verificación de email y rate limiting.
- **Consecuencias:** tablas `user`, `session`, `account`, `verification`, `rate_limit` definidas en el esquema propio; campo adicional `session.active_law_firm_id` siempre re-validado contra la membresía.

## ADR-004 · 2026-11-30 · Aprobada — No almacenar el código de verificación del DNI
- **Decisión:** el MVP no tiene columna para el código de verificación.
- **Motivo:** minimización (Ley 29733); es un dato que permite superar validaciones de identidad y no hay finalidad documentada.
- **Consecuencias:** si se requiere en el futuro, se añadirá cifrado, con permiso específico de revelación y auditoría, tras revisión legal.

## ADR-005 · 2026-11-30 · Aprobada — Prisma 7 (estable) con adaptador MariaDB
- **Decisión:** `prisma`/`@prisma/client` 7.10.1 con `@prisma/adapter-mariadb` (driver adapter requerido por Prisma 7, compatible con MySQL). Generador `prisma-client` con salida en `src/generated/prisma` (ignorado en git, se genera en `postinstall`).
- **Motivo:** la etiqueta `latest` de npm apunta a 8.0.0-rc (no estable) y Better Auth declara compatibilidad con Prisma `^7`.
- **Nota:** `npm audit` reporta una vulnerabilidad alta en `effect` (dependencia transitiva de `@prisma/config`, solo CLI en desarrollo). Revisar al actualizar Prisma.

## ADR-006 · 2026-11-30 · Aprobada — Cifrado de campos y búsqueda por HMAC
- AES-256-GCM con key ring versionado y AAD ligado a estudio/registro/campo; HMAC-SHA256 con clave separada para búsqueda exacta del número de documento, con alcance por estudio y tipo. Sufijo de 2 caracteres en claro para enmascarado (`******34`). Ver SECURITY.md.

## ADR-007 · 2026-11-30 · Aprobada — Estructura `src/` y capas por módulo
- `src/app` (rutas), `src/modules/<modulo>/{actions,services,repositories,schemas,types,components}`, `src/lib` (infraestructura). Prisma solo en repositorios.

## ADR-008 · 2026-12-05 · Aprobada — Infraestructura de producción
- **Hosting:** VPS propio (Next.js) con MySQL administrado del mismo proveedor.
- **Almacenamiento privado:** object storage compatible con S3 del mismo proveedor del VPS (driver `s3`); en desarrollo, `local_disk`.
- **Correo:** Brevo (recuperación de contraseña, verificación de email, invitaciones). En desarrollo los enlaces se muestran solo en consola.

## ADR-009 · 2026-12-05 · Aprobada — Retención y eliminación
- Imágenes temporales de OCR: borrado automático a las 24 h (salvo que se conserven como documento).
- Documentos eliminados: borrado lógico (papelera) 30 días y luego purga definitiva del objeto y del registro.
- Personas y expedientes: archivado lógico; se conservan hasta que el usuario los elimine.

## ADR-010 · 2026-12-05 · Aprobada — Copias de seguridad
- Backup diario automático y cifrado de MySQL y del bucket, retención 30 días, copia en otra región/ubicación, prueba de restauración mensual documentada. Las claves de cifrado de campos se respaldan por separado.

## ADR-011 · 2026-12-05 · Aprobada — Alcance legal
- **Decisión del propietario:** la aplicación es de uso exclusivamente personal del abogado (equivalente a sus propias notas); no se elaborará checklist legal ni flujo de deber de información/ARCO en el MVP.
- **Principio que se mantiene:** el operador del sistema no debe ver los datos; se conservan cifrado de campos, auditoría y aislamiento por estudio.
- **Riesgo registrado:** si el producto se ofrece a terceros (SaaS multi-estudio), el operador pasa a tratar datos personales de terceros y debe reevaluarse la Ley N.º 29733 antes de ese lanzamiento.

## ADR-012 · 2026-12-05 · Aprobada — Motor OCR
- Tesseract.js ejecutado en el propio servidor: las imágenes no salen del VPS. Encapsulado tras la interfaz `ocr_engine`; revisión humana obligatoria; límites de tamaño, dimensiones y tiempo.

## ADR-013 · 2026-12-07 · Aprobada — Servidor de desarrollo: MariaDB 10.4 de XAMPP
- **Contexto:** en la máquina conviven MariaDB 10.4.32 de XAMPP (puerto 3306, `root` sin contraseña por TCP) y MySQL 8.4 del sistema (puerto 3307, `root` solo con `sudo`, no disponible).
- **Decisión del propietario:** usar XAMPP en desarrollo. Se repararon sus tablas de sistema con `/opt/lampp/bin/mysql_upgrade --force --force` (error de Prisma "Column count of mysql.proc is wrong").
- **Consecuencias:** MariaDB 10.4 está fuera de soporte y producción usará MySQL 8 → antes de la Fase 9 se debe ejecutar la suite de integración contra MySQL 8 (staging). El esquema usa solo SQL compatible con ambos.

## ADR-014 · 2026-12-07 · Aprobada — `APP_ENV` separado de `NODE_ENV`
- `next build` siempre fija `NODE_ENV=production`, así que el entorno real (development/staging/production) se declara con `APP_ENV`. Controla: correo obligatorio, verificación de correo, seed y scripts E2E. Las cookies seguras dependen de si `APP_URL` usa https.

## ADR-015 · 2026-12-07 · Aprobada — Alta de miembros por enlace de restablecimiento
- El administrador agrega un correo; si el usuario no existe se crea sin contraseña y se le envía el flujo de restablecimiento de Better Auth para que la defina. No se envían contraseñas por correo.

## ADR-016 · 2026-12-07 · Aprobada — Nombres de hooks de React
- La regla `react-hooks/rules-of-hooks` solo reconoce hooks con el patrón `use` + mayúscula, así que los hooks propios se nombran `use` + Pascal_Snake (`useDebounced_Value`, `useDuplicate_Check`). Sus archivos siguen en snake_case.

## ADR-017 · 2026-12-07 · Aprobada — Búsquedas por POST y límite en memoria
- Toda búsqueda (puede contener un DNI) se hace con server actions: no aparece en URLs, historial ni logs de acceso.
- Límite de búsquedas y revelaciones con una ventana deslizante en memoria (`src/lib/security/rate_limit.ts`), válido para un solo proceso en el VPS; si se escala a varias instancias hay que moverlo a la BD o Redis.

## Decisiones pendientes
| # | Tema | Estado |
|---|---|---|
| P-8 | Content-Security-Policy estricta con nonce | Pospuesta a la Fase 9 (endurecimiento): requiere render dinámico de todas las páginas y revisar su impacto con Cache Components |
