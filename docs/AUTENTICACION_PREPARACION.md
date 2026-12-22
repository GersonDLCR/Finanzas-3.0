# Preparación de autenticación y aislamiento — E02-C

## Alcance

La versión actual no inicia sesiones ni autentica personas. La pantalla de configuración indica Google, Apple y otros proveedores como pendientes. El usuario no debe entregar contraseñas, códigos, claves privadas ni tokens por chat o repositorio. Los datos actuales permanecen ficticios en el navegador.

## Arquitectura objetivo (propuesta para siguiente implementación)

- Adoptar una biblioteca mantenida de OAuth/OIDC compatible con la versión de Next.js; verificar sus versiones y documentación antes de instalarla. No implementar un flujo OAuth casero.
- Identidad: identificador interno inmutable; vínculo con proveedor por par issuer/sub o identificador estable verificado. Nunca unir cuentas automáticamente por coincidencia de correo; Apple puede usar retransmisión privada de correo.
- Sesión: cookie segura HttpOnly/Secure, política SameSite compatible con el flujo oficial (Apple puede usar callback POST), expiración, rotación, revocación y cierre de sesión. Validar state, nonce y PKCE cuando corresponda; ninguna credencial se expone al cliente. No confundir sesión con el espacio activo.
- Organización: identificador verificable, tipo, moneda funcional y zona; membresías por usuario y organización con rol, estado y trazabilidad. En servidor, resolver sesión y membresía activa en cada lectura, mutación, exportación y acceso por identificador. Denegación por defecto y controles de pertenencia del objeto a la organización solicitada. La función de referencia authorize exige actor y membresías confiables; no se usa como autorización real en el cliente.
- Roles iniciales propuestos: propietario, administrador, operador y consulta. El propietario controla miembros y propiedad; administrador administra operaciones y configuración; operador registra; consulta lee. Invitaciones, transferencias de propiedad, recuperación y MFA independiente del proveedor deberán implementarse y verificarse.
- Persistencia: interfaz de repositorio transaccional por organización; el filesystem de Vercel no es almacenamiento mutable durable. Antes de habilitar datos reales, decidir una solución durable compatible con Vercel y sin MySQL, con respaldo/restauración, restricciones, transacciones, auditoría y aislamiento. No migrar los datos de demo a un usuario real automáticamente.

## Configuración que deberá realizar el propietario

Solo después de seleccionar biblioteca, adaptar rutas y desplegar el flujo:

1. Google: proyecto OAuth consent screen, cliente de tipo aplicación web, origen del dominio de producción y URI de retorno exacta del adaptador (por ejemplo, si se adopta la convención Auth.js, https://finanzas-gliwy-3.vercel.app/api/auth/callback/google). Completar configuración de usuarios de prueba o publicación según el caso.
2. Apple: equipo de Apple Developer con capacidad Sign in with Apple, App ID y Services ID para web, verificar dominio y registrar la URL de retorno exacta (por ejemplo, /api/auth/callback/apple si se adopta esa convención). Configurar Team ID, Key ID y clave de firma únicamente en almacenamiento de secretos. Gestionar renovación del client secret firmado según requisitos oficiales. La disponibilidad depende de la cuenta Apple Developer.
3. Vercel: variables de entorno server-only por ambiente, con nombres conforme a la biblioteca seleccionada. No usar NEXT_PUBLIC para secretos, ni publicar valores en GitHub. No autorizar callbacks de previews arbitrarias.
4. Verificar end-to-end con cuentas de prueba: éxito, rechazo, cancelación, sesión expirada, reautenticación, vinculación de cuentas y recuperación; probar acceso cruzado a objetos, roles, exportaciones y rutas directas.
5. Definir los otros proveedores concretos antes de habilitarlos; no listar como operativos los no configurados.

Estas rutas son ejemplos de la arquitectura propuesta, **no existen todavía**. No se modificaron cuentas Google, Apple ni configuraciones de Vercel en esta etapa. No copiar secretos a archivos de configuración públicos.
