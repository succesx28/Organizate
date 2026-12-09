# Especificación funcional y técnica

## Sistema privado de gestión y búsqueda de información jurídica --- Perú

**Documento para Claude Code**\
**Versión:** 1.0\
**Estado:** Requisitos iniciales para diseño e implementación\
**Objetivo:** Construir un MVP funcional, seguro y ampliable de una
aplicación web para abogados y estudios jurídicos en Perú.

------------------------------------------------------------------------

# 1. Instrucciones generales para Claude Code

Actúa como arquitecto de software y desarrollador full-stack senior con
experiencia en Next.js, TypeScript, PostgreSQL, seguridad de
aplicaciones y sistemas SaaS multi-tenant.

Debes construir el producto descrito en este documento. No improvises
requisitos críticos ni desarrolles todo de golpe.

## 1.1 Reglas obligatorias de trabajo

1.  Antes de modificar archivos, inspecciona el repositorio y detecta si
    ya existe un proyecto.
2.  Si el repositorio está vacío, propone y crea la estructura inicial
    aprobada.
3.  No sobrescribas configuraciones, archivos ni funcionalidades
    existentes sin inspeccionarlos.
4.  Antes de cada fase, presenta un resumen de lo que implementarás y
    los archivos que probablemente modificarás.
5.  Implementa una fase a la vez. No avances a la siguiente hasta
    verificar la anterior.
6.  No crees botones, formularios, filtros ni enlaces que aparenten
    funcionar y no tengan implementación real.
7.  No uses datos personales reales en seeders, pruebas, capturas ni
    documentación. Utiliza datos ficticios claramente identificados.
8.  No expongas información personal en logs, mensajes de error, URLs,
    telemetría ni herramientas de analítica.
9.  No confíes en validaciones del cliente: valida nuevamente en el
    servidor.
10. No permitas que el cliente determine el `lawFirmId`, el rol o los
    permisos efectivos de una operación. Obtén el contexto autorizado
    desde la sesión y la base de datos.
11. Escribe código tipado, mantenible, modular y documentado donde sea
    necesario.
12. Ejecuta lint, verificación de tipos, pruebas y build al finalizar
    cada fase.
13. Si una dependencia o API cambió, verifica su documentación oficial y
    usa una versión estable compatible. No inventes APIs.
14. Si detectas una contradicción entre requisitos, detente y plantea la
    decisión necesaria.
15. Mantén un archivo `IMPLEMENTATION_STATUS.md` con fases completadas,
    decisiones, pendientes, comandos ejecutados y problemas conocidos.
16. Mantén un archivo `DECISIONS.md` para decisiones arquitectónicas
    relevantes.
17. No afirmes que una funcionalidad está terminada si no ha sido
    probada.
18. Prioriza seguridad, exactitud de los datos y facilidad de uso sobre
    efectos visuales.

## 1.2 Primera respuesta requerida

Antes de programar, entrega:

-   Resumen de requisitos.
-   Arquitectura propuesta.
-   Modelo de datos y relaciones.
-   Estrategia de aislamiento multi-tenant.
-   Estrategia de cifrado y gestión de claves.
-   Estrategia de almacenamiento privado.
-   Estrategia de OCR y revisión humana.
-   Riesgos técnicos, legales y operativos.
-   Estructura de carpetas.
-   Dependencias propuestas y motivo de cada una.
-   Plan de pruebas.
-   Plan de implementación por fases.

No empieces a desarrollar los módulos hasta completar este análisis.

------------------------------------------------------------------------

# 2. Visión y objetivo del producto

Construir una aplicación web privada que permita a abogados y estudios
jurídicos:

-   Registrar personas involucradas en procesos judiciales.
-   Guardar y recuperar los datos de identificación que el usuario esté
    autorizado a tratar y consultar.
-   Asociar personas con uno o varios expedientes o casos.
-   Registrar el rol procesal de cada persona en cada caso.
-   Guardar documentos relacionados con personas y expedientes.
-   Registrar información manualmente o mediante fotografías/documentos.
-   Extraer datos de documentos mediante OCR y permitir su corrección
    antes de guardar.
-   Buscar rápidamente por DNI, nombres, apellidos, número de
    expediente, etiquetas y contexto del caso.
-   Mantener la información separada por estudio jurídico.
-   Controlar quién puede consultar, crear, modificar, exportar o
    eliminar información.

La aplicación **no debe acceder automáticamente al CEJ ni automatizar
consultas en sistemas judiciales**. Su función es organizar información
que el estudio jurídico haya obtenido y esté autorizado a tratar. No
debe presentarse como una herramienta oficial del Poder Judicial.

## 2.1 Problema que resuelve

Un abogado puede necesitar consultar repetidamente datos de una persona
para realizar gestiones o consultas en sistemas judiciales. Esos datos
pueden encontrarse dispersos entre fotografías, documentos, expedientes,
mensajes o archivos.

La aplicación debe reducir el tiempo de búsqueda al permitir guardar una
ficha de persona y reutilizarla en distintos expedientes autorizados.

## 2.2 Principio central

La unidad principal de información es la **persona**. Una persona puede
estar relacionada con múltiples expedientes y tener un rol diferente en
cada uno.

El expediente contiene el contexto jurídico y relaciona a todas las
personas y documentos pertinentes.

No se debe duplicar una persona cada vez que aparece en un nuevo
expediente.

------------------------------------------------------------------------

# 3. Alcance del producto

## 3.1 MVP obligatorio

La primera versión utilizable debe incluir:

1.  Autenticación.
2.  Estudios jurídicos y miembros.
3.  Dashboard.
4.  Registro, consulta, edición y desactivación de personas.
5.  Registro, consulta, edición y cierre/archivo de expedientes.
6.  Relación entre personas y expedientes con rol procesal.
7.  Búsqueda por DNI, nombres, apellidos y número de expediente.
8.  Campo de contexto del expediente.
9.  Etiquetas y filtros básicos.
10. Control de acceso por estudio jurídico.
11. Auditoría de operaciones sensibles.
12. Protección de datos desde el diseño.

## 3.2 Funcionalidades posteriores

No son necesarias para completar el primer MVP, pero la arquitectura
debe permitir agregarlas:

-   OCR de DNI y otros documentos.
-   Subida y gestión documental avanzada.
-   Búsqueda semántica.
-   Sugerencias de casos similares.
-   Notificaciones y recordatorios.
-   Importación/exportación controlada.
-   Suscripciones y facturación SaaS.
-   Aplicación móvil o PWA.

## 3.3 Fuera de alcance inicial

-   Presentar escritos judiciales.
-   Consultar o modificar expedientes directamente en sistemas del Poder
    Judicial.
-   Automatizar el acceso al CEJ.
-   Almacenar contraseñas de plataformas judiciales.
-   Emitir asesoría legal automática.
-   Determinar automáticamente quién tiene la razón en un proceso.
-   Compartir datos entre estudios jurídicos sin autorización y
    fundamento válido.

------------------------------------------------------------------------

# 4. Usuarios, organizaciones y permisos

El sistema debe ser multi-tenant desde el inicio.

## 4.1 Conceptos

-   **Usuario:** persona que inicia sesión.
-   **Estudio jurídico (`LawFirm`):** organización propietaria del
    espacio de trabajo.
-   **Membresía (`LawFirmMember`):** relación de un usuario con un
    estudio jurídico y su rol.
-   **Datos del estudio:** personas, expedientes, documentos y etiquetas
    pertenecientes a ese estudio.

Un usuario puede pertenecer a uno o varios estudios jurídicos. El
usuario selecciona el estudio activo, pero el servidor debe comprobar
que realmente tiene membresía y permisos.

## 4.2 Roles iniciales

### Administrador

-   Gestionar los datos del estudio.
-   Invitar y desactivar miembros.
-   Asignar roles.
-   Consultar, crear y modificar personas, expedientes y documentos.
-   Consultar auditoría.
-   Configurar el estudio.

### Abogado

-   Consultar información autorizada.
-   Crear y modificar personas.
-   Crear y modificar expedientes.
-   Asociar participantes y documentos.
-   No administrar miembros ni configuración crítica, salvo permiso
    explícito.

### Asistente

-   Registrar personas y documentos.
-   Registrar expedientes si se le autoriza.
-   Consultar la información necesaria para sus tareas.
-   No administrar miembros ni permisos.

### Solo lectura

-   Consultar personas, expedientes y documentos autorizados.
-   No crear, editar, eliminar, exportar ni revelar datos protegidos
    salvo permiso explícito.

## 4.3 Autorización

-   Aplicar autorización en el servidor en cada operación.
-   No basta con ocultar botones en el frontend.
-   Verificar la membresía activa y el permiso requerido en cada lectura
    y escritura.
-   Denegar por defecto.
-   Un usuario de un estudio no puede acceder a datos de otro
    modificando IDs en la URL o el cuerpo de una petición.
-   Las consultas deben filtrar por el estudio activo autorizado.
-   Crear pruebas automatizadas de aislamiento entre estudios.

------------------------------------------------------------------------

# 5. Requisitos funcionales

## 5.1 Autenticación y cuenta

-   Inicio y cierre de sesión.
-   Recuperación de contraseña mediante flujo seguro.
-   Verificación de correo electrónico si el proveedor elegido lo
    permite.
-   Sesiones seguras y expiración apropiada.
-   Protección contra intentos repetidos de inicio de sesión.
-   No almacenar contraseñas en texto plano.
-   Permitir cerrar sesiones cuando sea necesario.
-   No revelar si un correo existe al responder a solicitudes de
    recuperación.

La estrategia exacta de autenticación debe definirse en el diseño
técnico. Auth.js es una opción, pero se debe verificar su compatibilidad
y mantenimiento antes de adoptarlo.

## 5.2 Dashboard

Mostrar, según los permisos del usuario y el estudio activo:

-   Cantidad de personas registradas.
-   Cantidad de expedientes activos.
-   Cantidad de expedientes archivados.
-   Cantidad de documentos.
-   Registros recientes.
-   Expedientes actualizados recientemente.
-   Acceso rápido a crear persona.
-   Acceso rápido a crear expediente.
-   Buscador global.

No mostrar datos sensibles completos en tarjetas, widgets ni actividad
reciente.

## 5.3 Gestión de personas

Cada persona tendrá una ficha única dentro del estudio jurídico.

### Campos propuestos

  -----------------------------------------------------------------------
  Campo                   Tipo                    Reglas
  ----------------------- ----------------------- -----------------------
  `id`                    UUID                    Identificador interno

  `firstName`             Texto                   Obligatorio

  `lastName`              Texto                   Apellido paterno; según
                                                  formato de la persona

  `secondLastName`        Texto                   Opcional

  `documentType`          Enum                    DNI, CE, pasaporte,
                                                  otro

  `documentNumber`        Texto protegido         Obligatorio según tipo
                                                  documental

  `verificationCode`      Texto protegido         Opcional; solo si
                                                  corresponde y existe
                                                  base legítima para
                                                  guardarlo

  `birthDate`             Fecha                   Opcional

  `documentIssueDate`     Fecha                   Opcional

  `address`               Texto                   Opcional

  `phone`                 Texto                   Opcional

  `email`                 Texto                   Opcional

  `notes`                 Texto                   Opcional

  `createdAt`             Fecha/hora              Automático

  `updatedAt`             Fecha/hora              Automático

  `archivedAt`            Fecha/hora              Opcional
  -----------------------------------------------------------------------

Los nombres de los campos no deben asumir que todas las personas tienen
DNI peruano. El modelo debe admitir otros documentos de identidad.

### Reglas de negocio

-   La persona pertenece a un estudio jurídico.
-   Evitar duplicados dentro del mismo estudio mediante una estrategia
    segura de identificación.
-   No asumir que dos personas son iguales únicamente porque tienen
    nombres similares.
-   Al detectar un posible duplicado, mostrar una advertencia y permitir
    revisar la ficha existente.
-   No permitir que una edición accidental sobrescriba datos
    identificatorios sin confirmación.
-   Mantener fecha de creación y actualización.
-   Preferir archivado lógico frente a eliminación inmediata.
-   Permitir consultar los expedientes relacionados.
-   Permitir consultar documentos relacionados, sujeto a permisos.
-   Registrar en auditoría las consultas y revelaciones de campos de
    alta sensibilidad cuando corresponda.

### Visualización

-   En listados, mostrar el DNI enmascarado, por ejemplo `******34`.
-   Mostrar el dato completo solo mediante acción explícita y
    autorizada.
-   El código de verificación no debe aparecer en listados.
-   Evitar que datos identificatorios completos aparezcan en
    notificaciones o resultados de búsqueda globales.

## 5.4 Registro rápido de personas

Crear una pantalla o modal denominado **Registro rápido**.

Debe permitir:

1.  Ingresar datos manualmente.
2.  En una fase posterior, subir una fotografía o documento para OCR.
3.  Revisar y corregir campos.
4.  Comprobar posibles duplicados.
5.  Guardar la persona.
6.  Opcionalmente asociarla inmediatamente a un expediente y asignarle
    un rol.

No se debe obligar al usuario a completar todos los campos opcionales.

## 5.5 Gestión de expedientes

Cada expediente pertenece a un estudio jurídico.

### Campos propuestos

-   Identificador interno UUID.
-   Número de expediente.
-   Distrito judicial.
-   Juzgado.
-   Especialidad.
-   Materia.
-   Estado.
-   Descripción breve.
-   Contexto detallado.
-   Fecha de inicio o registro, si se conoce.
-   Fecha de creación.
-   Fecha de actualización.
-   Fecha de archivo, si corresponde.

### Estados sugeridos

-   Activo.
-   En seguimiento.
-   Suspendido.
-   Concluido.
-   Archivado.

Los estados deben poder ampliarse sin alterar el historial.

### Contexto del caso

El campo `context` debe permitir texto libre para que el abogado
describa el caso con sus propias palabras.

Ejemplo ficticio:

> Proceso de alimentos iniciado por la parte demandante contra la parte
> demandada. El abogado necesita tener disponibles los datos de
> identificación de los participantes y los documentos relacionados.

El contexto debe: - Poder editarse. - Tener límites de longitud
razonables. - Ser buscable mediante palabras clave. - No incluir
información innecesaria o excesiva. - No convertirse automáticamente en
una fuente de conclusiones jurídicas.

### Reglas

-   Un expediente puede tener varios participantes.
-   Un expediente puede tener varios documentos.
-   Un expediente no debe duplicarse dentro del mismo estudio sin
    advertencia.
-   El número de expediente puede tener distintos formatos; no imponer
    una expresión regular excesivamente restrictiva sin validar los
    formatos reales.
-   Permitir archivar sin borrar el historial.

## 5.6 Participantes del expediente

Implementar una entidad intermedia `CaseParticipant`.

Campos:

-   `id`
-   `caseId`
-   `personId`
-   `role`
-   `notes`
-   `createdAt`
-   `updatedAt`

Roles iniciales:

-   Demandante.
-   Demandado.
-   Denunciante.
-   Denunciado.
-   Agraviado.
-   Investigado.
-   Imputado.
-   Acusado.
-   Tercero.
-   Representante.
-   Otro.

El rol debe pertenecer a la relación persona-expediente, no a la ficha
global de la persona.

Una persona puede tener roles distintos en distintos expedientes. Una
persona también puede tener más de una participación si el caso lo
requiere, pero se debe prevenir la duplicación accidental de la misma
relación.

## 5.7 Buscador global

El buscador es una funcionalidad central y debe ser rápido, tolerante y
sencillo.

### Búsquedas iniciales

-   Número de documento.
-   Nombres.
-   Apellidos.
-   Nombre completo.
-   Número de expediente.
-   Materia.
-   Etiquetas.
-   Palabras del contexto del expediente.

### Requisitos de experiencia

-   Disponible desde el dashboard y la navegación principal.
-   Debe permitir buscar sin conocer el módulo exacto.
-   Mostrar resultados agrupados: personas, expedientes y documentos.
-   Mostrar solo información que el usuario tenga permiso de consultar.
-   Resaltar coincidencias.
-   Permitir abrir la ficha correspondiente.
-   Incluir paginación o carga progresiva.
-   Mostrar estados de carga, sin resultados y error.
-   Evitar mostrar datos identificatorios completos en el desplegable de
    sugerencias.

### Requisitos técnicos

-   Indexar campos de búsqueda apropiados.
-   Normalizar consultas de texto y espacios.
-   Evaluar búsqueda insensible a mayúsculas y acentos.
-   Usar índices adecuados en PostgreSQL.
-   Aplicar límites de resultados y rate limiting.
-   No permitir búsquedas que atraviesen estudios jurídicos.
-   No registrar la consulta si contiene datos personales en logs
    ordinarios.

### Búsqueda semántica futura

Preparar una interfaz de servicio desacoplada para añadir embeddings y
pgvector posteriormente.

Ejemplo futuro de consulta:

> "El caso de alimentos de María contra Juan".

La búsqueda semántica es una mejora futura, no requisito para el primer
MVP. No enviar documentos personales a servicios externos de IA sin
evaluación legal, contractual y de seguridad, y sin la autorización/base
jurídica correspondiente.

## 5.8 Gestión documental

Cada documento podrá asociarse a una persona, un expediente o ambos,
según corresponda.

### Metadatos

-   Nombre.
-   Tipo.
-   Descripción.
-   Fecha del documento, si se conoce.
-   Fecha de subida.
-   Usuario que lo subió.
-   Persona relacionada, opcional.
-   Expediente relacionado, opcional.
-   Clave/ruta privada del objeto almacenado.
-   Tipo MIME verificado.
-   Tamaño.
-   Hash de integridad, si se implementa.

### Tipos iniciales

-   Documento de identidad.
-   Demanda.
-   Denuncia.
-   Resolución.
-   Notificación.
-   Contrato.
-   Escrito.
-   Otro.

### Seguridad documental

-   Almacenamiento privado, nunca en una carpeta pública.
-   Descarga mediante URL firmada de corta duración o endpoint
    autenticado.
-   Comprobar autorización antes de entregar el archivo.
-   Validar tamaño, extensión y MIME real.
-   Generar nombres internos aleatorios; no usar el nombre original como
    ruta.
-   Rechazar archivos ejecutables y formatos no permitidos.
-   Considerar análisis antimalware.
-   No exponer la ruta interna del almacenamiento.
-   Evitar previsualizaciones inseguras.
-   Cifrar el almacenamiento y las copias de seguridad.
-   Definir política de retención y eliminación.

## 5.9 OCR y extracción de datos

El OCR se implementará después de que el registro manual esté estable.

### Flujo requerido

1.  El usuario elige un archivo o toma una fotografía.
2.  El sistema valida tipo, tamaño y formato.
3.  El archivo se almacena temporalmente de forma privada.
4.  Se ejecuta el motor OCR.
5.  El sistema obtiene texto y posibles campos.
6.  Los campos se muestran en un formulario editable.
7.  Cada campo debe indicar si fue detectado y, cuando sea posible, su
    nivel de confianza.
8.  El usuario revisa y corrige.
9.  El usuario confirma explícitamente.
10. Solo entonces se crea o actualiza la persona.
11. El sistema comprueba posibles duplicados.
12. El archivo temporal se elimina según la política de retención
    definida, salvo que el usuario decida conservarlo como documento
    autorizado.

### Tecnología

-   Evaluar Tesseract.js para un primer prototipo.
-   Encapsular el motor OCR detrás de una interfaz de servicio para
    poder sustituirlo.
-   No asumir que Tesseract leerá correctamente todos los formatos de
    DNI.
-   Considerar orientación, reflejos, baja resolución, sombras, recortes
    y documentos antiguos.
-   El OCR no debe inventar valores para campos no detectados.
-   Si un campo es ambiguo, dejarlo vacío y solicitar revisión.
-   No guardar automáticamente información sin confirmación humana.

### Seguridad OCR

-   Validar archivos antes de procesarlos.
-   Limitar tamaño, dimensiones y tiempo de procesamiento.
-   Evitar procesar archivos arbitrarios o potencialmente maliciosos.
-   No enviar imágenes a servicios externos sin autorización y
    evaluación de privacidad.
-   No incluir el texto OCR en logs.
-   Eliminar archivos temporales conforme a la política establecida.

------------------------------------------------------------------------

# 6. Modelo de datos propuesto

Claude debe revisar y ajustar este modelo antes de crear migraciones. No
debe implementarlo literalmente sin evaluar restricciones, índices y
estrategia de cifrado.

## 6.1 Entidades principales

### `User`

-   `id`
-   `name`
-   `email`
-   `passwordHash` si se usa autenticación propia
-   `emailVerifiedAt`
-   `createdAt`
-   `updatedAt`

### `LawFirm`

-   `id`
-   `name`
-   `createdAt`
-   `updatedAt`

### `LawFirmMember`

-   `id`
-   `lawFirmId`
-   `userId`
-   `role`
-   `status`
-   `createdAt`
-   `updatedAt`

Restricción única sugerida: combinación `lawFirmId + userId`.

### `Person`

-   `id`
-   `lawFirmId`
-   `firstName`
-   `lastName`
-   `secondLastName`
-   `documentType`
-   `documentNumberCiphertext`
-   `documentNumberLookupHash`
-   `verificationCodeCiphertext`
-   `birthDateCiphertext` si se determina que requiere cifrado de campo
-   `documentIssueDateCiphertext` si se determina que requiere cifrado
    de campo
-   `addressCiphertext` si se determina que requiere cifrado de campo
-   `phoneCiphertext` si se determina que requiere cifrado de campo
-   `emailCiphertext` si se determina que requiere cifrado de campo
-   `notes`
-   `createdAt`
-   `updatedAt`
-   `archivedAt`

La implementación debe definir con claridad qué campos se cifran y cómo
se realiza la búsqueda exacta sin almacenar el DNI en claro. Un hash
determinista/HMAC con clave separada puede permitir búsquedas exactas,
pero no debe usarse un hash simple sin clave para números de documento
de baja entropía.

### `Case`

-   `id`
-   `lawFirmId`
-   `caseNumber`
-   `judicialDistrict`
-   `court`
-   `specialty`
-   `subject`
-   `status`
-   `description`
-   `context`
-   `createdAt`
-   `updatedAt`
-   `archivedAt`

### `CaseParticipant`

-   `id`
-   `lawFirmId` si se requiere para reforzar aislamiento y restricciones
-   `caseId`
-   `personId`
-   `role`
-   `notes`
-   `createdAt`
-   `updatedAt`

Las relaciones deben impedir asociar accidentalmente una persona de un
estudio a un expediente de otro. Evaluar claves foráneas compuestas o
una estrategia equivalente.

### `Document`

-   `id`
-   `lawFirmId`
-   `caseId` opcional
-   `personId` opcional
-   `uploadedByUserId`
-   `name`
-   `type`
-   `description`
-   `storageKey`
-   `mimeType`
-   `sizeBytes`
-   `checksum`
-   `createdAt`
-   `updatedAt`
-   `deletedAt`

Validar que el documento y sus relaciones pertenezcan al mismo estudio.

### `Tag`

-   `id`
-   `lawFirmId`
-   `name`
-   `color`
-   `createdAt`

### `PersonTag`

-   `personId`
-   `tagId`

### `CaseTag`

-   `caseId`
-   `tagId`

### `AuditLog`

-   `id`
-   `lawFirmId`
-   `userId`
-   `action`
-   `entityType`
-   `entityId`
-   `timestamp`
-   `metadata` sin información personal sensible innecesaria

No almacenar valores anteriores o nuevos de DNI, códigos, fechas de
nacimiento ni contenido documental en el registro de auditoría.

## 6.2 Restricciones e índices

Evaluar e implementar:

-   Índices por `lawFirmId`.
-   Índices de búsqueda para nombres y apellidos.
-   Índices para número de expediente.
-   Índices únicos compuestos cuando sean apropiados.
-   Índice para hash/HMAC de documento por estudio y tipo documental.
-   Restricciones de integridad entre entidades.
-   Índices para estado y fecha de actualización.
-   Índices para relaciones frecuentes.

No imponer unicidad global a datos que solo deben ser únicos dentro de
un estudio.

------------------------------------------------------------------------

# 7. Seguridad, privacidad y cumplimiento en Perú

Este sistema tratará datos personales de terceros y documentos de
identidad. La seguridad y privacidad son requisitos de producto, no
tareas opcionales.

El diseño debe considerar la Ley N.º 29733, Ley de Protección de Datos
Personales, su reglamento vigente y las disposiciones aplicables de la
Autoridad Nacional de Protección de Datos Personales.

Claude no debe dar por sentado que el abogado puede almacenar cualquier
dato por el solo hecho de tener acceso a un expediente. Antes de usar el
sistema en producción, el responsable del proyecto debe obtener revisión
legal especializada sobre la finalidad, base jurídica, proporcionalidad,
deber de información, conservación, derechos de los titulares,
encargados, transferencias y obligaciones registrales que correspondan.

## 7.1 Principios

-   Minimización: guardar únicamente los datos necesarios para una
    finalidad definida.
-   Finalidad: no reutilizar información para fines incompatibles.
-   Acceso limitado: cada usuario accede solo a lo necesario.
-   Exactitud: permitir rectificación y registrar cambios relevantes.
-   Conservación limitada: definir cuándo archivar o eliminar.
-   Confidencialidad: impedir divulgación no autorizada.
-   Responsabilidad demostrada: mantener documentación y evidencias de
    controles.

## 7.2 Controles técnicos mínimos

-   Cifrado en tránsito mediante HTTPS.
-   Cifrado de campos sensibles en reposo.
-   Gestión de claves fuera del repositorio y fuera de la base de datos.
-   Claves distintas para cifrado y búsqueda determinista.
-   Rotación y procedimiento de recuperación de claves.
-   Control de acceso por rol y estudio.
-   Auditoría de acciones sensibles.
-   Rate limiting.
-   Protección CSRF cuando corresponda al mecanismo de autenticación.
-   Protección contra XSS, SQL injection y SSRF.
-   Validación de entrada con esquemas compartidos.
-   Cabeceras de seguridad.
-   Cookies `HttpOnly`, `Secure` y `SameSite` apropiadas.
-   Gestión segura de errores.
-   Copias de seguridad cifradas y pruebas de restauración.
-   Política de retención y eliminación.
-   Gestión de incidentes.
-   Dependencias actualizadas y análisis de vulnerabilidades.

## 7.3 Datos de alta sensibilidad funcional

El código de verificación del documento y los datos que permitan superar
validaciones de identidad deben tratarse con especial cautela:

-   No mostrarlos por defecto.
-   No incluirlos en resultados del buscador.
-   No copiarlos automáticamente al portapapeles.
-   Exigir permiso específico para revelarlos.
-   Registrar la revelación en auditoría.
-   No usarlos para autenticar al usuario en la aplicación.
-   No almacenarlos si no existe una finalidad legítima, necesaria y
    documentada.
-   Evaluar si el producto realmente necesita conservarlos.

## 7.4 Separación entre estudios

La separación multi-tenant es crítica:

-   Todas las entidades de negocio deben pertenecer a un estudio o
    derivar inequívocamente de uno.
-   Toda consulta debe limitarse al estudio activo autorizado.
-   Las operaciones deben validar las relaciones entre IDs.
-   Las descargas deben verificar permisos y pertenencia.
-   Las pruebas deben intentar acceder desde el estudio A a recursos del
    estudio B.
-   Considerar políticas de seguridad a nivel de fila (RLS) en
    PostgreSQL como defensa adicional, si la arquitectura y el ORM lo
    permiten de manera segura.

------------------------------------------------------------------------

# 8. Interfaz y experiencia de usuario

## 8.1 Dirección visual

Crear una interfaz profesional, sobria, moderna y minimalista, apropiada
para un entorno jurídico.

Referencias de calidad visual: - Linear. - Notion. - Dashboards SaaS
modernos.

No copiar literalmente sus interfaces.

## 8.2 Navegación

Sidebar:

-   Dashboard.
-   Personas.
-   Expedientes.
-   Documentos.
-   Registro rápido.
-   Configuración.

En la parte superior:

-   Buscador global.
-   Estudio jurídico activo.
-   Perfil de usuario.
-   Cerrar sesión.

## 8.3 Pantallas necesarias

### Login

-   Correo.
-   Contraseña.
-   Recuperar contraseña.
-   Estados de validación y error.

### Dashboard

-   Indicadores.
-   Actividad reciente sin datos sensibles.
-   Accesos rápidos.
-   Búsqueda global.

### Personas

-   Tabla/listado.
-   Búsqueda.
-   Filtros.
-   Paginación.
-   Crear persona.
-   Ver ficha.
-   Editar.
-   Archivar.

### Ficha de persona

-   Datos personales con enmascaramiento.
-   Acción autorizada para revelar datos protegidos.
-   Expedientes relacionados.
-   Documentos relacionados.
-   Observaciones.
-   Historial de actividad permitido.

### Expedientes

-   Tabla/listado.
-   Filtros.
-   Crear expediente.
-   Ver expediente.
-   Editar.
-   Archivar.

### Ficha de expediente

-   Datos generales.
-   Contexto.
-   Participantes y roles.
-   Documentos.
-   Etiquetas.
-   Historial de actividad.

### Registro rápido

-   Formulario compacto.
-   Detección de duplicados.
-   Asociación opcional a expediente.

### Documentos

-   Listado.
-   Filtros.
-   Subida.
-   Asociación a persona/expediente.
-   Descarga autorizada.

## 8.4 Requisitos de usabilidad

-   Diseño responsive para escritorio, tablet y móvil.
-   Formularios claros y agrupados.
-   Etiquetas y ayudas comprensibles en español.
-   Fechas con formato local legible.
-   Confirmación antes de acciones destructivas.
-   Toasts para resultados.
-   Estados de carga y error.
-   Estados vacíos que expliquen cómo comenzar.
-   Accesibilidad básica: foco visible, labels, contraste y navegación
    por teclado.
-   No depender exclusivamente del color para indicar estados.

Idioma inicial: español. Zona horaria configurable, con `America/Lima`
como valor inicial. Guardar fechas y horas de forma consistente en la
base de datos.

------------------------------------------------------------------------

# 9. Arquitectura técnica recomendada

## 9.1 Stack inicial

-   Next.js App Router.
-   React.
-   TypeScript con modo estricto.
-   PostgreSQL.
-   Prisma ORM.
-   Tailwind CSS.
-   shadcn/ui.
-   React Hook Form.
-   Zod.
-   Biblioteca de autenticación elegida tras revisar compatibilidad y
    mantenimiento.
-   Almacenamiento de objetos privado compatible con S3.
-   Motor OCR desacoplado, inicialmente Tesseract.js si las pruebas lo
    justifican.
-   Vitest o Jest para pruebas unitarias, según compatibilidad.
-   Playwright para pruebas end-to-end.

No instalar dependencias innecesarias. Verificar versiones estables y
compatibilidad antes de instalar.

## 9.2 Organización sugerida

``` text
src/
  app/
    (auth)/
      login/
      register/
      forgot-password/
    (dashboard)/
      dashboard/
      personas/
      expedientes/
      documentos/
      registro-rapido/
      configuracion/
    api/
  components/
    ui/
    layout/
    dashboard/
    persons/
    cases/
    documents/
    search/
  modules/
    auth/
    law-firms/
    persons/
      actions/
      services/
      schemas/
      types/
      components/
    cases/
      actions/
      services/
      schemas/
      types/
      components/
    documents/
    search/
    ocr/
    audit/
  lib/
    prisma.ts
    auth/
    security/
    encryption/
    storage/
    validations/
  hooks/
  types/

prisma/
  schema.prisma
  migrations/
  seed.ts

tests/
  unit/
  integration/
  e2e/

docs/
  ARCHITECTURE.md
  SECURITY.md
  DATA_MODEL.md
  DECISIONS.md
  IMPLEMENTATION_STATUS.md
```

La estructura es orientativa. Si se propone otra, justificarla y
mantener separación clara de responsabilidades.

## 9.3 Reglas de implementación

-   Usar Server Components por defecto cuando sea apropiado.
-   Usar Client Components solo cuando se necesite interacción del
    navegador.
-   Usar Server Actions o Route Handlers de acuerdo con el caso.
-   Separar validación, autorización, lógica de negocio y acceso a
    datos.
-   No consultar Prisma directamente desde componentes de presentación.
-   Evitar lógica duplicada.
-   Centralizar autorización y contexto del estudio.
-   No exponer secretos al bundle del cliente.
-   Usar variables de entorno validadas al iniciar.
-   No confiar en IDs ni roles enviados por el cliente.

------------------------------------------------------------------------

# 10. Búsqueda y rendimiento

-   Las búsquedas habituales deben responder rápidamente con volúmenes
    normales de un estudio.
-   Implementar paginación en listados.
-   Evitar consultas N+1.
-   Seleccionar únicamente los campos necesarios.
-   No recuperar códigos ni campos cifrados en búsquedas generales.
-   Aplicar debounce en el frontend.
-   Aplicar límites en backend.
-   Crear índices medidos y justificados.
-   Usar transacciones para operaciones relacionadas.
-   Preparar pruebas con datos ficticios de volumen razonable.

La búsqueda por DNI debe realizarse mediante un mecanismo seguro
compatible con el cifrado. No descifrar todos los registros para
encontrar coincidencias.

------------------------------------------------------------------------

# 11. Pruebas y criterios de aceptación

Cada módulo debe tener pruebas antes de marcarse como terminado.

## 11.1 Autenticación

-   Un usuario no autenticado no puede acceder al dashboard.
-   Un usuario puede iniciar y cerrar sesión.
-   Una sesión expirada no permite operaciones protegidas.
-   La recuperación de contraseña no revela si una cuenta existe.

## 11.2 Multi-tenancy

-   Un usuario del estudio A puede consultar únicamente datos
    autorizados del estudio A.
-   No puede consultar personas del estudio B modificando una URL.
-   No puede descargar documentos del estudio B.
-   No puede asociar personas de A a expedientes de B.
-   Las operaciones de escritura también verifican el estudio activo.

## 11.3 Personas

-   Crear persona con datos válidos.
-   Validar campos obligatorios.
-   Rechazar formato inválido de documento cuando corresponda.
-   Detectar posibles duplicados.
-   Editar persona.
-   Archivar persona.
-   Mostrar DNI enmascarado.
-   Revelar campos protegidos únicamente con permiso.
-   No incluir campos sensibles en logs.

## 11.4 Expedientes

-   Crear expediente.
-   Editar expediente.
-   Archivar expediente.
-   Buscar por número.
-   Buscar por contexto.
-   Evitar duplicados accidentales.
-   Ver participantes autorizados.

## 11.5 Participantes

-   Asociar persona a expediente.
-   Asignar rol.
-   Cambiar rol.
-   Retirar relación sin borrar la persona.
-   Evitar relaciones entre estudios distintos.
-   Permitir que una persona tenga distintos roles en diferentes casos.

## 11.6 Documentos

-   Subir archivo permitido.
-   Rechazar archivo excesivo o no permitido.
-   Descargar con permiso.
-   Rechazar descarga sin permiso.
-   Verificar pertenencia al estudio.
-   No exponer ruta interna.

## 11.7 OCR

-   Procesar imagen de prueba ficticia.
-   Mostrar resultados editables.
-   Permitir corregir errores.
-   No guardar sin confirmación.
-   Manejar documento ilegible.
-   Manejar campos no detectados.
-   No inventar datos.

## 11.8 Calidad general

Antes de completar cada fase ejecutar:

-   Linter.
-   Typecheck.
-   Pruebas unitarias.
-   Pruebas de integración pertinentes.
-   Pruebas E2E pertinentes.
-   Build de producción.

Corregir errores antes de avanzar.

------------------------------------------------------------------------

# 12. Fases de implementación

## Fase 0 --- Análisis y diseño

Entregables: - Arquitectura. - Modelo de datos. - Estructura de
carpetas. - Matriz de permisos. - Estrategia multi-tenant. - Estrategia
de cifrado. - Estrategia de almacenamiento. - Plan de pruebas. - Lista
de riesgos y decisiones pendientes.

No desarrollar funcionalidades todavía.

## Fase 1 --- Inicialización

-   Crear o revisar proyecto Next.js.
-   Configurar TypeScript estricto.
-   Configurar Tailwind y componentes.
-   Configurar variables de entorno.
-   Configurar PostgreSQL.
-   Configurar Prisma.
-   Configurar lint, typecheck y pruebas.
-   Crear documentación base.

Criterio de salida: aplicación ejecuta localmente, conecta a la base de
datos y compila.

## Fase 2 --- Datos y multi-tenancy

-   Implementar modelos.
-   Implementar migraciones.
-   Implementar seeders ficticios.
-   Crear usuario, estudio y membresías.
-   Implementar contexto de estudio activo.
-   Implementar funciones centrales de autorización.
-   Implementar pruebas de aislamiento.

Criterio de salida: los datos de dos estudios de prueba permanecen
completamente separados.

## Fase 3 --- Autenticación y permisos

-   Login.
-   Logout.
-   Recuperación de contraseña.
-   Sesiones.
-   Roles.
-   Protección de rutas.
-   Autorización en servidor.

Criterio de salida: rutas y operaciones protegidas correctamente.

## Fase 4 --- Personas

-   Listado.
-   Registro.
-   Ficha.
-   Edición.
-   Archivado.
-   Detección de duplicados.
-   Enmascaramiento de datos.
-   Cifrado y búsqueda segura de identificadores.

Criterio de salida: ciclo completo de gestión de personas probado.

## Fase 5 --- Expedientes y participantes

-   Listado.
-   Registro.
-   Ficha.
-   Edición.
-   Archivado.
-   Contexto.
-   Asociación de participantes.
-   Roles procesales.
-   Expedientes relacionados en ficha de persona.

Criterio de salida: relaciones muchos-a-muchos funcionan y respetan el
aislamiento.

## Fase 6 --- Buscador global

-   Búsqueda por documento.
-   Búsqueda por nombre.
-   Búsqueda por expediente.
-   Búsqueda por contexto y etiquetas.
-   Resultados agrupados.
-   Filtros y paginación.
-   Pruebas de permisos y rendimiento.

Criterio de salida: búsqueda útil y segura sin revelar campos
protegidos.

## Fase 7 --- Documentos

-   Subida.
-   Validación.
-   Almacenamiento privado.
-   Asociación a personas y expedientes.
-   Descarga autorizada.
-   Auditoría.
-   Retención y eliminación.

Criterio de salida: ciclo documental seguro probado.

## Fase 8 --- OCR

-   Interfaz de carga.
-   Validación de imagen.
-   Servicio OCR desacoplado.
-   Extracción de campos.
-   Revisión humana.
-   Corrección.
-   Detección de duplicados.
-   Confirmación y guardado.

Criterio de salida: el OCR nunca persiste información sin confirmación.

## Fase 9 --- Endurecimiento y preparación de producción

-   Revisión de seguridad.
-   Revisión de permisos.
-   Pruebas multi-tenant.
-   Pruebas de carga razonables.
-   Copias de seguridad y restauración.
-   Monitoreo sin datos sensibles.
-   Política de retención.
-   Documentación operativa.
-   Revisión legal y de privacidad.
-   Despliegue de staging.

Criterio de salida: checklist de producción completado y riesgos
documentados.

## Fase 10 --- Mejoras comerciales

-   Búsqueda semántica.
-   Planes y suscripciones.
-   Facturación.
-   Gestión avanzada de equipos.
-   Métricas agregadas.
-   PWA o aplicación móvil.
-   Integraciones futuras evaluadas individualmente.

------------------------------------------------------------------------

# 13. Variables de entorno

Crear `.env.example` sin secretos reales.

Incluir únicamente las variables necesarias para las tecnologías
finalmente elegidas, por ejemplo:

``` env
DATABASE_URL=
AUTH_SECRET=
APP_URL=
FIELD_ENCRYPTION_KEY=
LOOKUP_HMAC_KEY=
STORAGE_ENDPOINT=
STORAGE_REGION=
STORAGE_BUCKET=
STORAGE_ACCESS_KEY_ID=
STORAGE_SECRET_ACCESS_KEY=
```

Requisitos:

-   No subir `.env` al repositorio.
-   No incluir claves reales en documentación.
-   Validar variables al iniciar.
-   Usar secretos distintos por entorno.
-   Documentar generación, almacenamiento, rotación y recuperación de
    claves.
-   No usar valores de desarrollo en producción.

------------------------------------------------------------------------

# 14. Despliegue y operación

Preparar al menos tres entornos:

-   Desarrollo local.
-   Staging.
-   Producción.

Requisitos:

-   PostgreSQL administrado o correctamente mantenido.
-   Almacenamiento de objetos privado.
-   HTTPS.
-   Secretos gestionados por el proveedor.
-   Migraciones controladas.
-   Backups automáticos cifrados.
-   Pruebas periódicas de restauración.
-   Monitoreo de errores sin datos personales.
-   Procedimiento de incidentes.
-   Política de retención.
-   Procedimiento para exportación, rectificación y eliminación cuando
    corresponda.

No desplegar con datos reales hasta completar revisión de seguridad,
privacidad y obligaciones legales.

------------------------------------------------------------------------

# 15. Decisiones que deben quedar documentadas

Antes de implementar, Claude debe identificar y documentar estas
decisiones:

1.  Proveedor de PostgreSQL.
2.  Proveedor de almacenamiento privado.
3.  Solución de autenticación.
4.  Campos que se cifrarán.
5.  Mecanismo de búsqueda exacta de identificadores cifrados.
6.  Gestión y rotación de claves.
7.  Si el código de verificación es realmente necesario.
8.  Política de conservación de fotografías y documentos.
9.  Política de eliminación y archivado.
10. Matriz de permisos detallada.
11. Estrategia de aislamiento multi-tenant.
12. Motor OCR elegido y sus limitaciones.
13. Proveedor de correo para recuperación e invitaciones.
14. Estrategia de backups y restauración.
15. Requisitos legales que debe validar el responsable del producto.

No inventar respuestas para decisiones que requieran información del
propietario del producto o asesoría legal. Presentar opciones y
solicitar aprobación.

------------------------------------------------------------------------

# 16. Definición de terminado

Una funcionalidad solo se considera terminada cuando:

-   Está implementada de extremo a extremo.
-   Tiene validación en cliente y servidor.
-   Verifica permisos en servidor.
-   Respeta el aislamiento del estudio.
-   Maneja estados de carga, éxito y error.
-   Tiene pruebas relevantes.
-   No expone secretos ni datos sensibles.
-   Tiene interfaz responsive.
-   No contiene botones ficticios.
-   No rompe funcionalidades existentes.
-   Pasa lint, typecheck, tests y build.
-   Está documentada cuando corresponde.
-   Se actualizó `IMPLEMENTATION_STATUS.md`.

------------------------------------------------------------------------

# 17. Primera tarea para Claude Code

**Empieza únicamente por la Fase 0. No generes todavía todos los módulos
ni implementes el producto completo.**

Inspecciona el repositorio y presenta un documento de diseño que
incluya:

1.  Arquitectura técnica propuesta.
2.  Modelo Prisma completo preliminar.
3.  Diagrama textual de relaciones.
4.  Matriz de roles y permisos.
5.  Estrategia multi-tenant.
6.  Estrategia de cifrado y búsqueda de DNI.
7.  Estrategia de almacenamiento privado.
8.  Flujo de registro manual.
9.  Flujo OCR con confirmación humana.
10. Estructura de carpetas.
11. Dependencias propuestas.
12. Plan de pruebas.
13. Riesgos de seguridad y privacidad.
14. Decisiones que necesitan mi aprobación.

Al terminar, espera mi aprobación antes de pasar a la Fase 1.

**Objetivo final:** una aplicación jurídica privada, rápida, intuitiva,
segura y preparada para evolucionar a un SaaS para múltiples estudios
jurídicos en Perú.
