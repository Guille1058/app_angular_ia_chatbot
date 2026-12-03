# Instrucciones del proyecto

Este proyecto implementa una aplicación Angular de cuentacuentos conectada a
Gemini mediante un backend Node.js + Express. Consulta el [plan del proyecto](../plan.md)
para conocer el alcance, el flujo del chatbot y los criterios de aceptación.

## Arquitectura y chatbot

- Mantén la separación Angular → servicio HTTP → Express → SDK oficial
  `@google/genai`. Los componentes no deben llamar directamente al backend ni a
  Gemini.
- El chatbot está especializado en crear y ajustar cuentos infantiles. Usa el
  formulario estructurado para iniciar una historia; las peticiones posteriores
  deben conservar el contexto de esa historia y no convertirse en chat general.
- Define el prompt y las restricciones de generación en el servidor. Valida
  también en el servidor todos los campos y mensajes que provengan del cliente.
- No recojas ni almacenes datos personales reales o información sensible. Trata
  el nombre del protagonista como ficticio y mantén el contenido adecuado a la
  edad.
- Mantén la clave de Gemini en una variable de entorno del servidor. Nunca la
  incluyas en Angular, en respuestas HTTP, en logs ni en el repositorio; conserva
  `.env` fuera de Git y documenta las variables en `.env.example`.
- Gestiona explícitamente estados de carga y errores. Responde con códigos
  adecuados (`400` para entrada inválida y `5xx` para fallos del servidor) sin
  exponer detalles internos del proveedor.

## TypeScript y Angular

- Usa TypeScript estricto; evita `any` y prefiere tipos explícitos en los
  límites HTTP y de backend.
- Sigue la arquitectura standalone existente. Usa señales para estado local,
  `computed()` para valores derivados y `inject()` para dependencias.
- Mantén componentes pequeños, con una responsabilidad clara; concentra las
  peticiones HTTP en servicios singleton.
- Habilita HTTP con `provideHttpClient()` y carga las rutas de funcionalidades
  de forma diferida cuando corresponda.
- Prefiere formularios reactivos o Signal Forms según las capacidades
  disponibles en la versión instalada de Angular; valida entradas y ofrece
  errores asociados a sus campos.
- Usa el control de flujo nativo (`@if`, `@for`, `@switch`), enlaces `class` y
  `style`, y atributos `host` en lugar de `@HostBinding` o `@HostListener`.
- Importa únicamente las directivas y pipes que use cada plantilla; no importes
  `CommonModule` por defecto.
- Para imágenes estáticas, usa `NgOptimizedImage` cuando corresponda.

## Interfaz y accesibilidad

- Mantén una interfaz clara, adaptable y fácil de usar para familias y público
  infantil.
- Cumple WCAG 2.2 AA: etiquetas asociadas, navegación por teclado, foco visible,
  contraste suficiente, nombres accesibles y anuncios accesibles para carga,
  errores y respuestas nuevas.
- Presenta el cuento con título, párrafos y moraleja; no lo muestres como texto
  plano dentro de `<pre>`.

## Validación

- Desde `proyecto_chatbot/`, ejecuta `npm run build` y `npm test` para validar
  cambios del frontend.
- Añade o actualiza pruebas para validación, estados de interfaz, respuestas de
  error y cualquier comportamiento del chatbot que modifiques.
- Si cambias el backend, ejecuta también sus pruebas y documenta en el README
  cómo instalar y arrancar frontend y servidor.
