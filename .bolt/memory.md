# Project memory

## Product intent & audience

- **ReparaCel / reparacionservice**: sistema de gestión de reparaciones de celulares para talleres/técnicos individuales.
- Funcionalidades: registro/inicio de sesión, CRUD de reparaciones, saldo pendiente, entrega/anulación de órdenes, búsqueda, filtros por estado, panel resumen, indicador de atrasos, aviso de expiración de sesión.
- Requisito original: guías separadas para **API REST en Spring Boot** y **app nativa Flutter con Postman y Render**. Versión web funcional construida primero como demostración.
- Contexto de examen: el usuario está trabajando con el proyecto Spring Boot (`reparacionservice`) en **Android Studio** y necesita que compile/ejecute correctamente.

## Brand personality & voice

- Herramienta práctica y de confianza para técnicos; comunicación al usuario en español, tono claro, orientado a pasos.

## Visual design & UX direction

- Interfaz web adaptable (responsive) para probar el flujo completo desde la vista previa.
- Panel resumen + listado filtrable; estados de orden (registro, edición, anulación, entrega) visibles en la UI.
- Aviso/indicador de expiración de sesión en pantalla.

## Decisions, constraints & rationale

- Versión web funcional primero para demostrar el flujo rápido; Spring Boot + Flutter nativo por separado.
- Autenticación con JWT; sesión persistente.
- Aislamiento de datos por técnico: cada usuario solo ve sus propias reparaciones.
- Acceso anónimo a las tablas cerrado (solo usuarios autenticados).
- Correcciones de compilación previas: definiciones de tipos de React y entorno de Vite.
- Diagnóstico de entorno Android Studio: error de Gradle por JDK no compatible; se instruyó configurar **Gradle JDK 17** (o 21 si el build.gradle lo exige) vía Settings > Build Tools > Gradle y sincronizar. Pendiente recibir `build.gradle(.kts)` para ajuste exacto.

## Open questions & assumptions

- ¿Se requieren las entregas separadas (Spring Boot API, Flutter nativo, Postman, Render) o la versión web basta?
- Se asume Spring Boot 3 → Java 17, salvo que el `build.gradle` indique otra versión.
- Falta el contenido del `build.gradle`/`build.gradle.kts` de `reparacionservice` para configurar con precisión.