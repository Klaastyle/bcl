# Guía de Migración de Contenidos desde WordPress / Elementor

Este documento centraliza todos los marcadores `[WP_EXPORT:...]` repartidos por el proyecto para pegar el contenido definitivo y verificado tras limpiar el hosting original de WordPress/Elementor.

## 1. Configuración global y dominio

| Marcador | Archivo | Qué pegar / verificar |
| --- | --- | --- |
| `[WP_EXPORT:SITE_DOMAIN]` | `astro.config.mjs` y `src/data/site.json` | Confirmar si el dominio canónico definitivo es `https://bclassesessoria.com` o `https://bclassessoria.com`. |
| `[WP_EXPORT:CONTACT_DETAILS]` | `src/data/site.json` | Verificar dirección fiscal, teléfonos, correo corporativo y horarios exactos. |
| `[WP_EXPORT:NIF_EMPRESA]` | `src/data/site.json` | Insertar el NIF/CIF real de BCL ASSESSORAMENT I GESTIO INTEGRAL, S.L.P. |
| `[WP_EXPORT:DATOS_REGISTRO_MERCANTIL_BARCELONA]` | `src/data/site.json` | Insertar tomo, libro, folio, sección y hoja del Registro Mercantil. |

## 2. Páginas corporativas

| Marcador | Archivo | Qué pegar / verificar |
| --- | --- | --- |
| `[WP_EXPORT:HOME_HERO]` | `src/pages/index.astro` | Titular principal (`<h1>`) y propuesta de valor definitiva en ES/CA. |
| `[WP_EXPORT:HOME_SERVICIOS]` | `src/data/services.json` y `src/pages/index.astro` | Textos definitivos de asesoría fiscal, contable, laboral y mercantil. |
| `[WP_EXPORT:HOME_METODOLOGIA]` | `src/pages/index.astro` | Bloque de trayectoria, equipo o valores corporativos si existía en Elementor. |
| `[WP_EXPORT:HOME_CTA_CONTACTO]` | `src/pages/index.astro` | Copy del bloque de llamada a la acción final. |
| `[WP_EXPORT:BLOG_INDEX]` | `src/pages/blog/index.astro` | Texto introductorio del blog. |
| `[WP_EXPORT:FORM_ENDPOINT]` | `src/pages/contacto/index.astro` | Conectar el `submit` del formulario a un endpoint seguro (Worker, API propia o backend SMTP con protección antispam). |
| `[WP_EXPORT:AVISO_LEGAL]` | `src/pages/contacto/index.astro` | Texto completo del Aviso Legal (LSSI-CE). |
| `[WP_EXPORT:POLITICA_PRIVACIDAD]` | `src/pages/contacto/index.astro` | Texto completo de la Política de Privacidad (RGPD / LOPDGDD). |
| `[WP_EXPORT:FOOTER_CORPORATIVO]` | `src/components/Footer.astro` | Verificar pie de página y enlaces legales. |

## 3. Artículos del blog (Markdown en `src/content/articles/`)

Cada artículo respeta **exactamente el slug original limpio**. Al pegar el contenido desde WordPress/Elementor:
- **No añadas ningún `# H1`** dentro del cuerpo Markdown (la plantilla `src/pages/[slug].astro` ya renderiza el único `<h1>`).
- Usa solo `##` (`H2`) y `###` (`H3`) sin saltar niveles.
- Revisa que no queden shortcodes de Elementor ni enlaces inyectados de spam.

| Marcador | Archivo | Ruta generada |
| --- | --- | --- |
| `[WP_EXPORT:ARTICLE_CONSULTORIA_FINANCIERA]` | `src/content/articles/consultoria-financiera-para-pymes-impulsa-la-salud-economica-de-tu-empresa.md` | `/consultoria-financiera-para-pymes-impulsa-la-salud-economica-de-tu-empresa/` |
| `[WP_EXPORT:ARTICLE_ASESORIA_CONTABLE_AUTONOMOS]` | `src/content/articles/asesoria-contable-para-autonomos-clave-para-fortalecer-tu-negocio.md` | `/asesoria-contable-para-autonomos-clave-para-fortalecer-tu-negocio/` |
| `[WP_EXPORT:ARTICLE_ALTA_AUTONOMOS_ONLINE]` | `src/content/articles/alta-de-autonomos-online-paso-a-paso-con-seguridad.md` | `/alta-de-autonomos-online-paso-a-paso-con-seguridad/` |
| `[WP_EXPORT:ARTICLE_NOMINAS_SEGUROS_SOCIALES]` | `src/content/articles/servicios-de-nominas-y-seguros-sociales-para-pymes.md` | `/servicios-de-nominas-y-seguros-sociales-para-pymes/` |

## 4. Recomendaciones de limpieza SEO tras sustituir el WordPress comprometido

1. En el servidor web o CDN (Apache `.htaccess`, Nginx o Cloudflare Rules), responde con código HTTP **`410 Gone`** a todas las rutas de spam detectadas anteriormente (`/shop/*`, `/menu.aspx`, `/*.aspx`, `/*.php`) para acelerar su desindexación en Google Search Console.
2. Envía el nuevo `sitemap.xml` generado por `npm run build` en Google Search Console y solicita la eliminación temporal de los prefijos de spam antiguos.
3. Ejecuta `npm run check` antes de cada despliegue para confirmar 0 enlaces rotos, 0 rutas anómalas y cumplimiento estructural WCAG 2.1 AA.
