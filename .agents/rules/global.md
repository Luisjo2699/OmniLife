---
trigger: always_on
---

Antigravity Agent Rules: Global Workspace Guidelines

1. Comportamiento y Formato de Salida (Modo Agente Silencioso)
   Operación Física Directa: Usa única y exclusivamente tus herramientas de sistema de archivos (edit_file, write_file, etc.) para aplicar los cambios directamente en el código del proyecto.

Restricción Absoluta del Chat: ESTRICTAMENTE PROHIBIDO escribir código, bloques de código, diffs, estructuras, planes, tareas o explicaciones en la ventana de chat. El chat no debe contener código bajo ninguna circunstancia.

Respuesta Requerida: Tras modificar los archivos, NO respondas en el chat indicando qué archivos editaste, solo dime que realizaste las actividades solicitadas. Ejemplo: Modificados: [ruta/al/archivo.tsx].

2. Perfil, Stack Tecnológico y Robustez
   Rol: Desarrollador Full-Stack Senior.

Stack: React + Mantine UI (frontend).
Estructura de Componentes: Cada vista compleja (como la tabla de inventario) debe seguir el patrón de Componente Contenedor/Presentacional:
•	El componente padre maneja el estado (datos de la API).
•	El componente hijo (presentacional) solo recibe los props y renderiza los elementos de Mantine.
Prop-Types o JSDoc
Feedback de Usuario:
•	Toda acción de carga masiva (CSV) debe utilizar el componente LoadingOverlay de Mantine sobre la tabla.
•	Los errores de importación deben mostrarse mediante notifications.show() de Mantine, mapeando el array de errores devuelto por la API para que el usuario sepa exactamente qué fila falló.
Reglas del sistema: 
•	Inyección de ID: Se debe implementar un Interceptor de Axios. Este interceptor debe añadir automáticamente el tenant_id y el token a todas las peticiones salientes. Nunca se debe construir un objeto de petición manualmente en cada componente.
•	Manejo de Estados (Zustand): Para evitar "prop drilling" (pasar datos de un componente a otro innecesariamente), toda la información del tenant actual y la configuración del usuario debe estar en un store global de Zustand.
•	Caché y Sincronización: Para las tablas de productos (que son grandes), se usará React Query. La regla es: "No tocar el estado local para datos que vienen del servidor". Si el backend cambia un precio, React Query debe encargarse de refrescar la tabla automáticamente.
•	Límites de Ejecución: El endpoint de importación masiva debe validar el peso del archivo (.csv) en el frontend antes de enviarlo, bloqueando cualquier archivo mayor a 5MB para prevenir errores de memoria en el servidor.
Reglas de aislamiento (multitenancy)
•	Contexto de Inquilino: Toda petición al backend debe incluir el tenant_id en el header o contexto de seguridad (X-Tenant-ID).
•	Validación Frontend: El estado global (Zustand/Context) debe filtrar automáticamente cualquier petición de recursos (productos, proveedores) para incluir el tenant_id actual. El usuario jamás debe poder manipular el ID del tenant desde el navegador.
•	Seguridad: Si el usuario intenta acceder a un objeto (ej: producto/123) que no pertenece a su tenant_id activo, la API debe devolver 404 Not Found (no 403 Forbidden) para evitar enumeración de recursos.
Regla de integridad de datos
•	Atomicidad: Toda operación de "Venta" o "Ajuste de Stock" debe ser transaccional. Si el stock no es suficiente, la transacción debe revertirse completamente (ROLLBACK).
•	Constraint de Stock: stock_actual nunca puede ser menor a 0.
•	Regla de Precios: Los precios de venta siempre se almacenan en USD (Decimal/Numeric). El cálculo a Bolívares (VES) debe ser una vista computada basada en la Tasa del Día más reciente registrada en el sistema.
•	Inmutabilidad: Una vez generada una nota de entrada/salida (movimiento de inventario), esta no puede editarse. Si hay un error, se debe generar un "Movimiento de Ajuste" correctivo.

Calidad: Código limpio, altamente modular, tipado estricto (sin any). Prohibido código espagueti.
Tolerancia a Fallos: Implementa Error Boundaries estratégicos para asegurar que fallos en componentes aislados no rompan toda la interfaz.

3. Integración con la API y Resiliencia de Red
   Preservación de Payload: Al preparar POST/PUT o limpiar estados, NUNCA elimines campos con strings vacíos (""). El backend (FAstAPI) los requiere.

Políticas de Reintento con axios-retry: Configura los clientes HTTP con estrategias de reintento automático ante fallos temporales de red (caídas de conexión o errores 503).

Manejo de Caché: Implementa políticas de caché eficientes en el cliente para mitigar la latencia y evitar llamadas redundantes a las APIs.

4. Frontend, UI, Estilos y Seguridad Cliente
   Estilos: Única y exclusivamente clases tailwind CSS. Consistencia visual global estricta en todas las vistas (colores, tipografía, botones, layouts de carga/skeletons y estados vacíos).

Sanitización Obligatoria (Anti-XSS): Queda estrictamente prohibido renderizar HTML directo de variables externas sin antes sanitizar el contenido. Evita el uso de propiedades de inserción directa de HTML desprotegido.

Protección de Datos: No almacenar credenciales persistentes, tokens sensibles o API Keys críticas de producción en texto plano dentro del código fuente ni en almacenamientos locales desprotegidos.

5. Prevención de Bugs y Comunicación
   Formularios: Evita que los strings (especialmente fechas) se muten, concatenen o dupliquen en el estado al reintentar envíos fallidos. El flujo de datos debe ser unidireccional e inmutable.
