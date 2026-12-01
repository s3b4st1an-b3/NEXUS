# NEXUS — Beyond Gaming

Tienda frontend de demostración en español para descubrir videojuegos y películas digitales, guardar favoritos y recorrer una compra simulada en pesos colombianos. Next.js genera una exportación estática que se puede alojar en Sites o en un servidor estático.

## Empezar

Se requiere Node.js 22 y npm. En PowerShell, usa `npm.cmd` si la política de ejecución bloquea `npm.ps1`.

```bash
npm ci
npm run dev
```

El servidor de desarrollo queda en `http://localhost:3000`. Para comprobar la versión estática, ejecuta `npm run build` y `npm run preview` en ese orden. El directorio de publicación es `out/`.

| Comando             | Resultado                                           |
| ------------------- | --------------------------------------------------- |
| `npm run typecheck` | Verificación de TypeScript estricto                 |
| `npm run lint`      | ESLint y reglas de Next.js y React                  |
| `npm run format`    | Formato del código con Prettier                     |
| `npm test`          | Pruebas de dominio, catálogo y persistencia         |
| `npm run test:e2e`  | Playwright y axe sobre la exportación de producción |

Playwright usa el canal de Microsoft Edge disponible en el entorno de desarrollo. Ejecuta el build antes de las pruebas de navegador.

## Tecnologías y arquitectura

```text
src/app/                 Rutas App Router, metadatos y estilos
src/domain/              Productos, contratos de repositorio, precios y pedidos
src/application/         Búsqueda, filtros, relacionados y compra simulada
src/infrastructure/      Catálogo local y adaptador de LocalStorage
src/presentation/        Componentes React y store Zustand
public/images/           Arte WebP optimizado
scripts/                 Preparación de arte y servidor de verificación estática
tests/                   Pruebas unitarias y de navegador
```

El dominio usa tipos y funciones puras. El caso de uso de compra recibe un repositorio de catálogo por contrato. La presentación coordina las interacciones con React y Zustand. El checkout valida con React Hook Form y Zod. Tailwind CSS y CSS de componentes definen el diseño. Embla gestiona los carruseles, Lucide aporta los iconos y los paquetes Fontsource sirven Geist y Jersey 10 desde el sitio.

La página principal presenta el catálogo mediante una selección editorial, un carrusel de destacados, ofertas, cine, géneros y colecciones. Los filtros se reflejan en la URL y las fichas de los productos se exportan estáticamente. La demo declara `noindex` y bloquea el rastreo en `robots.txt`.

## Carrito y NEXUS Pay

La simulación acepta los cupones `NEXUS10` y `PORTAL15` para descuentos adicionales del 10 % y 15 %. Los cálculos se hacen en pesos enteros y los descuentos se redondean al peso. Cada producto representa una licencia individual.

Durante el checkout puedes usar un alias de prueba, elegir Tarjeta, PSE, Nequi, Daviplata o PayPal y seleccionar el resultado. Cada opción usa una cuenta ficticia predefinida. El alias solo se usa durante el flujo y se descarta al finalizar.

| Resultado | Pedido                | Carrito                      | Biblioteca                  |
| --------- | --------------------- | ---------------------------- | --------------------------- |
| Aprobado  | Guarda el comprobante | Retira los títulos comprados | Entrega los títulos de demo |
| Rechazado | Registra el intento   | Conserva los títulos         | Sin entrega                 |
| Pendiente | Registra el intento   | Conserva los títulos         | Sin entrega                 |
| Cancelado | Registra el intento   | Conserva los títulos         | Sin entrega                 |

Cada intento tiene un identificador único. Los reintentos que conservan ese identificador devuelven el mismo pedido. El checkout verifica que los títulos continúen en el carrito y usa Web Locks en navegadores compatibles para coordinar pagos entre pestañas.

## Persistencia local

`nexus:v1:commerce` guarda carrito, favoritos, cupón, historial y preferencias como una sola operación. La biblioteca se deriva de los pedidos aprobados para conservar la coherencia con el historial. La lectura valida el esquema y la versión con Zod. Ante JSON corrupto o una versión desconocida, vuelve a valores predeterminados. La hidratación ocurre después de montar el cliente y los eventos de almacenamiento sincronizan cambios entre pestañas. Si el navegador bloquea LocalStorage, la sesión usa memoria.

El perfil local almacena el alias elegido, avatar y preferencias. La newsletter guarda una preferencia booleana. El historial guarda únicamente identificador, títulos, total, método simulado, fecha y estado. No se solicitan credenciales ni se realizan cobros o entregas de contenido.

## Hero y recursos multimedia

`inspiracion.png` se incorporó como imagen de referencia y poster optimizado. El personaje de esa imagen se usa en el contexto de la demostración. Antes de un lanzamiento comercial, se debe contar con los derechos para el personaje, el arte de productos y el video.

El archivo local `video header.htm` corresponde a una página de Pinterest guardada con URLs `blob:` temporales. Los archivos del proyecto no incluían el video de NEXUS. La exportación usa el poster hasta que el archivo real esté en `public/videos/nexus.mp4` y se ejecute un nuevo build. El componente independiente del hero emplea GSAP y ScrollTrigger con desplazamiento reversible y limita actualizaciones a fotogramas del navegador. En móviles y con movimiento reducido se muestra la imagen estática. Para una edición orientada a scrubbing, usa un MP4 H.264 con faststart y fotogramas clave frecuentes.

Cada entrada de `src/infrastructure/data/catalog.json` registra la ficha oficial y la procedencia de portadas, banners y capturas disponibles. El arte principal de videojuegos procede de Steam, Xbox, Remedy y Minecraft. Las fichas de películas se obtuvieron de Apple TV y las portadas de Apple Lookup, 20th Century Studios y Sony Pictures. Cuando el distribuidor solo ofrece arte apaisado, NEXUS lo presenta recortado en la tarjeta. La compatibilidad de los juegos de Steam describe la edición de PC de la ficha. Precios, descuentos y orden editorial son demostrativos.

El catálogo queda incluido en el build. Para regenerarlo, ejecuta `python -m pip install Pillow` y luego `python scripts/prepare-media.py`. Esto consulta las fuentes registradas y comprime las imágenes a WebP. No requiere claves de API.

## Referencias de diseño

La sección «Sobre NEXUS» incorpora [el póster arcade de abirgfx](https://co.pinterest.com/pin/254946028904621135/). El cierre «Última partida» de la portada usa [este video de una sala arcade](https://co.pinterest.com/pin/254946028904621061/). GSAP controla el tiempo del video mediante scroll y permite recorrerlo en ambas direcciones. Si se pide movimiento reducido o se desactivan las animaciones desde Cuenta, el cierre ofrece controles de video convencionales. La misma preferencia oculta la mascota pixelada que recorre los bordes.

Los archivos originales descargados se guardan en `referencias/` como material de consulta. La demo enlaza las fuentes de los dos recursos integrados.

| Referencia                                                   | Principio aplicado                                   |
| ------------------------------------------------------------ | ---------------------------------------------------- |
| [NVIDIA](https://www.nvidia.com/es-la/)                      | Composición cinematográfica y jerarquía del hero     |
| [Sony Store Colombia](https://store.sony.com.co/)            | Precios, ofertas visibles y resumen de compra        |
| [Epic Games](https://www.epicgames.com/site/home?lang=es-ES) | Descubrimiento editorial y portadas de videojuegos   |
| [Razer](https://www.razer.com/latam-es)                      | Grandes superficies negras y un solo acento de marca |
| [GravaStar](https://www.gravastar.com/)                      | Arte futurista con protagonismo del producto         |
| [Logitech G](https://www.logitechg.com/es-ar)                | Navegación por categorías                            |
| [AULA](https://www.aulastar.com/)                            | Iluminación tecnológica RGB descrita en el brief     |
| [Attack Shark](https://attackshark.com/)                     | Campañas con acciones de compra y detalle            |
| [Steam](https://store.steampowered.com/?l=spanish)           | Filtros de catálogo, ofertas y biblioteca            |

La solicitud a AULA agotó el tiempo de respuesta. La referencia de Sony se validó también desde su tienda oficial. El tema NEXUS usa una paleta propia de negro y acento violeta, tipografía pixelada en titulares y composiciones editoriales distintas para catálogo y cine.

## Skills y pruebas

Se usaron UI UX Pro Max para jerarquía, contraste, controles táctiles y formularios, Scroll World para el manejo de video por scroll y Sites para abrir el proyecto existente y preparar la publicación estática. Las copias Markdown locales de UI UX Pro Max y Scroll World se usaron como guías. Composio y Remotion quedaron fuera de la implementación porque la demo no necesita integraciones ni generar un video.

Las pruebas unitarias cubren precios, cupones, pedidos idempotentes, entrega y validación de persistencia. Playwright cubre navegación, filtros, carruseles, compra, favoritos, carrito, historial y biblioteca. La suite revisa desbordamiento horizontal de 320 a 2560 px y usa axe en páginas representativas. La comprobación manual del scrubbing con el video real depende de recibir ese archivo.

Fase futura: integración de una experiencia inmersiva 3D mediante Three.js, pendiente de autorización.
