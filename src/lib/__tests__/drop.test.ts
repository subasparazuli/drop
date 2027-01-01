import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cleanBarcodeProductQuery,
  computeMineSavings,
  extractUrlFromText,
  filterHomeMatches,
  formatEpochDayDate,
  formatMoney,
  formatPerServe,
  formatTotal,
  parseIncomingDeepLink,
  summarizePriceHistory,
} from '../format.ts';
import { evaluateCodeForOffer, getBestCodeForOffer } from '../stores.ts';
import type { DiscountCode, HomeProduct, StoreOffer } from '../types.ts';

test('formats currency, totals, per-serve, and dates per country', () => {
  assert.equal(formatMoney(63.96, 'AU'), 'A$63.96');
  assert.equal(formatMoney(49.99, 'US'), '$49.99');
  assert.equal(formatTotal(79.95, null, 'AU'), 'A$79.95+');
  assert.equal(formatTotal(79.95, 0, 'AU'), 'A$79.95');
  assert.equal(formatPerServe(189.45, 74, 'AU'), 'A$2.56 / serve');
  assert.equal(formatPerServe(50, 25, 'US'), '$2.00 / serving');
  assert.equal(formatEpochDayDate(20816, 'AU'), '29 Dec');
  assert.equal(formatEpochDayDate(20816, 'US'), 'Dec 29');
});

test('computes paste-link savings correctly', () => {
  const offer: StoreOffer = {
    store: 'Mr Vitamins',
    host: 'www.mrvitamins.com.au',
    url: 'https://www.mrvitamins.com.au/p',
    title: 'OxyShred',
    price: 73.96,
    was: null,
    ship: 0,
    total: 73.96,
    live: true,
    flavours: [],
    at: 1798739481861,
    past: [],
    best: '',
    guessed: false,
  };

  assert.deepEqual(
    computeMineSavings(
      { price: 79.95, store: 'Supps247', total: 79.95, url: 'https://supps247.com.au/p' },
      offer,
      'AU'
    ),
    {
      text: 'That is A$5.99 less than your link at Supps247.',
      tone: 'ok',
    }
  );

  assert.deepEqual(
    computeMineSavings(
      { price: 73.96, store: 'Mr Vitamins', total: 73.96, url: 'https://www.mrvitamins.com.au/p' },
      offer,
      'AU'
    ),
    {
      text: 'Your link is already the lowest price.',
      tone: 'ok',
    }
  );
});

test('summarizes price history drops and lowest seen', () => {
  const summary = summarizePriceHistory(
    [
      [20811, 179.95],
      [20815, 195.0],
    ],
    189.45,
    'AU'
  );
  assert.equal(summary.isDrop, true);
  assert.match(summary.latestChangeText ?? '', /Dropped from A\$195\.00/);
  assert.equal(summary.lowestSeenText, 'Lowest seen A$179.95');
});

test('parses deep links and shared store URLs', () => {
  assert.deepEqual(
    parseIncomingDeepLink('Check this out https://supps247.com.au/products/oxyshred?variant=123!'),
    { q: 'https://supps247.com.au/products/oxyshred?variant=123' }
  );
  assert.deepEqual(
    parseIncomingDeepLink('https://www.shopdrop.online/?q=Optimum+Nutrition+Creatine&cc=US'),
    { q: 'Optimum Nutrition Creatine', cc: 'US' }
  );
  assert.deepEqual(
    parseIncomingDeepLink('drop://?view=popular&cc=AU'),
    { view: 'popular', cc: 'AU' }
  );
  assert.equal(
    extractUrlFromText('Deal: https://www.mrvitamins.com.au/whey.'),
    'https://www.mrvitamins.com.au/whey'
  );
});

test('filters home autocomplete matches and cleans barcode names', () => {
  const items: HomeProduct[] = [
    {
      brand: 'Optimum Nutrition',
      caps: false,
      from: 189.45,
      name: 'Optimum Nutrition Gold Standard Whey',
      photo: null,
      pick: 0,
      q: 'Optimum Nutrition Gold Standard Whey',
      short: 'Gold Standard Whey',
      sizes: [],
      sort: 'protein',
      stores: 12,
    },
  ];
  assert.equal(filterHomeMatches(items, 'gold protein').length, 1);
  assert.equal(filterHomeMatches(items, 'https://supps247.com.au/x').length, 0);
  assert.equal(
    cleanBarcodeProductQuery('Optimum Nutrition', 'Gold Standard 100% Whey Protein 2.27kg (Chocolate)'),
    'Optimum Nutrition Gold Standard 100% Whey'
  );
});

test('evaluates and picks the best discount code for an offer', () => {
  const codes: DiscountCode[] = [
    {
      code: 'SAVE10',
      host: 'supps247.com.au',
      pct: 10,
      off: null,
      min: 50,
      who: '',
      note: '',
      from: 'store',
      at: 0,
      yes: 3,
      no: 0,
    },
    {
      code: 'FIVEOFF',
      host: 'www.supps247.com.au',
      pct: null,
      off: 5,
      min: null,
      who: '',
      note: '',
      from: 'list',
      at: 0,
      yes: 1,
      no: 0,
    },
  ];

  const evalLow = evaluateCodeForOffer(codes[0], { price: 40, ship: 0, total: 40 });
  assert.equal(evalLow.applicable, false);

  const best = getBestCodeForOffer(codes, {
    host: 'www.supps247.com.au',
    price: 80,
    ship: 0,
    total: 80,
  });
  assert.equal(best?.code.code, 'SAVE10');
  assert.equal(best?.evaluation.discountedTotal, 72);
});
