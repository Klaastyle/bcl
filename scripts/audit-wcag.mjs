#!/usr/bin/env node
/**
 * Auditoría automatizada WCAG 2.1 Nivel AA / UNE-EN 301 549:2022
 * Expediente Red.es KD/0001041807 — BCL ASSESSORAMENT I GESTIO INTEGRAL, S.L.P.
 *
 * Cubre los 4 criterios obligatorios sobre las 7 URLs de la muestra:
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

const REQUIRED_ROUTES = [
  '/',
  '/blog/',
  '/contacto/',
  '/consultoria-financiera-para-pymes-impulsa-la-salud-economica-de-tu-empresa/',
  '/asesoria-contable-para-autonomos-clave-para-fortalecer-tu-negocio/',
  '/alta-de-autonomos-online-paso-a-paso-con-seguridad/',
  '/servicios-de-nominas-y-seguros-sociales-para-pymes/',
];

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

// --- Contrast Math (WCAG 2.1 relative luminance) ---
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

/**
 * Strips tags while omitting elements explicitly marked hidden or aria-hidden="true"
 * so we evaluate what assistive tech / raw DOM actually exposes.
 */
function extractAccessibleText(fragment) {
  let cleaned = fragment
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');

  // Iteratively remove innermost tags that have hidden or aria-hidden="true"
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

  // 1. Discover routes & check spam
  const htmlFiles = walkHtmlFiles(DIST_DIR);
  const routeMap = new Map();
  for (const file of htmlFiles) {
    routeMap.set(filePathToRoute(file), fs.readFileSync(file, 'utf-8'));
  }

  for (const route of routeMap.keys()) {
    for (const pat of SPAM_PATTERNS) {
      if (pat.test(route)) {
        addFinding('CLEANUP', route, `Ruta anómala/spam presente en dist/: ${route}`);
      }
    }
  }
  for (const req of REQUIRED_ROUTES) {
    if (!routeMap.has(req)) {
      addFinding('CLEANUP', req, `Falta la ruta obligatoria en dist/: ${req}`);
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
    { label: 'Texto Footer legal Slate 300 sobre Navy 950', fg: '#cbd5e1', bg: tokens['--color-navy-950'] || '#091a2b', min: 4.5 },
    { label: 'Error formulario Red 800 sobre blanco', fg: '#991b1b', bg: '#ffffff', min: 4.5 },
    { label: 'Alerta error Red 900 sobre Red 50', fg: '#7f1d1d', bg: '#fef2f2', min: 4.5 },
    { label: 'Foco sobre fondo claro (Teal 700 sobre blanco)', fg: tokens['--color-focus-light'] || '#0b6e5b', bg: '#ffffff', min: 3.0 },
    { label: 'Foco sobre fondo oscuro (Footer/Hero)', fg: tokens['--color-focus-dark'] || '#0b6e5b', bg: tokens['--color-navy-950'] || '#091a2b', min: 3.0 },
    { label: 'Borde de campos de formulario sobre blanco', fg: tokens['--color-border-control'] || '#94a3b8', bg: '#ffffff', min: 3.0 },
  ];

  console.log('\n=== 1. CONTRASTE DE COLOR (WCAG 9.1.4.3 / 9.1.4.11) ===');
  for (const check of colorChecks) {
    const r = contrastRatio(check.fg, check.bg);
    const pass = r >= check.min;
    console.log(`  [${pass ? 'PASS' : 'FAIL'}] ${r.toFixed(2)}:1 (min ${check.min}:1) — ${check.label} (${check.fg} / ${check.bg})`);
    if (!pass) {
      addFinding('9.1.4.3', 'GLOBAL CSS', `${check.label}: ratio ${r.toFixed(2)}:1 < ${check.min}:1 (${check.fg} sobre ${check.bg})`);
    }
  }

  // Check placeholder opacity rule in CSS
  if (!/::placeholder\s*\{[^}]*opacity\s*:\s*1/i.test(cssContent)) {
    addFinding('9.1.4.3', 'src/styles/global.css', 'Falta regla ::placeholder { opacity: 1 } para evitar caída de contraste en navegadores.');
  }

  // Check dark-surface focus-visible override
  if (!/\.surface-dark[\s\S]*:focus-visible/i.test(cssContent) && !/footer\s+:where[\s\S]*:focus-visible/i.test(cssContent)) {
    addFinding('9.1.4.3', 'src/styles/global.css', 'Falta estilo :focus-visible de alto contraste específico sobre superficies oscuras (Hero/Footer/CTA).');
  }

  // 3. Audit public SVG files (9.1.1.1)
  if (fs.existsSync(PUBLIC_IMAGES_DIR)) {
    for (const file of fs.readdirSync(PUBLIC_IMAGES_DIR)) {
      if (!file.endsWith('.svg') || file.startsWith('decor-')) continue;
      const svgText = fs.readFileSync(path.join(PUBLIC_IMAGES_DIR, file), 'utf-8');
      if (!/<title\b[^>]*>[^<]+<\/title>/i.test(svgText)) {
        addFinding('9.1.1.1', `public/images/${file}`, `SVG informativo sin elemento <title> accesible interno.`);
      }
      if (!/<desc\b[^>]*>[^<]+<\/desc>/i.test(svgText)) {
        addFinding('9.1.1.1', `public/images/${file}`, `SVG informativo sin elemento <desc> descriptivo interno.`);
      }
    }
  }

  // 4. Per-page HTML audit across all 7 URLs
  for (const route of REQUIRED_ROUTES) {
    const html = routeMap.get(route);
    if (!html) continue;

    // 4a. Check low-contrast control borders in HTML
    if (/\bborder-slate-400\b/.test(html)) {
      addFinding('9.1.4.3', route, 'Se detectó clase border-slate-400 (#94a3b8, contraste 2.54:1 < 3:1) en control interactivo.');
    }
    if (/border-color:\s*#cbd5e1/i.test(html)) {
      addFinding('9.1.4.3', route, 'Se detectó borde #cbd5e1 (contraste 1.54:1 < 3:1) en botón de filtro.');
    }

    // 4b. Check bilingual hidden attribute (prevents duplicate ES+CA readout in SSR DOM)
    const htmlWithoutScripts = html.replace(/<script[\s\S]*?<\/script>/gi, '');
    const caBlocksWithoutHidden =
      htmlWithoutScripts.match(/<[^>]+data-lang-block=["']ca["'](?![^>]*\bhidden\b)[^>]*>/gi) || [];
    if (caBlocksWithoutHidden.length > 0) {
      addFinding(
        '9.1.3.1',
        route,
        `${caBlocksWithoutHidden.length} bloques [data-lang-block="ca"] sin atributo HTML "hidden" inicial (riesgo de lectura duplicada ES+CA en lectores/herramientas estáticas).`
      );
    }

    // 4c. 9.1.1.1 Images & inline SVGs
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
        addFinding('9.1.1.1', route, `Imagen decorativa con aria-hidden="true" debería tener alt="" vacío: ${src}`);
      }
      if (!isAriaHidden && altVal.length < 12) {
        addFinding('9.1.1.1', route, `Imagen informativa con alt demasiado breve o vacío ("${altVal}"): ${src}`);
      }
      if (!isAriaHidden && /\.(svg|png|jpe?g|webp)$/i.test(altVal)) {
        addFinding('9.1.1.1', route, `Atributo alt contiene nombre de archivo: "${altVal}"`);
      }
    }

    // Check duplicate alt vs figcaption
    const figureRe = /<figure\b[^>]*>([\s\S]*?)<\/figure>/gi;
    let figMatch;
    while ((figMatch = figureRe.exec(html)) !== null) {
      const figHtml = figMatch[1];
      const imgAlt = ((figHtml.match(/<img\b[^>]*\balt=["']([^"']+)["']/i) || [])[1] || '').trim();
      const capHtml = (figHtml.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i) || [])[1] || '';
      const capText = extractAccessibleText(capHtml);
      if (imgAlt && capText && imgAlt.toLowerCase() === capText.toLowerCase()) {
        addFinding('9.1.1.1', route, `Redundancia alt/figcaption idénticos en <figure>: "${imgAlt.slice(0, 60)}..."`);
      }
    }

    // Check inline SVGs
    const svgRe = /<svg\b([^>]*)>([\s\S]*?)<\/svg>/gi;
    let svgMatch;
    while ((svgMatch = svgRe.exec(html)) !== null) {
      const attrs = svgMatch[1];
      const inner = svgMatch[2];
      const isHidden = /\baria-hidden=["']true["']/i.test(attrs);
      const hasName = /\baria-label=["'][^"']+["']/i.test(attrs) || /<title>[^<]+<\/title>/i.test(inner);
      if (!isHidden && !hasName) {
        addFinding('9.1.1.1', route, `SVG inline sin aria-hidden="true" ni nombre accesible (aria-label/<title>).`);
      }
    }

    // 4d. 9.2.4.4 Link purpose + 9.2.5.3 Label in name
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
        addFinding('9.2.4.4', route, `Texto de enlace ambiguo/genérico ("${accessibleName}") hacia "${href}".`);
      }
      if (ariaLabel && visibleText) {
        // Check visible brand words appear in aria-label (WCAG 2.5.3 Label in Name)
        const normAria = ariaLabel.toLowerCase();
        const firstPhrase = visibleText.split(/\s+/).slice(0, 2).join(' ').toLowerCase();
        if (firstPhrase.length >= 3 && !normAria.includes(firstPhrase)) {
          addFinding(
            '9.2.4.4',
            route,
            `Incoherencia WCAG 2.5.3 entre texto visible ("${visibleText}") y aria-label ("${ariaLabel}") en enlace a "${href}".`
          );
        }
      }
    }

    // 4e. 9.1.3.1 Info & relationships: Headings, Landmarks, Forms
    const headingRe = /<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/gi;
    const headings = [];
    let hMatch;
    while ((hMatch = headingRe.exec(html)) !== null) {
      if (/\bhidden\b/i.test(hMatch[2])) continue;
      headings.push({ level: Number(hMatch[1]), text: extractAccessibleText(hMatch[3]) });
    }
    const h1s = headings.filter((h) => h.level === 1);
    if (h1s.length !== 1) {
      addFinding('9.1.3.1', route, `Cantidad inválida de <h1>: ${h1s.length} (debe ser exactamente 1).`);
    }
    for (let i = 0; i < headings.length; i++) {
      if (!headings[i].text) {
        addFinding('9.1.3.1', route, `Encabezado <h${headings[i].level}> vacío.`);
      }
      if (i > 0 && headings[i].level > headings[i - 1].level + 1) {
        addFinding(
          '9.1.3.1',
          route,
          `Salto jerárquico de encabezado: <h${headings[i - 1].level}> -> <h${headings[i].level}> ("${headings[i].text}").`
        );
      }
    }

    // Required landmarks
    for (const tag of ['<header', '<main', '<footer']) {
      if (!html.includes(tag)) {
        addFinding('9.1.3.1', route, `Falta landmark semántico ${tag}>.`);
      }
    }

    // Multiple <nav> must have unique aria-label
    const navRe = /<nav\b([^>]*)>/gi;
    const navLabels = [];
    let navMatch;
    while ((navMatch = navRe.exec(html)) !== null) {
      const label = ((navMatch[1].match(/\baria-label=["']([^"']+)["']/i) || [])[1] || '').trim();
      if (!label) {
        addFinding('9.1.3.1', route, `Landmark <nav> sin atributo aria-label descriptivo.`);
      } else {
        navLabels.push(label);
      }
    }
    const uniqueNavLabels = new Set(navLabels);
    if (uniqueNavLabels.size !== navLabels.length) {
      addFinding('9.1.3.1', route, `Landmarks <nav> con aria-label duplicado: ${navLabels.join(', ')}`);
    }

    // Form controls: explicit <label for="..."> and valid aria-describedby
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
        addFinding('9.1.3.1', route, `Control <${tag}> sin <label for="${id || '?'}"> explícitamente asociado.`);
      }
      const desc = (attrs.match(/\baria-describedby=["']([^"']+)["']/i) || [])[1];
      if (desc) {
        for (const refId of desc.trim().split(/\s+/)) {
          if (!allIds.has(refId)) {
            addFinding('9.1.3.1', route, `aria-describedby="${refId}" en <${tag} id="${id}"> apunta a un ID inexistente.`);
          }
        }
      }
    }
  }

  console.log('\n=== 2. RESULTADO GLOBAL AUDITORÍA WCAG 2.1 AA / UNE-EN 301 549:2022 ===');
  console.log(`URLs auditadas: ${REQUIRED_ROUTES.length}`);
  if (findings.length === 0) {
    console.log('ESTADO: PASS — 0 hallazgos pendientes en los criterios 9.1.4.3, 9.1.1.1, 9.2.4.4 y 9.1.3.1.\n');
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
