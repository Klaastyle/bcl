#!/usr/bin/env node
/**
 * Auditoría integral automatizada WCAG 2.1 Nivel AA / UNE-EN 301 549:2022 + Kit Digital (Red.es)
 * Expediente KD/0001041807 — BCL ASSESSORAMENT I GESTIO INTEGRAL, S.L.P.
 *
 * Verifica sobre TODAS las rutas limpias (7 URLs de la hoja 03.Muestra del Excel + 4 legales/cookies/accesibilidad):
 *  - Coincidencia 1:1 con las 7 URLs y presencia de <form> en /, /blog/, /contacto/ (Excel 03.Muestra)
 *  - Selector trilingüe ES / CA / EN y ausencia de texto duplicado en SSR
 *  - Publicidad obligatoria Kit Digital (NextGenerationEU + Red.es) + Mejora Kit Digital en footer
 *  - Banner/modal de cookies AEPD y páginas legales dedicadas sin placeholders visibles
 *  - 9.1.4.3 Contraste (mínimo) + 9.1.4.11 Contraste no textual (bordes/foco)
 *  - 9.1.1.1 Contenido no textual (<img>, <svg>, alt, figcaption)
 *  - 9.2.4.4 Propósito de los enlaces (+ 9.2.5.3 coherencia aria-label)
 *  - 9.1.3.1 Información y relaciones (encabezados H1-H6, landmarks, <label for>, aria-describedby)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_IMAGES_DIR = path.join(ROOT_DIR, 'public', 'images');
const GLOBAL_CSS_PATH = path.join(ROOT_DIR, 'src', 'styles', 'global.css');

const EXCEL_SAMPLE_ROUTES = [
  '/',
  '/blog/',
  '/contacto/',
  '/consultoria-financiera-para-pymes-impulsa-la-salud-economica-de-tu-empresa/',
  '/asesoria-contable-para-autonomos-clave-para-fortalecer-tu-negocio/',
  '/alta-de-autonomos-online-paso-a-paso-con-seguridad/',
  '/servicios-de-nominas-y-seguros-sociales-para-pymes/',
];

const LEGAL_ROUTES = [
  '/servicios/',
  '/aviso-legal/',
  '/politica-de-privacidad/',
  '/politica-de-cookies/',
  '/declaracion-de-accesibilidad/',
];

const ALL_REQUIRED_ROUTES = [...EXCEL_SAMPLE_ROUTES, ...LEGAL_ROUTES];
const ROUTES_REQUIRING_FORM_IN_EXCEL = ['/', '/blog/', '/contacto/'];

const SPAM_PATTERNS = [/\/shop\//i, /menu\.aspx/i, /\.aspx$/i, /\.php$/i, /wp-admin/i, /wp-login/i];

const AMBIGUOUS_LINK_TEXTS = new Set([
  'leer mas',
  'leer más',
  'ver mas',
  'ver más',
  'aqui',
  'aquí',
  'haz clic aqui',
  'haz clic aquí',
  'haga clic aqui',
  'haga clic aquí',
  'clic aqui',
  'clic aquí',
  'click aqui',
  'click aquí',
  'click here',
  'mas info',
  'más info',
  'mas informacion',
  'más información',
  'info',
  'enlace',
  'link',
  'continuar',
  'siguiente',
]);

function hexToRgb(hex) {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}

function walkHtmlFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtmlFiles(full, acc);
    else if (entry.isFile() && entry.name.endsWith('.html')) acc.push(full);
  }
  return acc;
}

function filePathToRoute(filePath) {
  const rel = path.relative(DIST_DIR, filePath).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
  return '/' + rel;
}

function extractAccessibleText(fragment) {
  let cleaned = fragment
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');

  let prev;
  do {
    prev = cleaned;
    cleaned = cleaned.replace(
      /<([a-z0-9-]+)\b[^>]*\b(?:hidden(?:\s*=\s*["'][^"']*["'])?|aria-hidden\s*=\s*["']true["'])[^>]*>(?:(?!<\1\b)[\s\S])*?<\/\1>/gi,
      ' '
    );
  } while (cleaned !== prev);

  return cleaned
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function parseCssThemeTokens(cssContent) {
  const tokens = {};
  const re = /(--color-[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\s*;/g;
  let m;
  while ((m = re.exec(cssContent)) !== null) {
    tokens[m[1]] = m[2].toLowerCase();
  }
  return tokens;
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error('Error: dist/ no existe. Ejecuta primero npm.cmd run build:only');
    process.exit(1);
  }

  const findings = [];
  const addFinding = (criterion, route, message) => {
    findings.push({ criterion, route, message });
  };

  const htmlFiles = walkHtmlFiles(DIST_DIR);
  const routeMap = new Map();
  for (const file of htmlFiles) {
    routeMap.set(filePathToRoute(file), fs.readFileSync(file, 'utf-8'));
  }

  // 1. Routes vs Excel & spam check
  for (const route of routeMap.keys()) {
    for (const pat of SPAM_PATTERNS) {
      if (pat.test(route)) {
        addFinding('CLEANUP', route, `Ruta anómala/spam presente en dist/: ${route}`);
      }
    }
  }
  for (const req of ALL_REQUIRED_ROUTES) {
    if (!routeMap.has(req)) {
      addFinding('EXCEL_URLS', req, `Falta la ruta obligatoria en dist/: ${req}`);
    }
  }

  // 2. Contrast audit (9.1.4.3 + 9.1.4.11)
  const cssContent = fs.readFileSync(GLOBAL_CSS_PATH, 'utf-8');
  const tokens = parseCssThemeTokens(cssContent);

  const colorChecks = [
    { label: 'Encabezados Navy 900 sobre blanco', fg: tokens['--color-navy-900'] || '#0f2942', bg: '#ffffff', min: 4.5 },
    { label: 'Texto principal Ink 900 sobre blanco', fg: tokens['--color-ink-900'] || '#102030', bg: '#ffffff', min: 4.5 },
    { label: 'Párrafos Ink 700 sobre blanco', fg: tokens['--color-ink-700'] || '#334155', bg: '#ffffff', min: 4.5 },
    { label: 'Metadatos/Placeholders Ink 600 sobre blanco', fg: tokens['--color-ink-600'] || '#475569', bg: '#ffffff', min: 4.5 },
    { label: 'Enlaces Teal 800 sobre blanco', fg: tokens['--color-teal-800'] || '#074f41', bg: '#ffffff', min: 4.5 },
    { label: 'Enlaces Teal 800 sobre Navy 50 (migas/cajas)', fg: tokens['--color-teal-800'] || '#074f41', bg: tokens['--color-navy-50'] || '#f3f7fa', min: 4.5 },
    { label: 'Badges Teal 800 sobre Teal 100', fg: tokens['--color-teal-800'] || '#074f41', bg: tokens['--color-teal-100'] || '#e3f3ef', min: 4.5 },
    { label: 'Botón CTA blanco sobre Teal 700', fg: '#ffffff', bg: tokens['--color-teal-700'] || '#0b6e5b', min: 4.5 },
    { label: 'Botón CTA hover blanco sobre Teal 800', fg: '#ffffff', bg: tokens['--color-teal-800'] || '#074f41', min: 4.5 },
    { label: 'Texto Hero Slate 200 sobre Navy 900', fg: '#e2e8f0', bg: tokens['--color-navy-900'] || '#0f2942', min: 4.5 },
    { label: 'Texto Footer Slate 200 sobre Navy 950', fg: '#e2e8f0', bg: tokens['--color-navy-950'] || '#091a2b', min: 4.5 },
    { label: 'Error formulario Red 800 sobre blanco', fg: '#991b1b', bg: '#ffffff', min: 4.5 },
    { label: 'Alerta error Red 900 sobre Red 50', fg: '#7f1d1d', bg: '#fef2f2', min: 4.5 },
    { label: 'Foco sobre fondo claro (Teal 700 sobre blanco)', fg: tokens['--color-focus-light'] || '#0b6e5b', bg: '#ffffff', min: 3.0 },
    { label: 'Foco sobre fondo oscuro (Footer/Hero)', fg: tokens['--color-focus-dark'] || '#fbbf24', bg: tokens['--color-navy-950'] || '#091a2b', min: 3.0 },
    { label: 'Borde de campos de formulario sobre blanco', fg: tokens['--color-border-control'] || '#475569', bg: '#ffffff', min: 3.0 },
  ];

  console.log('\n=== 1. CONTRASTE DE COLOR (WCAG 9.1.4.3 / 9.1.4.11) ===');
  for (const check of colorChecks) {
    const r = contrastRatio(check.fg, check.bg);
    const pass = r >= check.min;
    console.log(`  [${pass ? 'PASS' : 'FAIL'}] ${r.toFixed(2)}:1 (min ${check.min}:1) — ${check.label}`);
    if (!pass) {
      addFinding('9.1.4.3', 'GLOBAL CSS', `${check.label}: ratio ${r.toFixed(2)}:1 < ${check.min}:1`);
    }
  }

  if (!/::placeholder\s*\{[^}]*opacity\s*:\s*1/i.test(cssContent)) {
    addFinding('9.1.4.3', 'src/styles/global.css', 'Falta regla ::placeholder { opacity: 1 }.');
  }
  if (!/\.surface-dark[\s\S]*:focus-visible/i.test(cssContent)) {
    addFinding('9.1.4.3', 'src/styles/global.css', 'Falta :focus-visible específico sobre superficies oscuras.');
  }

  // 3. Informative SVGs check (9.1.1.1)
  if (fs.existsSync(PUBLIC_IMAGES_DIR)) {
    for (const file of fs.readdirSync(PUBLIC_IMAGES_DIR)) {
      if (!file.endsWith('.svg') || file.startsWith('decor-')) continue;
      const svgText = fs.readFileSync(path.join(PUBLIC_IMAGES_DIR, file), 'utf-8');
      if (!/<title\b[^>]*>[^<]+<\/title>/i.test(svgText)) {
        addFinding('9.1.1.1', `public/images/${file}`, `SVG informativo sin <title> accesible.`);
      }
      if (!/<desc\b[^>]*>[^<]+<\/desc>/i.test(svgText)) {
        addFinding('9.1.1.1', `public/images/${file}`, `SVG informativo sin <desc> descriptivo.`);
      }
    }
  }

  // 4. Per-page audit across all 11 routes
  for (const route of ALL_REQUIRED_ROUTES) {
    const html = routeMap.get(route);
    if (!html) continue;

    const htmlNoScriptsOrComments = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '');

    // 4a. No leaked visible [WP_EXPORT:...] placeholders
    if (/\[WP_EXPORT:/i.test(htmlNoScriptsOrComments)) {
      addFinding('CONTENT', route, 'Se detectó marcador [WP_EXPORT:...] visible en el HTML renderizado.');
    }

    // 4b. Trilingual plugin check (ES / CA / EN)
    for (const code of ['es', 'ca', 'en']) {
      if (!html.includes(`data-set-lang="${code}"`)) {
        addFinding('I18N', route, `Falta opción de idioma "${code}" en el selector multilingüe.`);
      }
    }
    for (const hiddenLang of ['ca', 'en']) {
      const re = new RegExp(`<[^>]+data-lang-block=["']${hiddenLang}["'](?![^>]*\\bhidden\\b)[^>]*>`, 'gi');
      const unhidden = htmlNoScriptsOrComments.match(re) || [];
      if (unhidden.length > 0) {
        addFinding('9.1.3.1', route, `${unhidden.length} bloques [data-lang-block="${hiddenLang}"] sin atributo HTML "hidden" inicial.`);
      }
    }

    // 4c. Kit Digital + Mejora Kit Digital footer publicity check
    if (!html.includes('/images/kit-digital-banner.svg') || !/NextGenerationEU/i.test(html) || !/mejorakitdigital\.com/i.test(html)) {
      addFinding('KIT_DIGITAL', route, 'Falta banner oficial Kit Digital (NextGenerationEU/Red.es) o crédito de Mejora Kit Digital en el footer.');
    }

    // 4d. Cookie banner + Legal links check
    if (!html.includes('id="bcl-cookie-banner"') || !html.includes('id="bcl-cookie-modal"')) {
      addFinding('COOKIES', route, 'Falta banner o modal de configuración de cookies.');
    }
    for (const legalHref of LEGAL_ROUTES) {
      if (!html.includes(`href="${legalHref}"`)) {
        addFinding('LEGAL', route, `Falta enlace a página legal obligatoria ${legalHref}.`);
      }
    }

    // 4e. Excel 03.Muestra form requirement (Inicio, Blog, Contacto)
    if (ROUTES_REQUIRING_FORM_IN_EXCEL.includes(route) && !/<form\b/i.test(html)) {
      addFinding('EXCEL_MATCH', route, 'La hoja 03.Muestra del Excel indica presencia de formulario en esta ruta, pero no se encontró <form>.');
    }

    // 4f. Control border contrast checks
    if (/\bborder-slate-400\b/.test(html)) {
      addFinding('9.1.4.3', route, 'Clase border-slate-400 (< 3:1) detectada.');
    }

    // 4g. 9.1.1.1 Images & SVGs
    const imgRe = /<img\b([^>]*)>/gi;
    let imgMatch;
    while ((imgMatch = imgRe.exec(html)) !== null) {
      const attrs = imgMatch[1];
      const src = (attrs.match(/\bsrc=["']([^"']+)["']/i) || [])[1] || '(sin src)';
      const altMatch = attrs.match(/\balt=["']([^"']*)["']/i);
      const isAriaHidden = /\baria-hidden=["']true["']/i.test(attrs);
      if (!altMatch) {
        addFinding('9.1.1.1', route, `Imagen sin atributo alt: ${src}`);
        continue;
      }
      const altVal = altMatch[1].trim();
      if (isAriaHidden && altVal !== '') {
        addFinding('9.1.1.1', route, `Imagen decorativa con aria-hidden="true" debe tener alt="" vacío: ${src}`);
      }
      if (!isAriaHidden && altVal.length < 12) {
        addFinding('9.1.1.1', route, `Imagen informativa con alt demasiado breve ("${altVal}"): ${src}`);
      }
    }

    const svgRe = /<svg\b([^>]*)>([\s\S]*?)<\/svg>/gi;
    let svgMatch;
    while ((svgMatch = svgRe.exec(html)) !== null) {
      const attrs = svgMatch[1];
      const inner = svgMatch[2];
      const isHidden = /\baria-hidden=["']true["']/i.test(attrs);
      const hasName = /\baria-label=["'][^"']+["']/i.test(attrs) || /<title\b[^>]*>[^<]+<\/title>/i.test(inner);
      if (!isHidden && !hasName) {
        addFinding('9.1.1.1', route, `SVG inline sin aria-hidden="true" ni nombre accesible.`);
      }
    }

    // 4h. 9.2.4.4 Link purpose + 9.2.5.3 Label in name
    const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
    let aMatch;
    while ((aMatch = anchorRe.exec(html)) !== null) {
      const attrs = aMatch[1];
      const inner = aMatch[2];
      const href = (attrs.match(/\bhref=["']([^"']+)["']/i) || [])[1] || '';
      const ariaLabel = ((attrs.match(/\baria-label=["']([^"']+)["']/i) || [])[1] || '').trim();
      const visibleText = extractAccessibleText(inner);
      const accessibleName = ariaLabel || visibleText;

      if (!accessibleName) {
        addFinding('9.2.4.4', route, `Enlace sin nombre accesible hacia "${href}".`);
        continue;
      }
      if (AMBIGUOUS_LINK_TEXTS.has(accessibleName.toLowerCase())) {
        addFinding('9.2.4.4', route, `Texto de enlace ambiguo ("${accessibleName}") hacia "${href}".`);
      }
      if (ariaLabel && visibleText) {
        const firstPhrase = visibleText.split(/\s+/).slice(0, 2).join(' ').toLowerCase();
        if (firstPhrase.length >= 3 && !ariaLabel.toLowerCase().includes(firstPhrase)) {
          addFinding('9.2.4.4', route, `Incoherencia WCAG 2.5.3 visible ("${visibleText}") vs aria-label ("${ariaLabel}").`);
        }
      }
    }

    // 4i. 9.1.3.1 Headings, Landmarks, Forms
    const headingRe = /<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/gi;
    const headings = [];
    let hMatch;
    while ((hMatch = headingRe.exec(htmlNoScriptsOrComments)) !== null) {
      if (/\bhidden\b/i.test(hMatch[2])) continue;
      headings.push({ level: Number(hMatch[1]), text: extractAccessibleText(hMatch[3]) });
    }
    const h1s = headings.filter((h) => h.level === 1);
    if (h1s.length !== 1) {
      addFinding('9.1.3.1', route, `Cantidad inválida de <h1>: ${h1s.length} (debe ser 1).`);
    }
    for (let i = 0; i < headings.length; i++) {
      if (!headings[i].text) addFinding('9.1.3.1', route, `Encabezado <h${headings[i].level}> vacío.`);
      if (i > 0 && headings[i].level > headings[i - 1].level + 1) {
        addFinding('9.1.3.1', route, `Salto de encabezado <h${headings[i - 1].level}> -> <h${headings[i].level}> ("${headings[i].text}").`);
      }
    }

    for (const tag of ['<header', '<main', '<footer']) {
      if (!html.includes(tag)) addFinding('9.1.3.1', route, `Falta landmark ${tag}>.`);
    }

    const navRe = /<nav\b([^>]*)>/gi;
    const navLabels = [];
    let navMatch;
    while ((navMatch = navRe.exec(html)) !== null) {
      const label = ((navMatch[1].match(/\baria-label=["']([^"']+)["']/i) || [])[1] || '').trim();
      if (!label) addFinding('9.1.3.1', route, `Landmark <nav> sin aria-label.`);
      else navLabels.push(label);
    }
    if (new Set(navLabels).size !== navLabels.length) {
      addFinding('9.1.3.1', route, `Landmarks <nav> con aria-label duplicado.`);
    }

    // Forms: explicit <label for> and valid aria-describedby
    const allIds = new Set();
    const idRe = /\bid=["']([^"']+)["']/gi;
    let idM;
    while ((idM = idRe.exec(html)) !== null) allIds.add(idM[1]);

    const labelFors = new Set();
    const labelRe = /<label\b[^>]*\bfor=["']([^"']+)["']/gi;
    let lM;
    while ((lM = labelRe.exec(html)) !== null) labelFors.add(lM[1]);

    const controlRe = /<(input|select|textarea)\b([^>]*)>/gi;
    let cM;
    while ((cM = controlRe.exec(html)) !== null) {
      const tag = cM[1];
      const attrs = cM[2];
      if (/\btype=["']hidden["']/i.test(attrs)) continue;
      const id = (attrs.match(/\bid=["']([^"']+)["']/i) || [])[1];
      if (!id || !labelFors.has(id)) {
        addFinding('9.1.3.1', route, `Control <${tag}> sin <label for="${id || '?'}"> explícito.`);
      }
      const desc = (attrs.match(/\baria-describedby=["']([^"']+)["']/i) || [])[1];
      if (desc) {
        for (const refId of desc.trim().split(/\s+/)) {
          if (!allIds.has(refId)) {
            addFinding('9.1.3.1', route, `aria-describedby="${refId}" apunta a ID inexistente.`);
          }
        }
      }
    }
  }

  console.log('\n=== 2. RESULTADO GLOBAL AUDITORÍA INTEGRAL (WCAG 2.1 AA + EXCEL + KIT DIGITAL + COOKIES + LEGAL + ES/CA/EN) ===');
  console.log(`URLs auditadas: ${ALL_REQUIRED_ROUTES.length} (7 de Excel 03.Muestra + 4 legales/cookies/accesibilidad)`);
  if (findings.length === 0) {
    console.log('ESTADO: PASS — 0 hallazgos pendientes en todos los controles.\n');
    process.exit(0);
  } else {
    console.error(`ESTADO: FAIL — ${findings.length} hallazgos detectados:\n`);
    for (const f of findings) {
      console.error(`  [${f.criterion}] (${f.route}) ${f.message}`);
    }
    console.error('');
    process.exit(1);
  }
}

main();
