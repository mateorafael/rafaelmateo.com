import { test, expect } from '@playwright/test';

// DoctoresRD is an EMR and telehealth app first; doctor lookup is a small secondary feature.
for (const [lang, path, lead, emr, tele, small] of [
  ['en', '', 'EMR and telehealth', /EMR \(electronic medical record\) and telehealth/, /telehealth consultations/, /small doctor lookup/],
  ['es', 'es/', 'Expediente clínico (EMR) y telesalud', /expediente clínico electrónico \(EMR\) y telesalud/, /consultas de telesalud/, /pequeño buscador de médicos/],
] as const) {
  test(`DoctoresRD copy leads with EMR and telehealth (${lang})`, async ({ page, baseURL }) => {
    const B = baseURL!.endsWith('/') ? baseURL! : baseURL! + '/';
    await page.goto(B + path);
    const card = await page.evaluate(() => {
      const c = document.querySelector('.card--product[data-project=doctoresrd]')!;
      return { teaser: c.querySelector('.card__teaser')!.textContent!.trim(), desc: c.querySelector('.card__desc')!.textContent!.trim() };
    });
    expect(card.teaser.startsWith(lead), card.teaser).toBe(true);
    expect(card.desc.split('\n')[0]).toMatch(emr);
    expect(card.desc).toMatch(tele);
    expect(card.desc.search(small), 'lookup comes after the EMR and telehealth lead').toBeGreaterThan(card.desc.search(tele));
    expect(card.desc + card.teaser).not.toContain('—');
    const ld = await page.evaluate(() => {
      const g = JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!)['@graph'] as { '@id': string; description?: string; applicationCategory?: string }[];
      return g.find((n) => n['@id'].endsWith('/#doctoresrd'))!;
    });
    expect(ld.description!.startsWith(lead)).toBe(true);
    expect(ld.applicationCategory).toBe('HealthApplication');
  });
}
