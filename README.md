# Organízate

Aplicación web privada para que estudios jurídicos en Perú organicen personas, expedientes y documentos que están autorizados a tratar. **No** accede al CEJ ni a sistemas del Poder Judicial.

> Proyecto en desarrollo. No usar con datos personales reales hasta completar la revisión de seguridad y legal (ver `docs/SECURITY.md`).

## Requisitos
- Node.js 22, npm
- MySQL 8.x o MariaDB 10.4+ (en desarrollo se usa el MariaDB de XAMPP)

## Puesta en marcha local
```bash
npm install                          # genera también el cliente Prisma
cp .env.example .env                 # completar claves (ver comentarios del archivo)
MYSQL_ADMIN_HOST=127.0.0.1 bash scripts/setup_local_mysql.sh   # XAMPP: root sin contraseña
npm run db:migrate
npm run dev
```

## Scripts
| Script | Uso |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` / `typecheck` | Calidad |
| `npm test` / `test:integration` / `test:e2e` | Pruebas unitarias / MySQL / Playwright |
| `npm run db:migrate` / `db:deploy` / `db:seed` / `db:studio` / `db:test:prepare` | Base de datos |

## Documentación
`docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/PERMISSIONS.md`, `docs/SECURITY.md`, `docs/DECISIONS.md`, `docs/IMPLEMENTATION_STATUS.md`.

Convención: nombres en inglés y snake_case; componentes y tipos en Pascal_Snake (ver ADR-002).
