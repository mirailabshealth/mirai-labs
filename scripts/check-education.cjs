// Source: node scripts/check-education.cjs
// Actual Jekyll output: node scripts/check-education.cjs --site _site
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const repository = path.resolve(__dirname, '..');
const publicFiles = require('./public-files.json');
const retired = [
  'assets/pricing.js', 'assets/vial-sizes.js', 'analytics.js',
  'vial-art.js', 'vial-art.css', 'vial-front.png',
];
const historical = [
  'affiliate-code-source.zip', 'affiliate-tiers-source.zip', 'analytics-source.zip',
  'customer-order-email-source.zip', 'inventory-workflow-source.zip',
  'notification-automation-source.zip', 'owner-order-alerts-source.zip',
  'payment-email-source.zip', 'registration-update-source.zip',
  'standard-shipping-source.zip', 'support-source.zip',
];
const exclusions = [
  '.github', '.gitignore', 'scripts', 'supabase', 'EDUCATION-ONLY.md',
  'OWNER-WORKFLOW.md', 'node_modules', '_site', ...historical, ...retired,
].sort();
// The default GitHub Pages theme may emit this stylesheet. Nothing else is
// implicitly allowed, including unreferenced files, archives or source maps.
const generatedFiles = ['assets/css/style.css'];
const commercialSignals = [
  /\b(?:miraiPrices|miraiPriceVersion|priceQuote|priceMoney|priceFrom|priceText|vialSizes|miraiVial|miraiAnalytics|createClient)\b/i,
  /\bmirai_(?:public_apply|create_order|track|checkout|payment)\b/i,
  /(?:pricing|vial-sizes|vial-art|analytics)\.js|vial-front\.png/i,
  /\.supabase\.(?:co|in)\b|formspree\.io|js\.stripe\.com|paypal\.com\/sdk|buy\.stripe\.com/i,
  /\b(?:price_cents|unit_price_cents|priceCents|unitPriceCents|quantity_tiers|audienceDiscount)\b/i,
  /USD\s+cents\s+per\s+vial|public\s+customer\s+estimates/i,
  /(?:[$€£]\s*\d|\b(?:USD|EUR|GBP)\s*\d|\b(?:priceCurrency|priceSpecification)\b)/i,
  /["']@type["']\s*:\s*["'](?:Offer|AggregateOffer)["']/i,
];

function inventory(root, skip = () => false, dir = '') {
  const result = [];
  for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const file = dir ? `${dir}/${entry.name}` : entry.name;
    if (skip(file)) continue;
    assert(!entry.isSymbolicLink(), `${file}: symbolic links are not publishable`);
    if (entry.isDirectory()) result.push(...inventory(root, skip, file));
    else {
      assert(entry.isFile(), `${file}: unsupported file type`);
      result.push(file);
    }
  }
  return result.sort();
}

function checkSource(root) {
  assert(!fs.existsSync(path.join(root, '.nojekyll')), '.nojekyll bypasses publication exclusions');
  // JSON is a YAML subset. Keep this config intentionally small and parseable
  // with Node alone, so validation and Jekyll use exactly the same exclusions.
  const config = JSON.parse(fs.readFileSync(path.join(root, '_config.yml'), 'utf8'));
  assert.deepEqual(Object.keys(config).sort(), ['exclude', 'include'], 'Unexpected Pages configuration');
  assert.deepEqual(config.include, [], 'Jekyll include overrides must remain empty');
  assert.deepEqual([...config.exclude].sort(), exclusions, 'Pages exclusions changed; review publication policy');
  for (const file of retired) assert(!fs.existsSync(path.join(root, file)), `${file}: retired commercial asset restored`);
  const files = inventory(root, file => file === '.git' || file === '_config.yml' ||
    exclusions.some(excluded => file === excluded || file.startsWith(`${excluded}/`)));
  assert.equal(fs.readFileSync(path.join(root, 'CNAME'), 'utf8').trim(), 'mirailabshealth.com', 'Unexpected Pages custom domain');
  assert.deepEqual(files, ['CNAME', ...publicFiles].sort(), 'Unexpected or missing public source file; review scripts/public-files.json');
  return files;
}

function checkArtifact(root) {
  const files = inventory(root);
  for (const file of files) {
    if (file === 'CNAME') {
      assert.equal(fs.readFileSync(path.join(root, file), 'utf8').trim(), 'mirailabshealth.com', 'Unexpected published custom domain');
      continue;
    }
    assert(publicFiles.includes(file) || generatedFiles.includes(file), `${file}: unexpected published asset`);
  }
  for (const file of publicFiles) assert(files.includes(file), `${file}: missing published asset`);
  return files;
}

function checkContent(root, files) {
  const read = file => fs.readFileSync(path.join(root, file), 'utf8');
  for (const file of files) {
    const text = read(file);
    if (file === 'academy.html') {
      assert.equal((text.match(/<span id="academy-tuition">\$399<\/span>/g) || []).length, 1, 'Academy must have exactly one planned tuition marker');
      assert(text.includes('<p class="academy-note" id="academy-status">Enrollment is not open.'), 'Academy enrollment must remain closed');
      assert(!/<(?:form|iframe)\b/i.test(text), 'Academy cannot collect payment or enrollment');
    }
    const checked = file === 'academy.html' ? text.replace('<span id="academy-tuition">$399</span>', '<span id="academy-tuition">Planned tuition</span>') : text;
    for (const signal of commercialSignals) assert(!signal.test(checked), `${file}: commercial data or integration (${signal})`);
    if (file.endsWith('.js')) new vm.Script(text, { filename: file });
  }
  const html = files.filter(file => file.endsWith('.html'));
  assert.equal(html.length, 21, 'Existing public pages and the bilingual evidence guides must be preserved');
  for (const file of html) {
    const text = read(file);
    for (const match of text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (!match[1].includes('application/ld+json')) new vm.Script(match[2], { filename: file });
    }
    const visible = text.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ');
    assert(!/\b(buy|cart|checkout|shipping|orders?|prices?|purchase|availability)\b/i.test(visible), `${file}: commercial language`);
    assert(text.includes('assets/age-gate.js'), `${file}: missing shared controls`);
    const generalPages = ['weight-management/index.html', 'index.html', 'about.html', 'contact.html', 'portal.html', 'privacy.html', 'terms.html'];
    assert.equal(text.includes('data-site-section="care"'), generalPages.includes(file), `${file}: incorrect research-gate scope`);
    assert(text.includes('safety.html'), `${file}: missing Safety navigation`);
    for (const match of text.matchAll(/(?:href|src)\s*=\s*["']([^"']+)["']/gi)) {
      const ref = match[1];
      if (/^https?:/i.test(ref)) {
        const url = new URL(ref.replace(/&amp;/g, '&'));
        if (url.hostname === 'agiletelehealth.com') {
          assert(url.protocol === 'https:' && /^\/mirai-health\/(?:hair-loss\/|hrt\/|trt\/|ed\/|longevity\/|microdosing\/)?$/.test(url.pathname), `${file}: unapproved care destination`);
          assert.equal(url.searchParams.get('utm_pid'), 'mirai-health', `${file}: missing Mirai partner tracking`);
        }
        continue;
      }
      if (/^mailto:/i.test(ref)) continue;
      const local = decodeURIComponent(ref.split(/[?#]/)[0]);
      const target = local ? path.posix.normalize(path.posix.join(path.posix.dirname(file), local.endsWith('/') ? local + 'index.html' : local)) : file;
      assert(files.includes(target), `${file}: broken or unpublished local reference ${local}`);
      const fragment = ref.includes('#') ? decodeURIComponent(ref.split('#')[1]) : '';
      if (fragment) {
        const ids = [...read(target).matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(m => m[1]);
        assert(ids.includes(fragment), `${file}: missing anchor ${ref}`);
      }
    }
  }
  const landing = read('weight-management/index.html');
  assert(!/<(?:form|iframe)\b/i.test(landing) && landing.includes('https://agiletelehealth.com/mirai-health/?utm_pid=mirai-health'), 'Weight landing must link to partner without collecting intake');
  const home = read('index.html');
  const programLinks = [...home.matchAll(/<a class="program-card" href="([^"]+)"/g)].map(m => m[1]);
  assert.equal(programLinks.length, 7, 'Home must expose seven care programs');
  assert.equal(new Set(programLinks).size, 7, 'Care programs must have unique destinations');
  assert(!/<(?:form|iframe)\b/i.test(home), 'Care home must not collect or embed clinical intake');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(read('assets/data.js') + '\nthis.inventory=JSON.parse(JSON.stringify(peptides));', ctx);
  vm.runInContext(read('research-evidence.js') +
    '\nthis.catalog=peptides;this.profiles=researchEvidence;this.combination=getStackNote;this.render=renderEvidence;', ctx);
  assert.equal(ctx.catalog.length, 45);
  assert.equal(new Set(ctx.catalog.map(p => p.id)).size, 45);
  for (const p of ctx.catalog) {
    const e = ctx.profiles[p.id];
    for (const key of ['mechanism', 'findings', 'limits', 'safety']) assert(e[key]?.length > 20, `${p.id}: missing ${key}`);
    assert(e.sources.length, `${p.id}: missing sources`);
    assert(p.researchFocus.length);
    const rendered = ctx.render(p.id);
    assert(rendered.includes('literature only'));
    for (const signal of commercialSignals) assert(!signal.test(rendered), `${p.id}: commercial profile content`);
    const inventory = ctx.inventory.find(item => item.id === p.id);
    assert.equal(inventory.keyFindings, e.findings, `${p.id}: inventory findings are stale`);
    assert.equal(inventory.mechanism, e.mechanism, `${p.id}: inventory mechanism is stale`);
    for (const source of e.sources) assert(/^https:\/\//.test(source.url));
  }
  const cards = [...read('learn.html').matchAll(/<article class="library-card"[\s\S]*?<\/article>/g)].map(m => m[0]);
  assert.equal(cards.length, 45, 'Library must preserve all 45 profile cards');
  for (const p of ctx.catalog) {
    const matches = cards.filter(card => card.includes(`href="peptide.html?id=${p.id}"`));
    assert.equal(matches.length, 1, `${p.id}: missing or duplicate library card`);
    assert(matches[0].includes(ctx.profiles[p.id].reviewed || 'October 3, 2026 (US Eastern)'), `${p.id}: library appraisal date is stale`);
    assert(ctx.render(p.id).includes('https://clinicaltrials.gov/search?term='), `${p.id}: missing trial discovery link`);
  }
  const combo = ctx.combination(ctx.catalog.map(p => p.id));
  assert(combo.details.length > 100);
  assert(combo.sources.length > 20);
  assert(ctx.combination(['klow', 'bpc-157']).details.toLowerCase().includes('duplicat'));
  return `${html.length} public pages; 45 evidence profiles; local links; tracked care navigation; research age gate; full-selection combination notes; no commercial UI/integrations`;
}

function validate({ sourceRoot = repository, siteRoot } = {}) {
  const sourceFiles = checkSource(sourceRoot);
  const root = siteRoot || sourceRoot;
  const files = siteRoot ? checkArtifact(siteRoot) : sourceFiles;
  const result = checkContent(root, files);
  if (siteRoot) {
    // These files are buildless: no public content should change during Jekyll.
    for (const file of publicFiles) assert(
      fs.readFileSync(path.join(root, file)).equals(fs.readFileSync(path.join(sourceRoot, file))),
      `${file}: published content differs from reviewed source`);
  }
  return `PASS: ${files.length} ${siteRoot ? 'published' : 'public source'} files; ${result}.`;
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    assert(args.length === 0 || (args.length === 2 && args[0] === '--site'),
      'Usage: node scripts/check-education.cjs [--site PATH]');
    console.log(validate({ siteRoot: args.length ? path.resolve(args[1]) : undefined }));
  } catch (error) {
    console.error(`FAIL: ${error.message}`);
    process.exitCode = 1;
  }
}
module.exports = { validate, publicFiles, retired, historical };
