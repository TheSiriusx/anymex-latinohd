# AnimeLatinoHD — catálogo para AnymeX / Mangayomi
Versión de pruebas 0.1.2 (no estable). Proyecto independiente, no afiliado a AnimeLatinoHD.

## Instalar versión de pruebas
En AnymeX, agrega este índice en Extensions → Mangayomi → Add Repository:

`https://raw.githubusercontent.com/TheSiriusx/anymex-latinohd/main/anime_index.json`

No requiere GitHub Pages. El reproductor no está habilitado sin autorización.

## Estado
- 0.1.2: manejo de elementos DOM vacíos del puente real, búsqueda por h3, paginación por href y prioridad de coincidencia exacta.
- 0.1.1: normalización de rutas, enlace de ficha coherente y recuperación de coincidencia exacta por título.
- La página real /latinos fue accesible y se inspeccionó el HTML público el 30 de diciembre de 2026.
- Confirmados enlaces /anime/<slug>, tarjetas con h2, portada img y navegación de página; el buscador enlaza a /directorio?search=..., cuyas tarjetas usan h3.
- El directorio de búsqueda es general: no garantiza que todos los resultados tengan doblaje latino.
- La sección Latest usa el mismo orden que /latinos (no se verificó un orden de estrenos separado).
- Se muestra el nombre y la portada cuando se han cargado desde el catálogo. La ficha es mínima; no se extraen sinopsis, episodios ni reproductores de la web.
- El catálogo contiene géneros maduros, por eso la fuente se marca conservadoramente como NSFW.
- No se encontró evidencia de autorización de distribución de los episodios. La lista authorized.json está vacía por defecto: no habrá episodios reproducibles. Está prohibido añadir enlaces sin contar con autorización verificable para la integración.
- Trece pruebas locales con Client y Document simulados. No se probó la instalación en el ejecutable real de AnymeX, las peticiones HTTP del runtime ni la decodificación de vídeo. Esta publicación es preliminar, no una extensión funcional verificada.

## Estructura
- src/provider.js: clase DefaultExtension (MProvider).
- authorized.json: lista de episodios de medios directos autorizados, inicialmente vacía.
- scripts/build.mjs: valida el manifiesto y construye el índice y JS.
- anime_index.json: índice de anime estilo Mangayomi.
- javascript/anime/src/es/animelatinohd.js: artefacto generado.
- tests/provider.test.mjs: pruebas de contrato, con datos sintéticos.
- .github/workflows/test.yml: CI de GitHub Actions para comprobar cambios.

## Pruebas
Con Node.js 22 o posterior, sin dependencias npm:
```sh
npm run build
npm test
```

## Preparación de una versión estable (pendiente de comprobar AnymeX)
1. Crear un repositorio propio y alojar los archivos estáticos en un origen HTTPS al que se tenga acceso. Ejemplo hipotético: https://USUARIO.github.io/REPOSITORIO
2. Ejecutar `node scripts/build.mjs https://USUARIO.github.io/REPOSITORIO` y `npm test`. La URL de example.invalid del artefacto preliminar NO funciona; hace falta reemplazarla por el origen real.
3. Servir el índice, el icono y el JS en las mismas rutas generadas. Se puede usar GitHub Pages en un repositorio que se haya decidido publicar; para pruebas previas es preferible un entorno privado o temporal de HTTPS.
4. En AnymeX, abrir perfil → Extensions → repositorios → Mangayomi → Add Repository y añadir la dirección real terminada en /anime_index.json. Según la versión de AnymeX, confirmar que la fuente aparece y es instalable (si se oculta por NSFW, revisar las preferencias de visualización).
5. Abrir AnimeLatinoHD (catálogo), consultar página 1 y siguiente, buscar por texto y abrir una ficha. Validar que no se muestran episodios sin autorización.
6. Solo tras aportar un medio autorizado, usar una compilación de prueba para verificar que el reproductor puede abrirlo. Comprobar también el retorno de errores y la reconexión. Dejar constancia de la versión de la app y SO.
7. Publicar la versión estable únicamente si las comprobaciones de la app y las autorizaciones están resueltas.

## Integración de material autorizado
El mantenedor debe revisar documentalmente la autorización de cada material, incluida la reproducción en una aplicación de terceros. No es suficiente que un vídeo sea accesible gratuitamente. Este programa no puede verificar licencias automáticamente.
Si existe autorización, incorporar al manifiesto las fichas correspondientes con path (ruta /anime/...), title, authorization (referencia documental no confidencial), description opcional y episodes (name, url HTTPS directa a MP4, WebM o HLS, quality opcional). No incluir tokens, credenciales ni información privada. No se extraen URLs de terceros, no se ejecutan reproductores web ni se sortean protecciones.
Las pruebas usan solo una URL ficticia reservada, no se descargan ni reproducen vídeos.

## Referencias de formato
- https://github.com/Swakshan/mangayomi-swak-extensions/blob/main/CONTRIBUTING-JS.md
- https://github.com/Mallyd11/mangayomi-anime-extensions/blob/main/anime_index.json
- https://github.com/RyanYuuki/AnymeXExtensionRuntimeBridge

## Privacidad
La consulta de catálogo envía peticiones HTTP a AnimeLatinoHD, incluida la búsqueda solicitada. No se recopilan datos de usuario, ni se proporcionan credenciales o tokens.
