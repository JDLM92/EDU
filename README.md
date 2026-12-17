# Futuros Estratégicos para Negocios

Taller para docentes de la Escuela de Negocios de la UDEM. Jorge De la Mora, 14 y 15 de diciembre de 2026.

## Entrar al taller

Utiliza el enlace completo que comparte Jorge por Zoom. Cada docente trabaja en su navegador y puede exportar una copia editable de la bitácora. Si cambias de equipo, lleva la copia contigo y recupérala en la sesión. Para trabajar con las demostraciones basta con seguir la proyección.

## Operación

El sitio coordina el trabajo individual, la proyección y una consola de facilitación. El servidor entrega el contenido que corresponde a cada vista. Las respuestas de la bitácora permanecen en el dispositivo. En la revisión «Lunes en vivo», el grupo sigue las mismas láminas en la proyección y en Sesión hasta que toca trabajar. La primera respuesta se escribe una sola vez. El sondeo inicial se conserva únicamente en las versiones anteriores.

La aplicación utiliza Node.js 24, Vercel Functions y almacenamiento privado de Vercel Blob. La carpeta pública es `public`. El archivo de acceso y la revisión del curso se conservan cifrados fuera del repositorio. Publicar el código conserva la edición vigente. El responsable elige «Actualizar guion privado» en la consola para activar la nueva revisión de forma manual. La actualización conserva los enlaces y el avance de la sesión. Las licencias de los recursos están en `licencias`.

## Encuesta de salida

- Comparte solo `/encuesta`. Las tres preguntas cerradas requieren una elección. Los dos comentarios son opcionales.
- Abre `/resultados` con la clave específica de la encuesta. Se conserva fuera del repositorio. El panel consulta el servidor al entrar y al pulsar Actualizar. Permite descargar CSV con etiquetas completas y fechas de Monterrey.
- Cada respuesta se guarda en un objeto de Vercel Blob privado bajo `encuestas/negocios-dic26/v1/`. Los reintentos no sobrescriben el primer envío. La encuesta es de acceso público por enlace y no verifica la identidad de quien responde.
- El control de publicación `node pruebas/encuesta.mjs --probar-blob` usa exclusivamente un directorio aleatorio de prueba y elimina su propio registro sintético. Requiere acceso al almacén privado.
- Imagen de Rick González, [View of Monterrey (2015)](https://commons.wikimedia.org/wiki/File:View_of_Monterrey_(2015).jpg), recorte y resolución reducida, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- Al publicar en Vercel, las marcas opcionales `[verificar-encuesta]` y `[verificar-enlace]` en el mensaje del commit activan respectivamente la prueba de almacenamiento y la comprobación HTTP del sitio que está en línea. Sin esas marcas, el control local valida las funciones sin escribir datos ni llamar a servicios externos.
