# BCL Assessorament i Gestió Integral, S.L.P. — Sitio Web Corporativo Limpio

Proyecto local limpio, reproducible y accesible (WCAG 2.1 Nivel AA) construido con **Astro 5 + Tailwind CSS v4 + TypeScript** para replicar la arquitectura corporativa legítima de **BCL ASSESSORAMENT I GESTIO INTEGRAL, S.L.P.** (`https://bclassesessoria.com`) en español y catalán, descartando por completo cualquier ruta anómala o de spam heredada del WordPress/Elementor comprometido (como `/shop/items/` o `menu.aspx`).

## Rutas implementadas (7 URLs limpias)

- `/` — Inicio: propuesta de valor, servicios de asesoría fiscal, contable, laboral y mercantil, metodología, guías destacadas y CTA de contacto.
- `/blog/` — Listado de artículos y guías con filtro interactivo accesible por categoría.
- `/contacto/` — Formulario con validación accesible, datos del despacho, Aviso Legal (LSSI-CE) y Política de Privacidad (RGPD).
- `/consultoria-financiera-para-pymes-impulsa-la-salud-economica-de-tu-empresa/`
- `/asesoria-contable-para-autonomos-clave-para-fortalecer-tu-negocio/`
- `/alta-de-autonomos-online-paso-a-paso-con-seguridad/`
- `/servicios-de-nominas-y-seguros-sociales-para-pymes/`

## Requisitos y ejecución en local

Requiere **Node.js 20+** (probado en Node 24).

```bash
# Instalar dependencias
npm install

# Servidor de desarrollo local (http://localhost:4321)
npm run dev

# Compilar sitio estático, validar rutas/SEO/WCAG y generar sitemap.xml
npm run build

# Ejecutar solo validación de rutas internas y auditoría SEO/WCAG sobre dist/
npm run validate

# Regenerar solo sitemap.xml desde las rutas reales en dist/
npm run sitemap

# Verificación de tipos Astro + build + validación completa
npm run check

# Previsualizar el build estático final
npm run preview
```

> **Nota para Windows PowerShell:** si tu política de ejecución bloquea `npm.ps1`, utiliza `npm.cmd run dev`, `npm.cmd run build`, etc.

## Estructura del proyecto

- `astro.config.mjs` — Configuración estática (`trailingSlash: 'always'`) y dominio canónico configurable por variable `SITE_URL`.
- `src/data/site.json` — Identidad corporativa, navegación, datos de contacto y lista blanca `allowedRoutes`.
- `src/data/services.json` — Servicios de asesoría fiscal, contable, laboral y mercantil en español y catalán.
- `src/content/articles/*.md` — Artículos estructurados en Markdown con frontmatter validado mediante Zod (`src/content.config.ts`).
- `src/layouts/BaseLayout.astro` — Metadatos SEO (`title`, `description`, `canonical`, Open Graph, JSON-LD `AccountingService`, `BreadcrumbList` y `Article`), skip-link y selector bilingüe ES/CA.
- `src/components/` — `Header.astro`, `Breadcrumbs.astro` y `Footer.astro`.
- `scripts/validate-and-sitemap.mjs` — Script que valida enlaces internos, detecta patrones de spam, audita jerarquía de encabezados (`H1`–`H6`), `alt` en imágenes y enlaces descriptivos, y genera `dist/sitemap.xml` y `public/sitemap.xml`.
- `MIGRACION-WORDPRESS.md` — Mapa de marcadores `[WP_EXPORT:...]` para pegar el contenido definitivo exportado del WordPress/Elementor limpio.
