const test = require('node:test');
const assert = require('node:assert/strict');
const {
  usesSpanishInvoices,
  verifactuActive,
  supportsUpi,
  supportsGstr1,
  withCountryPrefix,
  usesKenyanInvoices,
  supportsMpesa,
  taxWording,
  shopTaxId,
  normalizeKenyaPhone,
  normalizePhone,
  taxRateFor,
  isValidKraPin,
} = require('../src/lib/region');

test('VERI*FACTU needs both the switch and a euro shop; Spanish wording follows the switch', () => {
  assert.equal(verifactuActive({ vfEnabled: true, currencyCode: 'EUR' }), true);
  assert.equal(verifactuActive({ vfEnabled: true, currencyCode: 'INR' }), false);
  assert.equal(verifactuActive({ vfEnabled: false, currencyCode: 'EUR' }), false);
  assert.equal(verifactuActive(null), false);
  assert.equal(usesSpanishInvoices({ vfEnabled: true }), true);
  assert.equal(usesSpanishInvoices({ vfEnabled: false }), false);
});

test('UPI only for rupee shops; India prefix only on 10-digit numbers from rupee shops', () => {
  assert.equal(supportsUpi({ currencyCode: 'INR' }), true);
  assert.equal(supportsUpi({ currencyCode: 'EUR' }), false);
  assert.equal(withCountryPrefix({ currencyCode: 'INR' }, '9999900000'), '919999900000');
  assert.equal(withCountryPrefix({ currencyCode: 'INR' }, '919999900000'), '919999900000');
  assert.equal(withCountryPrefix({ currencyCode: 'EUR' }, '9999900000'), '9999900000');
});

// --- Kenya -----------------------------------------------------------------

test('KES identifies a Kenyan shop; UPI and GSTR-1 do not apply to it', () => {
  assert.equal(usesKenyanInvoices({ currencyCode: 'KES' }), true);
  assert.equal(usesKenyanInvoices({ currencyCode: 'INR' }), false);
  assert.equal(usesKenyanInvoices({ currencyCode: 'EUR' }), false);
  assert.equal(usesKenyanInvoices(null), false);

  assert.equal(supportsUpi({ currencyCode: 'KES' }), false);
  assert.equal(supportsUpi(undefined), false);
  assert.equal(supportsGstr1({ currencyCode: 'KES' }), false);
  assert.equal(supportsGstr1({ currencyCode: 'INR' }), true);

  // M-Pesa is Safaricom's Kenyan rail: shilling shops only.
  assert.equal(supportsMpesa({ currencyCode: 'KES' }), true);
  assert.equal(supportsMpesa({ currencyCode: 'INR' }), false);
  assert.equal(supportsMpesa({ currencyCode: 'EUR' }), false);
  assert.equal(supportsMpesa(undefined), false);
});

test('tax wording: India splits CGST/SGST, Spain IVA, Kenya one VAT line', () => {
  const kes = taxWording({ currencyCode: 'KES' });
  assert.equal(kes.line, 'VAT');
  assert.equal(kes.total, 'VAT (incl.)');
  assert.equal(kes.split, false, 'Kenya has no central/state split');

  const india = taxWording({ currencyCode: 'INR' });
  assert.equal(india.line, 'GST');
  assert.equal(india.split, true);

  const spain = taxWording({ currencyCode: 'EUR', vfEnabled: true });
  assert.equal(spain.line, 'IVA');
  assert.equal(spain.split, false);
});

test('the printed tax id follows the region: KRA PIN / GSTIN / NIF', () => {
  // Kenya: only with tax on, and only its own identifier.
  assert.deepEqual(shopTaxId({ currencyCode: 'KES', gstEnabled: true, kraPin: 'P051234567X' }), { label: 'KRA PIN', value: 'P051234567X' });
  assert.equal(shopTaxId({ currencyCode: 'KES', gstEnabled: true, gstNumber: '22AAAAA0000A1Z5' }), null, 'a GSTIN is never printed on a Kenyan invoice');
  assert.equal(shopTaxId({ currencyCode: 'KES', gstEnabled: false, kraPin: 'P051234567X' }), null);
  // India unchanged.
  assert.deepEqual(shopTaxId({ currencyCode: 'INR', gstEnabled: true, gstNumber: '22AAAAA0000A1Z5' }), { label: 'GSTIN', value: '22AAAAA0000A1Z5' });
  // Spain follows the VERI*FACTU switch, tax toggle irrelevant.
  assert.deepEqual(shopTaxId({ currencyCode: 'EUR', vfEnabled: true, vfNif: 'B12345678' }), { label: 'NIF', value: 'B12345678' });
});

test('Kenyan phone formats all canonicalise to 2547XXXXXXXX / 2541XXXXXXXX', () => {
  assert.equal(normalizeKenyaPhone('0712 345 678'), '254712345678');
  assert.equal(normalizeKenyaPhone('0712345678'), '254712345678');
  assert.equal(normalizeKenyaPhone('712345678'), '254712345678');
  assert.equal(normalizeKenyaPhone('+254712345678'), '254712345678');
  assert.equal(normalizeKenyaPhone('254712345678'), '254712345678');
  assert.equal(normalizeKenyaPhone('0110 123 456'), '254110123456', '01XXXXXXXX is the other Kenyan mobile prefix');
  // Not Kenyan mobiles: landlines, short codes, foreign numbers, junk.
  assert.equal(normalizeKenyaPhone('0202000000'), '', 'Nairobi landline is not a mobile');
  assert.equal(normalizeKenyaPhone('9999900000'), '', 'an Indian 10-digit number is not Kenyan');
  assert.equal(normalizeKenyaPhone(''), '');
  assert.equal(normalizeKenyaPhone(null), '');
});

test('normalizePhone canonicalises only for KES shops and keeps the raw input otherwise', () => {
  assert.equal(normalizePhone('KES', '0712 345 678'), '254712345678');
  // A number we can't interpret is left exactly as typed, never dropped.
  assert.equal(normalizePhone('KES', '0202000000'), '0202000000');
  assert.equal(normalizePhone('INR', '9999900000'), '9999900000');
  assert.equal(normalizePhone('EUR', '+34 612 34 56 78'), '+34 612 34 56 78');
});

test('VAT classes: only STANDARD carries the stored rate, unknown classes charge nothing', () => {
  const settings = { gstEnabled: true };
  assert.equal(taxRateFor({ taxRate: 16, taxClass: 'STANDARD' }, settings), 16);
  assert.equal(taxRateFor({ taxRate: 16, taxClass: 'ZERO_RATED' }, settings), 0);
  assert.equal(taxRateFor({ taxRate: 16, taxClass: 'EXEMPT' }, settings), 0);
  assert.equal(taxRateFor({ taxRate: 16, taxClass: 'NONE' }, settings), 0);
  assert.equal(taxRateFor({ taxRate: 16, taxClass: 'MADE_UP' }, settings), 0, 'an unrecognised class never invents tax');
  assert.equal(taxRateFor({ taxRate: 16 }, settings), 16, 'no class stored = old behaviour (STANDARD)');
  // Tax switched off still wins over everything.
  assert.equal(taxRateFor({ taxRate: 16, taxClass: 'STANDARD' }, { gstEnabled: false }), 0);
  assert.equal(taxRateFor({ taxRate: 16 }, undefined), 0);
});

test('KRA PIN: structural check only (letter + 9 digits + check letter)', () => {
  assert.equal(isValidKraPin('P051234567X'), true);
  assert.equal(isValidKraPin('p051234567x'), true, 'lower case is upper-cased first');
  assert.equal(isValidKraPin(' P051234567X '), true, 'trimmed');
  assert.equal(isValidKraPin('P051234567'), false, '10 characters');
  assert.equal(isValidKraPin('P05123456789'), false, '12 characters');
  assert.equal(isValidKraPin('051234567XX'), false, 'must start with a letter');
  assert.equal(isValidKraPin(''), false);
  assert.equal(isValidKraPin(null), false);
});
