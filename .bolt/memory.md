# Project memory

## Product intent & audience

- **ReparaCel**: sistema de gestión de reparaciones de celulares para talleres/técnicos individuales.
- Funcionalidades: registro/inicio de sesión, CRUD de reparaciones, saldo pendiente, entrega/anulación de órdenes, búsqueda, filtros por estado, panel resumen, indicador de atrasos, aviso de expiración de sesión.
- Requisito original (no ejecutado aún): guías separadas para **API REST en Spring Boot** y **app nativa Flutter con Postman y Render**. Versión web funcional construida primero como demostración.

## Brand personality & voice

- Herramienta práctica y de confianza para técnicos; comunicación al usuario en español, tono claro y orientado a pasos.

## Visual design & UX direction

- Interfaz web adaptable (responsive) pensada para probar flujo completo desde la vista previa.
- Panel resumen + listado filtrable; estados de orden (registro, edición, anulación, entrega) visibles en la UI.
- Aviso/indicador de expiración de sesión en pantalla.

## Decisions, constraints & rationale

- Se eligió construir versión web funcional primero para demostrar el flujo completo rápidamente; Spring Boot + Flutter nativo quedan pendientes por separado.
- Autenticación con JWT; sesión persistente.
- Aislamiento de datos por técnico: cada usuario solo ve sus propias reparaciones.
- Se cerró acceso anónimo a las tablas (antes había permisos técnicos para visitantes aunque las políticas bloqueaban; ahora solo usuarios autenticados).
- Correcciones de compilación: faltaban definiciones de tipos de React y entorno de Vite; resueltas.

## Open questions & assumptions

- ¿El usuario requiere después las entregas separadas (Spring Boot API, Flutter nativo, Postman, Render) o la versión web basta?
- Qué stack/idioma prefieren los técnicos finales; sin guía de diseño visual explícita aún.