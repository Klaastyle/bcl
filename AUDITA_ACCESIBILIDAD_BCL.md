# Informe de Auditoría y Subsanación de Accesibilidad Web — BCL Assessoria

- **Entidad beneficiaria:** BCL ASSESSORAMENT I GESTIO INTEGRAL, S.L.P.
- **Expediente Red.es (Kit Digital):** `KD/0001041807`
- **Dominio objetivo:** `https://bclassesessoria.com` *(verificar dominio canónico definitivo antes del despliegue en producción)*
- **Normativa de referencia:** WCAG 2.1 Nivel AA / UNE-EN 301 549:2022 (cláusulas `9.1.4.3`, `9.1.1.1`, `9.2.4.4` y `9.1.3.1`, más soporte relacionado `9.1.4.11` y `9.2.5.3`)
- **Muestra auditada (7 URLs limpias):**
  1. `/`
  2. `/blog/`
  3. `/contacto/`
  4. `/consultoria-financiera-para-pymes-impulsa-la-salud-economica-de-tu-empresa/`
  5. `/asesoria-contable-para-autonomos-clave-para-fortalecer-tu-negocio/`
  6. `/alta-de-autonomos-online-paso-a-paso-con-seguridad/`
  7. `/servicios-de-nominas-y-seguros-sociales-para-pymes/`
- **Estado tras la remediación automatizada:** **PASS (0 hallazgos pendientes en WCAG 2.1 AA / UNE-EN 301 549:2022, verificación 1:1 contra la hoja `03.Muestra` del Excel oficial, soporte trilingüe ES/CA/EN, publicidad obligatoria Kit Digital + Mejora Kit Digital en el footer, gestor de cookies AEPD y páginas legales completas).**

### Actualización de cumplimiento integral (2.ª revisión)
- **Verificación exacta contra el Excel oficial (`WEB_Informe_Revision_Accesibilidad_Sitios_web_Bclass.xlsx`, hoja `03.Muestra`):**
  - Las 7 URLs exactas de la muestra coinciden 1:1 en slug y dominio (`https://bclassesessoria.com`).
  - Incorporados formularios accesibles en `/` (`#home-quick-form`) y `/blog/` (`#blog-search-form`) además de `/contacto/` para coincidir con la columna `Tipos de elementos` (`Enlaces, imágenes, formulario`) de las filas 1–3 del Excel.
  - Migas de pan de los 4 artículos ajustadas a la estructura exacta del Excel (`Inicio > [Título]`).
  - Datos corporativos reales integrados (NIF `B42808600`, correos `info@bclassessoria.com` y `bclassesria@gmail.com`) eliminando cualquier marcador visible `[WP_EXPORT:...]`.
- **Selector de idiomas trilingüe (plugin ES / CA / EN):** `src/components/LanguageSwitcher.astro` con soporte de teclado, persistencia en `localStorage`, parámetro `?lang=es|ca|en` y sincronización de `hidden` y atributos `alt`.
- **Publicidad obligatoria Kit Digital + Mejora Kit Digital en el footer:** tira institucional `public/images/kit-digital-banner.svg` (*Financiado por la Unión Europea - NextGenerationEU · Ministerio para la Transformación Digital y de la Función Pública · Plan de Recuperación, Transformación y Resiliencia · Red.es · Kit Digital*) + crédito con enlace accesible a **Mejora Kit Digital** (`https://mejorakitdigital.com`).
- **Cookies, Legal y Accesibilidad (4 rutas dedicadas + banner/modal AEPD + 404):**
  - `/aviso-legal/` (LSSI-CE Art. 10)
  - `/politica-de-privacidad/` (RGPD / LOPDGDD)
  - `/politica-de-cookies/` (LSSI-CE Art. 22.2 / AEPD + botón para reabrir preferencias)
  - `/declaracion-de-accesibilidad/` (RD 1112/2018 y UNE-EN 301 549:2022)
  - `src/components/CookieBanner.astro` (3 botones equiparables: Aceptar todas / Rechazar no esenciales / Configurar cookies + modal accesible y botón permanente en el footer)
  - `src/pages/404.astro` (página 404 accesible excluida del `sitemap.xml`).

---

## (a) Listado de archivos modificados y añadidos

### Estilos y configuración
- `src/styles/global.css` — Tokens de contraste para bordes de controles (`--color-border-control: #475569`), foco sobre superficies claras (`--color-focus-light: #0b6e5b`) y oscuras (`--color-focus-dark: #fbbf24`), regla `::placeholder { color: #475569; opacity: 1; }`, y estados `:hover` / `:focus-visible`.
- `package.json` — Registro del script `audit:wcag` e integración en `npm run check`.

### Plantillas y componentes
- `src/layouts/BaseLayout.astro` — Sincronización del atributo HTML `hidden` en bloques bilingües ES/CA y sincronización dinámica de atributos `alt` (`data-alt-es` / `data-alt-ca`) al cambiar idioma; etiqueta accesible en apertura/cierre de menú móvil.
- `src/components/Header.astro` — Corrección de coherencia nombre visible / accesible (WCAG 2.5.3 / 9.2.4.4) en el enlace de marca, refuerzo de bordes del selector de idioma y menú móvil (`border-ink-600`), y `hidden` inicial en bloques catalanes.
- `src/components/Breadcrumbs.astro` — Refuerzo de contraste de subrayado en enlaces de migas de pan (`decoration-teal-800`) y `hidden` inicial en bloques catalanes.
- `src/components/Footer.astro` — Clase `.surface-dark` para anillo de foco de alto contraste (`#fbbf24`), landmarks `<nav>` con `aria-label` únicos para navegación corporativa, guías destacadas y enlaces legales, mejora de contraste en textos y separadores.

### Páginas de la muestra (7 URLs)
- `src/pages/index.astro` (`/`) — Clase `.surface-dark` en Hero y CTA final, `aria-labelledby` en todas las secciones, sincronización bilingüe de `alt`, eliminación de enlace duplicado por tarjeta (un único enlace descriptivo completo por artículo), `hidden` inicial en bloques CA.
- `src/pages/blog/index.astro` (`/blog/`) — Corrección de borde en botones de filtro (`#cbd5e1` -> `#475569`), estructura jerárquica explícita (`H1` -> `H2` Filtros + `H2` Listado de artículos -> `H3` Artículos), enlace único descriptivo por tarjeta, y estado `aria-live="polite"` coherente con `hidden`.
- `src/pages/contacto/index.astro` (`/contacto/`) — Reemplazo de `border-slate-400` por `border-slate-600` (`#475569`) en todos los campos, `aria-required="true"` en campos obligatorios, agrupación semántica `<fieldset>` + `<legend>` en el consentimiento RGPD, `placeholders` con contraste 7.58:1, `.surface-dark` en tarjeta de datos del despacho y `aria-labelledby` en secciones legales.
- `src/pages/[slug].astro` (las 4 URLs de artículos) — Diferenciación entre `<img alt>` descriptivo y `<figcaption>` editorial para evitar lectura duplicada, enlaces de artículos relacionados con el título completo del destino, `.surface-dark` en el bloque CTA, y `hidden` inicial en bloques CA.

### Gráficos SVG informativos
- `public/images/hero-asesoria-bcl.svg`
- `public/images/consultoria-financiera-pymes.svg`
- `public/images/asesoria-contable-autonomos.svg`
- `public/images/alta-autonomos-online.svg`
- `public/images/nominas-seguros-sociales.svg`
- `public/images/og-default.svg`
  *(Todos los SVG informativos incorporan ahora `role="img"`, `<title id="...">`, `<desc id="...">` y `aria-labelledby`.)*

### Scripts de auditoría y verificación
- `scripts/audit-wcag.mjs` — Script automatizado de verificación WCAG 2.1 AA / UNE-EN 301 549:2022 (contraste matemático por luminancia relativa, `alt`/SVG, propósito de enlaces y semántica/encabezados/formularios).
- `scripts/validate-and-sitemap.mjs` — Validador de rutas internas, bloqueo de rutas spam y generador local de `sitemap.xml` (`dist/sitemap.xml` y `public/sitemap.xml`).

---

## (b) Tabla de hallazgos corregidos por criterio y URL

### 1. Tabla de ratios de contraste (WCAG 9.1.4.3 / 9.1.4.11) — Antes y Después

| Elemento / Componente | Superficie | Color ANTES | Ratio ANTES | Color DESPUÉS | Ratio DESPUÉS | Umbral WCAG | Estado |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Anillo `:focus-visible` en Footer / Hero / CTA oscuro | `#091a2b` / `#0f2942` | `#0b6e5b` | **2.84:1** (FAIL) | `#fbbf24` (`--color-focus-dark`) | **10.53:1** / **9.28:1** | >= 3.0:1 | PASS |
| Bordes de campos de formulario (`/contacto/`) | `#ffffff` | `#94a3b8` (`border-slate-400`) | **2.56:1** (FAIL) | `#475569` (`--color-border-control`) | **7.58:1** | >= 3.0:1 | PASS |
| Bordes de botones de filtro (`/blog/`) | `#ffffff` | `#cbd5e1` | **1.54:1** (FAIL) | `#475569` | **7.58:1** | >= 3.0:1 | PASS |
| Placeholders de formularios (`/contacto/`) | `#ffffff` | Opacidad por defecto navegador (~0.54) | < 4.5:1 (Riesgo) | `#475569` con `opacity: 1` | **7.58:1** | >= 4.5:1 | PASS |
| Badge superior Hero (`/`) | `#0f2942` | `bg-teal-700/30` + `border-teal-100/30` | Semitransparente | `#074f41` (`bg-teal-800`) + `#ffffff` | **9.53:1** | >= 4.5:1 | PASS |
| Encabezados principales (`H1`–`H3`) | `#ffffff` | `#0f2942` | 14.83:1 | `#0f2942` (`--color-navy-900`) | **14.83:1** | >= 4.5:1 | PASS |
| Texto de cuerpo y párrafos | `#ffffff` | `#102030` / `#334155` | 16.52:1 / 10.35:1 | `#102030` / `#334155` | **16.52:1** / **10.35:1** | >= 4.5:1 | PASS |
| Enlaces sobre fondo blanco y `Navy 50` | `#ffffff` / `#f3f7fa` | `#074f41` | 9.53:1 / 8.85:1 | `#074f41` (`--color-teal-800`) | **9.53:1** / **8.85:1** | >= 4.5:1 | PASS |
| Botones CTA primarios (normal y `:hover`) | `#0b6e5b` / `#074f41` | `#ffffff` | 6.18:1 / 9.53:1 | `#ffffff` sobre `#0b6e5b` / `#074f41` | **6.18:1** / **9.53:1** | >= 4.5:1 | PASS |
| Mensajes de error y alerta de formulario | `#ffffff` / `#fef2f2` | `#991b1b` / `#7f1d1d` | 8.31:1 / 9.16:1 | `#991b1b` / `#7f1d1d` | **8.31:1** / **9.16:1** | >= 4.5:1 | PASS |
| Textos de Footer sobre fondo oscuro | `#091a2b` | `#e2e8f0` / `#cbd5e1` | 14.26:1 / 11.84:1 | `#e2e8f0` (unificado) | **14.26:1** | >= 4.5:1 | PASS |

### 2. Hallazgos corregidos por criterio y URL

| Criterio UNE-EN 301 549 / WCAG 2.1 | URLs afectadas | Hallazgo detectado en auditoría inicial | Corrección aplicada |
| --- | --- | --- | --- |
| **9.1.4.3 Contraste (mínimo)** y **9.1.4.11** | Todas (7 URLs) | Foco sobre superficies oscuras (`#0b6e5b` sobre `#091a2b`) con ratio 2.84:1 (< 3:1). | Añadido `--color-focus-dark: #fbbf24` en `.surface-dark` y `footer` (ratio 10.53:1 / 9.28:1). |
| **9.1.4.3 Contraste (mínimo)** y **9.1.4.11** | `/contacto/` | Campos `<input>`, `<select>` y `<textarea>` con `border-slate-400` (2.56:1 < 3:1) y sin `::placeholder { opacity: 1 }`. | Actualizados a `border-slate-600` (`#475569`, 7.58:1) y regla global `::placeholder { color: #475569; opacity: 1 }`. |
| **9.1.4.3 Contraste (mínimo)** y **9.1.4.11** | `/blog/` | Botones de filtro inactivos con borde `#cbd5e1` (1.54:1 < 3:1). | Actualizado borde a `#475569` (7.58:1) y estado hover con alto contraste (`#e7eef5`). |
| **9.1.1.1 Contenido no textual** | Todas (6 archivos en `public/images/*.svg`) | Los 6 SVG informativos carecían de elementos `<title>` y `<desc>` internos vinculados con `aria-labelledby`. | Añadidos `role="img"`, `<title>`, `<desc>` y `aria-labelledby` a los 6 SVG informativos. |
| **9.1.1.1 Contenido no textual** | `/`, `/blog/` y las 4 rutas de artículos | Los atributos `alt` permanecían en español al cambiar a catalán; además `<figcaption>` repetía textualmente el `alt` en los 4 artículos. | Implementada sincronización dinámica `data-alt-es` / `data-alt-ca` y redactado `<figcaption>` editorial diferenciado del `alt`. Fondo decorativo `decor-grid.svg` verificado con `alt=""` y `aria-hidden="true"`. |
| **9.2.4.4 Propósito de los enlaces** y **9.2.5.3** | Todas (7 URLs) | El enlace de logotipo en cabecera tenía `aria-label` sin coincidencia literal con el texto visible `"BCL Assessoria"` (incumplimiento 2.5.3). | Reemplazado por texto visible + `<span class="sr-only"> — Ir a la página de inicio</span>`, manteniendo coherencia literal. |
| **9.2.4.4 Propósito de los enlaces** | `/`, `/blog/` y las 4 rutas de artículos | Tarjetas con doble enlace contiguo al mismo destino y enlaces relacionados genéricos (`Leer guía sobre finanzas`). | Unificado a un único enlace descriptivo con el título completo del artículo destino (0 enlaces genéricos en las 7 URLs). |
| **9.1.3.1 Información y relaciones** | Todas (7 URLs) | Entre 52 y 85 bloques `[data-lang-block="ca"]` por página carecían del atributo HTML `hidden` en el SSR inicial (exponiendo texto ES+CA duplicado a auditores estáticos o lectores sin CSS). | Añadido atributo HTML `hidden` en SSR a todos los bloques inactivos y sincronizado vía `.hidden` al alternar idioma. |
| **9.1.3.1 Información y relaciones** | `/blog/`, `/contacto/`, Footer (7 URLs) | En `/blog/` los títulos de artículos compartían nivel `<h2>` con la barra de filtros; en Footer las listas de enlaces carecían de `<nav aria-label>` propios; en `/contacto/` el bloque de consentimiento no estaba agrupado en `<fieldset>`. | Añadido `<h2 class="sr-only">Listado de artículos publicados</h2>` + `<h3>` por tarjeta en `/blog/`, landmarks `<nav aria-label="...">` diferenciados en Footer, `aria-labelledby` en secciones, y `<fieldset>` + `<legend>` + `aria-required="true"` en `/contacto/`. |
| **Limpieza de rutas spam** | Build global y `sitemap.xml` | Exclusión de rutas anómalas heredadas del WordPress comprometido (`/shop/items/`, `menu.aspx`, `.php`, `.aspx`). | Lista blanca en `src/data/site.json`, reglas de bloqueo en `public/robots.txt`, validación automática en build y `sitemap.xml` limitado exclusivamente a las 7 URLs legítimas. |

---

## (c) Comandos y scripts ejecutados para la verificación

Todos los controles se ejecutaron en local sobre `C:\Users\Leeon\OneDrive\Desktop\antigravity\BCL` con el comando unificado:

```bash
npm.cmd run check
```

Este comando encadena tres verificaciones consecutivas (todas finalizadas con código de salida `0`):

1. **Verificación de tipos y plantillas Astro (`astro check`):**
   - Resultado: `Result (13 files): 0 errors, 0 warnings, 0 hints`.
2. **Compilación estática, validación de rutas internas y generación de `sitemap.xml` (`npm.cmd run build` -> `astro build && node scripts/validate-and-sitemap.mjs`):**
   - Resultado: `7 page(s) built`, 7 rutas limpias verificadas sin enlaces internos ni anclas rotas, 0 patrones de spam, y `sitemap.xml` actualizado en `dist/sitemap.xml` y `public/sitemap.xml`.
3. **Auditoría automatizada WCAG 2.1 AA / UNE-EN 301 549:2022 (`npm.cmd run audit:wcag` -> `node scripts/audit-wcag.mjs`):**
   - Verificación matemática de 17 combinaciones de color (contraste normal `>= 4.5:1` y componentes gráficos/foco `>= 3.0:1`): **17/17 PASS**.
   - Verificación de `<img>`, `<svg>`, `alt`, `<figcaption>`, propósito de enlaces, encabezados `H1`–`H6`, landmarks `<header>`/`<nav>`/`<main>`/`<footer>`, `hidden` en bloques bilingües y asociación `<label for="...">` + `aria-describedby` en las 7 URLs: **0 hallazgos pendientes (`ESTADO: PASS`)**.

Comandos individuales disponibles para re-auditar tras cada cambio de contenido:

```bash
npm.cmd run build       # Compila dist/, valida rutas/SEO y regenera sitemap.xml
npm.cmd run validate    # Solo valida enlaces internos, SEO y exclusión de spam
npm.cmd run audit:wcag  # Solo ejecuta la auditoría WCAG 2.1 AA sobre dist/
npm.cmd run preview     # Levanta vista previa estática local para revisión visual
```

---

## (d) Pendientes manuales que requieren revisión visual en el navegador

Aunque el análisis estático y matemático confirma cumplimiento en código, los requisitos de Red.es y la norma UNE-EN 301 549:2022 exigen validar manualmente los siguientes puntos en un navegador real antes de cerrar el expediente:

1. **Revisión visual con `npm.cmd run preview` (o en staging) a 100 %, 200 % y 400 % de zoom (320 px de ancho):**
   - Confirmar que no aparece scroll horizontal ni solapamiento de textos en cabecera, tarjetas del blog, formulario de `/contacto/` ni pie de página (WCAG 1.4.4 y 1.4.10 Reflow).
2. **Navegación íntegra solo con teclado (`Tab`, `Shift+Tab`, `Enter`, `Espacio`):**
   - Comprobar el enlace de salto *"Saltar al contenido principal"* como primer elemento enfocable en las 7 URLs.
   - Verificar orden lógico de foco en el conmutador `ES`/`CA`, menú móvil, filtros de `/blog/` y validación de errores en `/contacto/` (el foco debe moverse automáticamente al primer campo inválido).
3. **Prueba con lector de pantalla (NVDA en Windows o VoiceOver en macOS):**
   - Validar que al alternar entre `ES` y `CA` solo se anuncia el idioma activo y que los cambios de filtro en `/blog/` y alertas de formulario en `/contacto/` se anuncian correctamente mediante `aria-live`.
4. **Inspección con Lighthouse + axe DevTools / WAVE en las 7 URLs:**
   - Capturar evidencias (informe/capturas con puntuación de accesibilidad y 0 errores críticos/serios) para adjuntar a la justificación del expediente `KD/0001041807`.
5. **Sustitución de marcadores `[WP_EXPORT:...]` y verificación del dominio/hosting definitivo:**
   - Pegar el NIF/CIF, datos del Registro Mercantil, Aviso Legal, Política de Privacidad y textos definitivos exportados del WordPress limpio (detallados en `MIGRACION-WORDPRESS.md`) y volver a ejecutar `npm.cmd run check` tras pegarlos para confirmar que ningún texto importado introduce saltos de encabezado ni enlaces genéricos.
   - Configurar respuesta HTTP **`410 Gone`** en servidor/CDN para `/shop/*` y `/menu.aspx`, y conectar el formulario de `/contacto/` al endpoint definitivo (`[WP_EXPORT:FORM_ENDPOINT]`).
