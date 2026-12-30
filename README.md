# AnimeLatinoHD para AnymeX y Mangayomi

Versión de pruebas 0.2.0. Proyecto independiente.

En Anime → Mangayomi agrega el índice estable de actualizaciones.

```
https://raw.githubusercontent.com/TheSiriusx/anymex-latinohd/main/anime_index.json
```

## Alcance

- La página de inicio usa /latinos. La búsqueda abarca el directorio general.
- Las fichas muestran metadatos y episodios publicados por la web. El listado puede incluir capítulos sin doblaje latino.
- Se admiten vídeos HTTPS directos del mismo sitio en elementos HTML de vídeo y medios autorizados mediante el manifiesto. El proveedor da preferencia al audio identificado como es-419 o es-MX.
- Los reproductores incrustados que requieren verificación humana no se reproducen dentro de la extensión. La extensión devuelve un aviso con la página del episodio. AnymeX puede ocultar ese aviso. No se automatiza la verificación.
- La marca NSFW es conservadora por los géneros presentes en el directorio.
- La aplicación envía las consultas de búsqueda y las páginas seleccionadas a AnimeLatinoHD.

## Pruebas

Node.js 22 o posterior. Ejecutar `npm run build` y `npm test`. Las pruebas automatizadas simulan las interfaces del puente. Se revisaron cuatro fichas reales y una página de episodio. Queda pendiente la validación en Android. No se verificó reproducción nativa real.

La compilación acepta un origen HTTPS opcional como argumento de scripts/build.mjs. authorized.json permite asociar contenidos autorizados a una ficha mediante path, title, authorization y episodes, con name, url y quality opcional. El manifiesto es público. No incluir secretos, credenciales, enlaces privados ni material sin autorización.
