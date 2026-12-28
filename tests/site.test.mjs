import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const requiredPages = [
  '/', '/treatments/', '/dental-implants/', '/root-canal-treatment/', '/dental-filling/', '/dental-crown-bridges/',
  '/gum-disease/', '/gum-depigmentation/', '/cosmetic-dentistry/', '/smile-designing/', '/orthodontics-treatment/',
  '/full-mouth-rehabilitation/', '/maxillofacial-surgery/', '/teeth-whitening/', '/wisdom-tooth-warning-signs-and-removal/',
  '/dentist-dwarka-dental-about-us/', '/book-appointment/', '/contact-us/', '/gallery/', '/kids-dentistry/',
  '/dr-jaiveer-yadav/', '/dr-komal-yadav/', '/privacy/', '/blog/', '/contact/',
];
const redirects = { '/blog/': '/treatments/', '/contact/': '/contact-us/', '/dental/': '/dental-crown-bridges/', '/category/dental/': '/treatments/' };
const builds = [
  { label: 'preview', site: 'https://arao.github.io', base: '/DwarkaDentalSite', preview: true },
  { label: 'live', site: 'https://dwarkadental.in', base: '', preview: false },
];
const draftOnlyText = 'Use a rice-grain smear of fluoride toothpaste';

const first = (html, pattern) => html.match(pattern)?.[1];
const visibleText = (html) => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');

for (const { label, site, base, preview } of builds) {
  test(`${label} build`, async (t) => {
    const out = join(import.meta.dirname, '..', '.check', label);
    rmSync(out, { recursive: true, force: true });
    execFileSync('npx', ['astro', 'build', '--outDir', out], {
      env: { ...process.env, SITE_URL: site, BASE_PATH: base || '/', CLOUDFLARE_ANALYTICS_TOKEN: 'test-token' }, stdio: 'pipe',
    });
    const read = (path) => readFileSync(join(out, path, 'index.html'), 'utf8');
    const pages = readdirSync(out, { recursive: true }).filter((file) => file.endsWith('.html'))
      .map((file) => ({ file, html: readFileSync(join(out, file), 'utf8') }));
    const fullPages = pages.filter(({ html }) => !html.includes('http-equiv="refresh"'));

    await t.test('has every planned address', () => {
      for (const path of requiredPages) assert.ok(existsSync(join(out, path, 'index.html')), path);
    });

    await t.test('sends old addresses to the right place', () => {
      for (const [from, to] of Object.entries(redirects)) assert.ok(read(from).includes(`url=${base}${to}`), from);
    });

    await t.test('gives each page one main heading and its own title and description', () => {
      const titles = new Set();
      const descriptions = new Set();
      for (const { file, html } of fullPages) {
        assert.equal(html.match(/<h1[\s>]/g)?.length, 1, file);
        titles.add(first(html, /<title>([^<]+)/));
        const description = first(html, /name="description" content="([^"]+)/);
        assert.ok(description.length <= 175, `${file}: description is ${description.length}`);
        descriptions.add(description);
      }
      assert.equal(titles.size, fullPages.length);
      assert.equal(descriptions.size, fullPages.length);
    });

    await t.test('has no broken internal link or missing file', () => {
      for (const { file, html } of pages) {
        const targets = [...html.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)].map((match) => match[1])
          .concat([...html.matchAll(/srcset="([^"]+)"/g)].flatMap((match) => match[1].split(', ').map((part) => part.split(' ')[0])));
        for (const target of targets) {
          assert.ok(target.startsWith(`${base}/`), `${file}: ${target} is outside the site`);
          const local = join(out, target.slice(base.length).split('#')[0]);
          assert.ok(existsSync(target.endsWith('/') ? join(local, 'index.html') : local), `${file}: ${target}`);
        }
      }
    });

    await t.test('draws the life line as the page scrolls', () => {
      const inline = read('/').match(/<style\b[\s\S]*?<\/style>/g) ?? [];
      const files = readdirSync(join(out, '_astro')).filter((file) => file.endsWith('.css'))
        .map((file) => readFileSync(join(out, '_astro', file), 'utf8'));
      const css = [...inline, ...files].join('\n');
      assert.match(css, /animation-timeline:/);
      assert.doesNotMatch(css, /animation:[^;}]*view\(/, 'browsers reject view() inside the animation shorthand');
      assert.doesNotMatch(css, /\.life(\[[^\]]*\])?\{[^}]*overflow:hidden/, 'overflow:hidden stops the drawings following the page scroll');
    });

    await t.test('is hidden from search engines only while in preview', () => {
      for (const { file, html } of fullPages) {
        const hidden = html.includes('name="robots" content="noindex"');
        assert.equal(hidden, preview || file === '404.html', file);
        assert.equal(html.includes('Draft for review'), preview, file);
      }
    });

    await t.test('publishes unapproved text only in preview', () => {
      assert.equal(read('/kids-dentistry/').includes(draftOnlyText), preview);
      const guides = fullPages.filter(({ html }) => html.includes('Who will treat you'));
      assert.equal(guides.length, 14);
      for (const { file, html } of guides) {
        assert.equal(/<h2[^>]*>(Common questions|Questions parents ask)<\/h2>/.test(html), preview, file);
        assert.equal(html.includes('Nothing starts until you agree.'), !preview, file);
      }
    });

    await t.test('names both doctors as co-founders and lists Dr. Jaiveer first', () => {
      for (const path of ['/dr-jaiveer-yadav/', '/dr-komal-yadav/']) assert.match(visibleText(read(path)), /Co-founder[\s\S]*founded Dwarka Dental with/, path);
      for (const path of ['/', '/dentist-dwarka-dental-about-us/', '/root-canal-treatment/']) {
        const main = read(path).match(/<main[\s\S]*<\/main>/)[0];
        assert.ok(main.indexOf('/dr-jaiveer-yadav/') < main.indexOf('/dr-komal-yadav/'), path);
      }
    });

    await t.test('gives the clinic hours and the emergency number', () => {
      for (const { file, html } of fullPages) {
        const text = visibleText(html).replace(/\s+/g, ' ');
        for (const line of ['Tuesday to Saturday: 10 AM to 2 PM and 4:30 PM to 8:30 PM', 'Sunday: 10 AM to 6 PM', 'Monday: 5 PM to 8 PM']) assert.ok(text.includes(line), `${file}: ${line}`);
        assert.doesNotMatch(text, /closed on monday|monday closed|tuesday to sunday|\b9 PM|at the clinic:? tuesday/i, file);
        const clinic = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
        assert.deepEqual(clinic.openingHoursSpecification.map(({ dayOfWeek, opens, closes }) => `${dayOfWeek.length} ${opens}-${closes}`), ['5 10:00-14:00', '5 16:30-20:30', '1 10:00-18:00', '1 17:00-20:00'], file);
      }
      for (const path of ['/', '/book-appointment/', '/contact-us/', '/root-canal-treatment/']) assert.match(visibleText(read(path)), /Emergency\s+Call Dr\. Jaiveer Yadav, even when the clinic is closed\s+88601 33673/, path);
      assert.match(visibleText(read('/')), /In an emergency, call Dr\. Jaiveer Yadav on\s+88601 33673/);
    });

    await t.test('says when to go to hospital wherever it gives emergency advice', () => {
      for (const { file, html } of fullPages) {
        const text = visibleText(html);
        if (/emergency\s+call|in an emergency/i.test(text)) assert.match(text, /hospital emergency department or call 112/, file);
      }
      assert.match(visibleText(read('/root-canal-treatment/')), /hospital emergency department/);
    });

    await t.test('sends calls and WhatsApp to the main number', () => {
      for (const { file, html } of fullPages) {
        assert.ok(html.includes('tel:+919599642551') && html.includes('wa.me/919599642551'), file);
        if (!file.includes('contact-us')) assert.ok(!html.includes('wa.me/918860133673'), file);
      }
    });

    await t.test('names every contact icon for screen readers and keeps emergencies in words', () => {
      const contacts = read('/contact-us/').match(/<ul class="contacts"[\s\S]*?<\/ul>/)[0];
      const links = contacts.match(/<a [^>]*>/g);
      assert.equal(links.length, 8);
      for (const link of links) assert.match(link, /aria-label="(Call|WhatsApp|Email|Instagram) [^"]+"/);
      assert.match(visibleText(contacts), /88601 33673\s+Emergencies/);
      for (const { file, html } of fullPages) {
        const footer = html.match(/<footer[\s\S]*?<\/footer>/)[0];
        assert.equal(footer.match(/<a [^>]*aria-label="(Call|Email|Instagram) [^"]+"[^>]*>\s*<svg/g)?.length, 5, file);
        assert.match(visibleText(footer), /88601 33673\s+emergencies/, file);
      }
    });

    await t.test('counts visits only on the real site, and says so on the privacy page', () => {
      for (const { file, html } of fullPages) {
        const counted = html.includes('src="https://static.cloudflareinsights.com/beacon.min.js"') && html.includes('test-token');
        assert.equal(counted, !preview, file);
      }
      assert.equal(visibleText(read('/privacy/')).includes('Cloudflare Web Analytics'), !preview);
    });

    await t.test('shows the colour choices only in preview', () => {
      for (const { file, html } of fullPages) assert.equal(html.includes('data-choose'), preview, file);
    });

    await t.test('shows the Google rating, and credits every patient review to Google', () => {
      const home = read('/');
      const listing = 'https://maps.app.goo.gl/mw5jpnphAsJYiGzu6';
      assert.match(visibleText(home), /What patients say\s+4\.8\s+out of 5 on Google/);
      assert.ok(home.includes(`href="${listing}"`));
      const quotes = home.match(/<blockquote[^>]*>/g) ?? [];
      assert.equal(quotes.length, 6);
      assert.equal((visibleText(home).match(/[A-Z][a-z]+ [A-Z]\., on Google/g) ?? []).length, 6);
      for (const quote of quotes) assert.ok(quote.includes(`cite="${listing}"`), quote);
      for (const { file, html } of pages) assert.doesNotMatch(html, /practo/i, file);
    });

    await t.test('tells patients which Dwarka Dental this is', () => {
      const description = first(read('/'), /<meta name="description" content="([^"]+)/);
      for (const text of [description, visibleText(read('/contact-us/'))]) {
        assert.match(text, /Dr\. Jaiveer Yadav and Dr\. Komal Yadav/);
        assert.match(text, /Sector 11/);
      }
      for (const { file, html } of pages) {
        for (const [, text] of html.matchAll(/wa\.me\/\d+\?text=([^"&]+)/g)) {
          assert.match(decodeURIComponent(text), /^Hello Dwarka Dental, Sector 11 \(Dr\. Jaiveer and Dr\. Komal\)\. I /, file);
        }
      }
    });

    await t.test('shows the clinic on a map that loads late, and says so on the privacy page', () => {
      for (const path of ['/', '/contact-us/']) {
        const [map] = read(path).match(/<iframe[^>]*>/) ?? [];
        assert.ok(map, path);
        assert.match(map, /src="https:\/\/www\.google\.com\/maps\/embed\?[^"]*0x390d1ad09db896e5%3A0x9b7b2a215a0a65bd/);
        assert.match(map, /loading="lazy"/);
        assert.match(map, /title="Map showing Dwarka Dental"/);
      }
      assert.match(visibleText(read('/privacy/')), /map on the home and Find us pages comes from Google/);
    });

    await t.test('links the clinic Instagram from every page and tells search engines it is ours', () => {
      const instagram = 'https://www.instagram.com/dentaldwarka/';
      for (const { file, html } of pages) {
        if (html.includes('<footer')) assert.ok(html.includes(`href="${instagram}" aria-label="Instagram @dentaldwarka"`), file);
      }
      assert.ok(read('/').includes(`"sameAs":["${instagram}"]`));
    });

    await t.test('shows the fee and address wherever people decide', () => {
      for (const path of ['/book-appointment/', '/dr-komal-yadav/', '/dr-jaiveer-yadav/', '/kids-dentistry/']) {
        const main = visibleText(read(path).match(/<main[\s\S]*<\/main>/)[0]);
        assert.ok(main.includes('₹500') && main.includes('Pocket 4'), path);
      }
      const home = visibleText(read('/').match(/<main[\s\S]*<\/main>/)[0]);
      assert.ok(home.indexOf('₹500') > home.indexOf('Plan your visit'), 'the fee is not a headline');
      assert.match(visibleText(read('/').match(/<h1[\s\S]*?<\/h1>/)[0]), /dental clinic in Sector 11, Dwarka/);
    });

    await t.test('gives search engines readable clinic details', () => {
      for (const { file, html } of fullPages) {
        const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
        const clinic = blocks.find((block) => block['@type'] === 'Dentist');
        assert.equal(clinic.address.postalCode, '110075', file);
        assert.equal(clinic.makesOffer.price, 500, file);
        assert.ok(clinic.url.startsWith(`${site}${base}/`), clinic.url);
      }
    });

    await t.test('stays within the dental council rules', () => {
      for (const { file, html } of fullPages) {
        const text = visibleText(html);
        assert.doesNotMatch(text, /\b(best|painless|guaranteed?|no\. ?1|number one|testimonials?|pediatric dentist|paediatric dentist)\b/i, file);
        assert.ok(text.includes('HN008350') && text.includes('A-9169'), `${file}: registration numbers`);
        assert.ok(!html.includes('AggregateRating') && !html.includes('"Review"'), file);
      }
      assert.doesNotMatch(visibleText(read('/dr-komal-yadav/')), /specialist/i);
      assert.match(visibleText(read('/dr-jaiveer-yadav/')), /Professor, SGT University/);
      for (const { file, html } of fullPages) assert.doesNotMatch(visibleText(html), /associate professor|\breader\b|visiting (doctor|specialist|dentist)/i, file);
    });
  });
}
