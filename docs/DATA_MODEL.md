# Modelo de datos (preliminar)

> Revisión de Fase 0. Las migraciones reales se crean en la Fase 2; cualquier cambio se registra en DECISIONS.md.


Convenciones: modelos y campos snake_case; ids `String @id @default(uuid(7)) @db.Char(36)`; fechas en UTC (`DATETIME(3)`), presentación en `America/Lima`; colación `utf8mb4_unicode_ci` (comparación insensible a mayúsculas y acentos nativa).

```prisma
// --- Better Auth (campos mapeados a snake_case en la config de Better Auth) ---
model user { id, name, email @unique, email_verified Boolean, image?, created_at, updated_at,
             sessions session[], accounts account[], memberships law_firm_member[] }
model session { id, user_id, token @unique, expires_at, ip_address?, user_agent?,
                active_law_firm_id String?  // campo adicional; siempre re-validado contra membresía
                created_at, updated_at }
model account { id, user_id, account_id, provider_id, password? /* hash */, ...tokens, created_at, updated_at }
model verification { id, identifier, value, expires_at, created_at, updated_at }
model rate_limit { id, key @unique, count, last_request BigInt }   // rate limit de Better Auth en DB

// --- Tenancy ---
model law_firm { id, name, time_zone @default("America/Lima"), created_at, updated_at }
model law_firm_member { id, law_firm_id, user_id, role member_role, status member_status,
                        created_at, updated_at
                        @@unique([law_firm_id, user_id]) @@index([user_id]) }
model member_permission_override { id, law_firm_id, member_id, permission String, granted Boolean,
                                   @@unique([member_id, permission]) }   // p.ej. asistente + case.create
enum member_role { admin lawyer assistant read_only }
enum member_status { invited active disabled }

// --- Negocio ---
model person {
  id, law_firm_id, first_name, last_name, second_last_name?,
  search_name String            // "nombre apellido1 apellido2" normalizado, indexado
  document_type document_type   // dni, ce, passport, other
  document_number_ciphertext String @db.Text      // AES-256-GCM, versionado con key_id
  document_number_lookup_hash String @db.Char(64) // HMAC-SHA256(lookup_key, law_firm_id|type|normalizado)
  document_number_suffix String @db.VarChar(2)    // últimos 2 caracteres para mostrar ******34
  birth_date_ciphertext?, document_issue_date_ciphertext?, address_ciphertext?,
  phone_ciphertext?, email_ciphertext?,
  notes String? @db.Text, created_by_user_id, created_at, updated_at, archived_at?
  @@unique([id, law_firm_id])                                   // destino de FKs compuestas
  @@unique([law_firm_id, document_type, document_number_lookup_hash])
  @@index([law_firm_id, last_name, first_name]) @@index([law_firm_id, search_name])
  @@index([law_firm_id, updated_at])
}
model legal_case {   // "case" es palabra reservada en SQL
  id, law_firm_id, case_number String, case_number_normalized String,
  judicial_district?, court?, specialty?, subject?, status case_status @default(active),
  description String? @db.VarChar(500), context String? @db.Text /* límite 10.000 en Zod */,
  started_on DateTime? @db.Date, created_by_user_id, created_at, updated_at, archived_at?
  @@unique([id, law_firm_id]) @@index([law_firm_id, case_number_normalized])
  @@index([law_firm_id, status, updated_at]) @@fulltext([case_number, subject, description, context])
}
enum case_status { active monitoring suspended concluded archived }  // ampliable vía migración aditiva
model case_participant {
  id, law_firm_id, case_id, person_id, role participant_role, notes?, created_at, updated_at
  person     person     @relation(fields: [person_id, law_firm_id], references: [id, law_firm_id])
  legal_case legal_case @relation(fields: [case_id, law_firm_id],   references: [id, law_firm_id])
  @@unique([case_id, person_id, role])  // evita duplicar la misma relación; permite 2 roles distintos
  @@index([law_firm_id, person_id])
}
enum participant_role { plaintiff defendant complainant accused_party aggrieved investigated
                        charged indicted third_party representative other }
model document { id, law_firm_id, case_id?, person_id?, uploaded_by_user_id, name, type document_kind,
                 description?, document_date?, storage_key @unique, mime_type, size_bytes Int,
                 checksum_sha256, created_at, updated_at, deleted_at?
                 // FKs compuestas opcionales (case_id, law_firm_id) y (person_id, law_firm_id) }
model tag { id, law_firm_id, name, color, created_at  @@unique([law_firm_id, name]) @@unique([id, law_firm_id]) }
model person_tag { person_id, tag_id, law_firm_id  @@id([person_id, tag_id]) /* FKs compuestas */ }
model case_tag   { case_id, tag_id, law_firm_id    @@id([case_id, tag_id]) }
model audit_log { id, law_firm_id, user_id, action String, entity_type String, entity_id String?,
                  metadata Json? /* nunca valores de DNI, fechas, contenido */, ip_hash?, created_at
                  @@index([law_firm_id, created_at]) @@index([law_firm_id, entity_type, entity_id]) }
```

### Diagrama de relaciones
```
user 1─* law_firm_member *─1 law_firm
user 1─* session / account
law_firm 1─* person ─┐
law_firm 1─* legal_case ─┤ case_participant (person_id+law_firm_id, case_id+law_firm_id) → mismo estudio garantizado por FK
law_firm 1─* document ─→ person? / legal_case? (FK compuestas con law_firm_id)
law_firm 1─* tag ─ person_tag / case_tag (FK compuestas)
law_firm 1─* audit_log
```


## Índices y restricciones clave

- Todo modelo de negocio tiene `law_firm_id` y un índice que lo encabeza.
- `@@unique([id, law_firm_id])` en entidades referenciadas para permitir **claves foráneas compuestas**: la base de datos impide relacionar registros de estudios distintos.
- Unicidad del documento de identidad **por estudio y tipo** mediante `document_number_lookup_hash` (HMAC), nunca global.
- Número de expediente: índice (no único) sobre `case_number_normalized`; los duplicados se advierten en la aplicación porque los formatos reales varían.
- `FULLTEXT` sobre número, materia, descripción y contexto del expediente.
- Índices `(law_firm_id, status, updated_at)` y `(law_firm_id, updated_at)` para dashboard y listados.
