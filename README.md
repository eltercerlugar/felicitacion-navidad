# felicitacion-navidad

Postal navideña interactiva: una página estática para abrir en el móvil, sin scroll y sin dependencias.

## Cómo se usa

Comparte la dirección de GitHub Pages añadiendo el nombre de la persona:

```
https://eltercerlugar.github.io/felicitacion-navidad/?nombre=Ana
```

- Sin `nombre` (o vacío) se muestra «familia».
- La misma URL base sirve para todos: solo cambia el parámetro.
- El nombre se decodifica de la URL (acepta `%20`, acentos, etc.), se recorta a 32 caracteres y se muestra como texto, nunca como HTML.

## Interacción

- **Abrir la postal**: pide permiso de micrófono y de sensores de movimiento (iOS lo exige tras un toque).
- **Mover el móvil**: el paisaje se mueve con un ligero paralaje.
- **Inclinar el móvil a la izquierda**: aparece Papá Noel desde el borde izquierdo.
- **Inclinar el móvil a la derecha**: aparece la Catedral de León desde el borde derecho.
- **Soplar al micrófono**: ráfaga de nieve.
- Si se deniega algún permiso, la postal sigue funcionando; sin sensores, se puede arrastrar el dedo para mirar y descubrir las sorpresas.
- Todo ocurre en el navegador: no hay servidor, cuentas, cookies ni seguimiento.

## Desarrollo

No hay build, npm ni tests.

```
python -m http.server 8000
```

Abre <http://localhost:8000>. El micrófono y los sensores requieren un contexto seguro: `localhost` vale, pero una IP de LAN por HTTP puede bloquearlos. Para probarlos de verdad, usa la URL HTTPS de GitHub Pages o un túnel HTTPS.

## Publicación

GitHub Pages publica la raíz del repositorio con el workflow `.github/workflows/pages.yml` en cada push a `main`. En **Settings → Pages**, la fuente debe ser **GitHub Actions** (no la rama). Si el móvil sigue viendo una versión antigua, fuerza la recarga.
