# Matriz de roles y permisos


| Permiso | admin | lawyer | assistant | read_only |
|---|:-:|:-:|:-:|:-:|
| person.read / case.read / document.read | ✓ | ✓ | ✓ | ✓ |
| person.create / person.update | ✓ | ✓ | ✓ | – |
| person.archive | ✓ | ✓ | – | – |
| person.reveal_protected (auditado) | ✓ | ✓ | ✓ | override |
| case.create / case.update | ✓ | ✓ | override | – |
| case.archive | ✓ | ✓ | – | – |
| participant.manage | ✓ | ✓ | ✓ | – |
| document.upload | ✓ | ✓ | ✓ | – |
| document.download | ✓ | ✓ | ✓ | override |
| document.delete | ✓ | ✓ | – | – |
| tag.manage | ✓ | ✓ | – | – |
| data.export | ✓ | override | – | – |
| audit.read | ✓ | – | – | – |
| member.manage / firm.settings | ✓ | – | – | – |

"override" = denegado por defecto, concedible por miembro vía `member_permission_override`. Implementación: `src/lib/auth/permissions.ts` (`role_permissions`, `has_permission()`, `require_permission()`), deny-by-default.


## Reglas
- Denegar por defecto: un permiso no listado está denegado.
- La autorización se evalúa **en el servidor** en cada lectura y escritura; ocultar botones es solo UX.
- El rol y el estudio activo se obtienen de la sesión + base de datos, nunca del cliente.
- Un miembro con estado distinto de `active` no tiene ningún permiso.
- Los overrides solo los administra un `admin` y se auditan.
