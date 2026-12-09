# Seguridad y privacidad

> Este sistema trata datos personales de terceros (Ley N.º 29733 y su reglamento). **No usar con datos reales** hasta completar la revisión legal y de seguridad (Fase 9).

## Cifrado de campos y búsqueda de documentos
- `src/lib/encryption/field_cipher.ts`: AES-256-GCM (`node:crypto`), IV aleatorio de 12 bytes, formato `v1:<key_id>:<iv>:<tag>:<ciphertext>` (base64url); AAD = `law_firm_id|person.id|campo` (evita mover cifrados entre filas/estudios).
- Key ring: `FIELD_ENCRYPTION_KEYS` (JSON `{key_id: base64}`) + `FIELD_ENCRYPTION_ACTIVE_KEY_ID`; rotación = nueva clave activa + script de re-cifrado; claves viejas solo para descifrar.
- Búsqueda exacta: `LOOKUP_HMAC_KEY` (distinta) → `HMAC-SHA256(law_firm_id|document_type|normalize(number))`. Normalización: mayúsculas, sin espacios/guiones/puntos. Nunca se descifran registros para buscar. La rotación de la clave HMAC requiere recalcular hashes (script documentado).
- Cifrados: número de documento, fecha de nacimiento, fecha de emisión, dirección, teléfono, email. En claro: nombres/apellidos (necesarios para búsqueda), notas, sufijo de 2 caracteres (riesgo aceptado y documentado para enmascarado sin descifrar).
- Revelar: action `reveal_person_field` → `require_permission("person.reveal_protected")` → descifra un campo → `audit_log` (`person.field_revealed`, sin valor). No hay botón "copiar".
- Validación de formato: DNI = 8 dígitos; CE = 9-12 alfanum; pasaporte/otro = 4-20 alfanum.

## Almacenamiento privado
Interfaz `storage_driver` (`put`, `get_stream`, `delete`) en `src/lib/storage/`: driver `local_disk` (carpeta `.storage/` fuera de `public/`, en `.gitignore`) para dev y driver S3-compatible (`@aws-sdk/client-s3`) para staging/prod. Claves internas aleatorias (`law_firm_id/uuid`), descarga solo por Route Handler autenticado que verifica permiso + pertenencia y responde con `Content-Disposition: attachment`; validación de tamaño, extensión y MIME real (magic bytes con `file-type`); lista blanca PDF/JPEG/PNG/WEBP; SHA-256; sin rutas internas en respuestas.

## Gestión de claves
- Generación: `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`.
- Almacenamiento: variables de entorno gestionadas por el proveedor (nunca en el repositorio ni en la base de datos). `.env` local tiene permisos `600` y está en `.gitignore`.
- Claves distintas por entorno y distintas entre cifrado (`FIELD_ENCRYPTION_KEYS`) y búsqueda (`LOOKUP_HMAC_KEY`); `src/lib/env_schema.ts` rechaza claves repetidas.
- Rotación de cifrado: añadir `k2` al key ring, cambiar `FIELD_ENCRYPTION_ACTIVE_KEY_ID`, ejecutar script de re-cifrado (Fase 4), retirar `k1` cuando no quede ningún dato con ese `key_id`.
- Rotación HMAC: requiere recalcular todos los `document_number_lookup_hash` descifrando el número (script de Fase 4).
- Recuperación: copia de las claves en un gestor de secretos con acceso restringido y separado de los backups de la base de datos. **Perder las claves implica perder los datos cifrados.**

## Controles transversales
- Cabeceras de seguridad en `next.config.ts` (CSP estricta con nonce pendiente para Fase 3/9).
- Validación con Zod en servidor para toda entrada; los esquemas se comparten con el cliente.
- Logs sin datos personales: nunca registrar consultas de búsqueda, texto OCR, números de documento ni valores de entorno (el validador de entorno solo muestra nombres de variables).
- Errores genéricos al cliente; 404 (no 403) ante recursos de otro estudio.
- Rate limiting de autenticación (Better Auth, almacenamiento en DB) y de búsqueda.
- Cookies de sesión `HttpOnly`, `Secure` (producción) y `SameSite=Lax`.

## Riesgos
- **Sin RLS en MySQL**: el aislamiento depende de código → mitigado con FKs compuestas, guarda Prisma y pruebas A↔B.
- **Búsqueda semántica futura**: MySQL no tiene pgvector; se mantiene interfaz `semantic_search_provider` desacoplada (opciones: MySQL 9 VECTOR, servicio vectorial externo, o migrar a PostgreSQL).
- FULLTEXT de InnoDB: mínimo de token (3) y stopwords; se complementa con LIKE prefijo.
- Sufijo de 2 dígitos en claro (fuga mínima, documentada). Pérdida de claves = pérdida de datos → procedimiento de respaldo de claves.
- Legal (Ley 29733): finalidad, base jurídica, deber de información, registro de bancos de datos ante la ANPD, plazos de conservación, derechos ARCO → **requiere revisión legal antes de producción**.
- OCR de DNI poco fiable (hologramas, reflejos); revisión humana obligatoria.
- Next 16 + cacheComponents: APIs nuevas; consultar `node_modules/next/dist/docs/` antes de cada uso.

