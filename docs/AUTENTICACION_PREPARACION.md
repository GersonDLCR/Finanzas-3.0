# Preparación de autenticación y aislamiento — E02-C

## Alcance

Actualización E02-D: se incorporó NextAuth 4.24.15, con ruta /api/auth/[...nextauth], pantalla /acceso y perfil /mi-perfil. La versión pública mantiene el flujo deshabilitado y no autentica personas hasta que el propietario configure y autorice las credenciales. El usuario no debe entregar contraseñas, códigos, claves privadas ni tokens por chat o repositorio. Los datos actuales permanecen ficticios en el navegador.

## Arquitectura objetivo (propuesta para siguiente implementación)

- Se adoptó NextAuth 4.24.15, versión estable declarada compatible con Next.js 16. No se desarrolla un flujo OAuth casero.
- Identidad: identificador interno inmutable; vínculo con proveedor por par issuer/sub o identificador estable verificado. Nunca unir cuentas automáticamente por coincidencia de correo; Apple puede usar retransmisión privada de correo.
- Sesión: cookie segura HttpOnly/Secure, política SameSite compatible con el flujo oficial (Apple puede usar callback POST), expiración, rotación, revocación y cierre de sesión. Validar state, nonce y PKCE cuando corresponda; ninguna credencial se expone al cliente. No confundir sesión con el espacio activo.
- Organización: identificador verificable, tipo, moneda funcional y zona; membresías por usuario y organización con rol, estado y trazabilidad. En servidor, resolver sesión y membresía activa en cada lectura, mutación, exportación y acceso por identificador. Denegación por defecto y controles de pertenencia del objeto a la organización solicitada. La función de referencia authorize exige actor y membresías confiables; no se usa como autorización real en el cliente.
- Roles iniciales propuestos: propietario, administrador, operador y consulta. El propietario controla miembros y propiedad; administrador administra operaciones y configuración; operador registra; consulta lee. Invitaciones, transferencias de propiedad, recuperación y MFA independiente del proveedor deberán implementarse y verificarse.
- Persistencia: interfaz de repositorio transaccional por organización; el filesystem de Vercel no es almacenamiento mutable durable. Antes de habilitar datos reales, decidir una solución durable compatible con Vercel y sin MySQL, con respaldo/restauración, restricciones, transacciones, auditoría y aislamiento. No migrar los datos de demo a un usuario real automáticamente.

## Configuración que deberá realizar el propietario

Para habilitar y comprobar el flujo ya integrado, sin compartir secretos:

1. Google: proyecto OAuth consent screen, cliente de tipo aplicación web, origen del dominio de producción y URI de retorno exacta del adaptador (por ejemplo, si se adopta la convención Auth.js, https://finanzas-gliwy-3.vercel.app/api/auth/callback/google). Completar configuración de usuarios de prueba o publicación según el caso.
2. Apple: equipo de Apple Developer con capacidad Sign in with Apple, App ID y Services ID para web, verificar dominio y registrar la URL de retorno exacta (por ejemplo, /api/auth/callback/apple si se adopta esa convención). Configurar Team ID, Key ID y clave de firma únicamente en almacenamiento de secretos. Gestionar renovación del client secret firmado según requisitos oficiales. La disponibilidad depende de la cuenta Apple Developer.
3. Vercel: variables de entorno server-only por ambiente, con nombres conforme a la biblioteca seleccionada. No usar NEXT_PUBLIC para secretos, ni publicar valores en GitHub. No autorizar callbacks de previews arbitrarias.
4. Verificar end-to-end con cuentas de prueba: éxito, rechazo, cancelación, sesión expirada, reautenticación, vinculación de cuentas y recuperación; probar acceso cruzado a objetos, roles, exportaciones y rutas directas.
5. Definir los otros proveedores concretos antes de habilitarlos; no listar como operativos los no configurados.

Las rutas de retorno indicadas corresponden al handler implementado. Se mantienen deshabilitadas mientras falten el interruptor explícito y credenciales válidas. No se modificaron cuentas Google, Apple ni configuraciones de Vercel en esta etapa. No copiar secretos a archivos de configuración públicos.


## Variables y estado E02-D

Usar .env.example solo como plantilla sin valores. Configurar NEXTAUTH_URL (origen exacto HTTPS de producción), NEXTAUTH_SECRET (secreto aleatorio, generado fuera del repositorio), GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET, APPLE_CLIENT_ID/APPLE_CLIENT_SECRET según el proveedor. El secreto Apple es un JWT firmado de vigencia limitada que debe rotarse. Activar GLIWY_AUTH_ENABLED=true únicamente tras revisar la configuración. No habilitar el flujo en previews con las credenciales de producción. Si faltan claves o el interruptor está apagado, el handler devuelve 503 y los proveedores no son clicables.

La sesión inicial usa JWT cifrado de una hora vía las cookies de la biblioteca; se comprueba el correo verificado del proveedor y no se almacenan tokens de acceso en el perfil. El cierre de sesión borra la cookie del navegador, pero no implica revocación centralizada de tokens robados; no es suficiente para manejar datos financieros reales. Los callbacks oficiales no se han probado por falta de credenciales. La prueba local con una sesión sintética cifrada comprueba únicamente la frontera de sesión y cierre, no el inicio OAuth. Se requerirá almacenamiento de identidad y sesión con revocación, recuperación, MFA, membresías y autorización servidor antes de activar datos reales.
