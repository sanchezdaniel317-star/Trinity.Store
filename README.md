# Trinity Store

Sitio web estático de Trinity Store (camisetas semi-oversize), desplegado en GitHub Pages
desde la rama `main` (raíz del repositorio):
https://sanchezdaniel317-star.github.io/Trinity.Store/

## Estructura

- `index.html` — página única con CSS y JS inline.
- `data.js` — catálogo (`window.PRODUCTS`), cargado con `defer`.
- `assets/` — imágenes `.webp` y fuentes `.woff2`. Las imágenes de producto tienen
  variantes `-400.webp` y `-800.webp` que el JS usa para `srcset`; si agregas o renombras
  una imagen, agrega también sus dos variantes.
- `404.html` — página de error personalizada de GitHub Pages.
- `.nojekyll` — evita el procesamiento con Jekyll en GitHub Pages.

## Verificación local

```bash
npm run check
```

Corre `check:encoding` (UTF-8 limpio) y `check:assets` (referencias existentes,
sensibles a mayúsculas, y variantes `-400`/`-800` de cada imagen de producto).
El workflow de GitHub Actions ejecuta lo mismo en cada push y pull request.

## Caché y despliegue

GitHub Pages fija `Cache-Control: max-age=600` y no permite personalizar headers.
Si reemplazas una imagen, `data.js` o cualquier asset manteniendo el mismo nombre,
los usuarios pueden ver la versión anterior hasta 10 minutos. Para evitarlo, cambia el
nombre del archivo o agrega `?v=2` a la referencia.

El `canonical` y las etiquetas Open Graph de `index.html` apuntan a la URL de GitHub
Pages. Si algún día se usa un dominio propio, actualízalos junto con el enlace de `404.html`.
