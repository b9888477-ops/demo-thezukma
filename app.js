'use strict';

// Prices and balances are integer USD cents. This file has no network dependencies.
const ZUKAMA_CONFIG = {
  assets: {
    logo: 'assets/logo-zukama.png',
    khqr: 'assets/khqr-demo.svg',
    games: {
      mlbb: 'assets/games/mlbb.png',
      freefire: 'assets/games/freefire.png',
      roblox: 'assets/games/roblox.png'
    },
    currency: {
      mlbb: 'assets/currency/mlbb-diamond.png',
      freefire: 'assets/currency/ff-diamond.png',
      roblox: 'assets/currency/robux.png'
    }
  },
  games: [
    {
      id: 'mlbb', name: 'Mobile Legends', short: 'ML', unit: 'diamonds', voucher: 'mlbbCard',
      fields: ['player', 'zone'],
      packages: [
        { amount: 50, priceCents: 99 },
        { amount: 100, bonusLabel: '+5', priceCents: 199 },
        { amount: 150, bonusLabel: '+10', priceCents: 299 },
        { amount: 250, bonusLabel: '+25', priceCents: 499, badge: 'popular' },
        { amount: 350, bonusLabel: '+40', priceCents: 699 },
        { amount: 500, bonusLabel: '+70', priceCents: 999 },
        { amount: 650, bonusLabel: '+95', priceCents: 1299 },
        { amount: 800, bonusLabel: '+125', priceCents: 1599 },
        { amount: 1000, bonusLabel: '+200', priceCents: 1999, badge: 'best' }
      ]
    },
    {
      id: 'freefire', name: 'Free Fire', short: 'FF', unit: 'diamonds', voucher: 'ffCard',
      fields: ['ffPlayer'],
      packages: [
        { amount: 100, priceCents: 99 },
        { amount: 200, bonusLabel: '+10', priceCents: 199 },
        { amount: 300, bonusLabel: '+20', priceCents: 299 },
        { amount: 500, bonusLabel: '+50', priceCents: 499, badge: 'popular' },
        { amount: 700, bonusLabel: '+80', priceCents: 699 },
        { amount: 1000, bonusLabel: '+140', priceCents: 999 },
        { amount: 1300, bonusLabel: '+200', priceCents: 1299 },
        { amount: 1600, bonusLabel: '+270', priceCents: 1599 },
        { amount: 2000, bonusLabel: '+400', priceCents: 1999, badge: 'best' }
      ]
    },
    {
      id: 'roblox', name: 'Roblox', short: 'RBX', unit: 'robux', voucher: 'robloxCard',
      fields: ['username'],
      packages: [
        { amount: 80, priceCents: 99 },
        { amount: 160, priceCents: 199 },
        { amount: 240, priceCents: 299 },
        { amount: 400, bonusLabel: '+20', priceCents: 499, badge: 'popular' },
        { amount: 560, bonusLabel: '+35', priceCents: 699 },
        { amount: 800, bonusLabel: '+80', priceCents: 999 },
        { amount: 1040, bonusLabel: '+120', priceCents: 1299 },
        { amount: 1280, bonusLabel: '+160', priceCents: 1599 },
        { amount: 1600, bonusLabel: '+240', priceCents: 1999, badge: 'best' }
      ]
    }
  ],
  promos: {
    ZUKAMA5: { percent: 5, minOrderCents: 0 },
    DEMO2: { discountCents: 200, minOrderCents: 1000 }
  },
  startingCents: 10000
};

// A new game's two asset paths may also be supplied on its game object.
for (const game of ZUKAMA_CONFIG.games) {
  if (game.icon) ZUKAMA_CONFIG.assets.games[game.id] = game.icon;
  if (game.currencyIcon) ZUKAMA_CONFIG.assets.currency[game.id] = game.currencyIcon;
}

const fields = {
  player: { label: 'player', max: 12, pattern: /^\d{5,12}$/, hint: 'playerHint', error: 'playerError' },
  ffPlayer: { label: 'player', max: 12, pattern: /^\d{6,12}$/, hint: 'playerHint', error: 'ffError' },
  zone: { label: 'zone', max: 6, pattern: /^\d{4,6}$/, hint: 'zoneHint', error: 'zoneError' },
  username: { label: 'username', max: 20, pattern: /^[a-zA-Z0-9_]{3,20}$/, hint: 'userHint', error: 'userError' }
};

function plainText(input, max, min = 0) {
  if (typeof input !== 'string') return null;
  const text = input.trim();
  return text.length >= min && text.length <= max &&
    !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(text) ? text : null;
}
function parseCents(input) {
  const text = plainText(input, 8);
  if (!text || !/^\d{1,3}(?:\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ''] = text.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return cents >= 100 && cents <= 50000 ? cents : null;
}
function money(cents) {
  return '$' + Math.floor(cents / 100) + '.' + String(cents % 100).padStart(2, '0');
}
function subtract(cents, deduction) {
  return Math.max(0, cents - deduction);
}
function priceQuote(priceCents, code = '') {
  const key = (plainText(code, 16) || '').toUpperCase();
  const offer = Object.prototype.hasOwnProperty.call(ZUKAMA_CONFIG.promos, key) ? ZUKAMA_CONFIG.promos[key] : null;
  if (code !== '' && !offer) return { error: 'unknown' };
  if (offer && priceCents < offer.minOrderCents) return { error: 'minimum' };
  const discountCents = offer ? Math.min(priceCents, offer.discountCents ?? Math.round(priceCents * offer.percent / 100)) : 0;
  return { priceCents, discountCents, totalCents: subtract(priceCents, discountCents) };
}
function sellQuote(faceCents) {
  const feeCents = Math.round(faceCents * 10 / 100);
  return { faceCents, feeCents, totalCents: subtract(faceCents, feeCents) };
}
function validPlayer(field, value) {
  return typeof value === 'string' && fields[field].pattern.test(value.trim());
}
function validSerial(value) {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{2,31}$/i.test(value.trim());
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ZUKAMA_CONFIG, plainText, parseCents, money, subtract, priceQuote, sellQuote, validPlayer, validSerial };
}
if (typeof window !== 'undefined') {
  window.ZUKAMA_CONFIG = ZUKAMA_CONFIG;
  startStore();
}

function startStore() {
  const { assets, games, startingCents } = window.ZUKAMA_CONFIG;
  // Each phrase is kept next to its translation. Product names and codes retain their spelling.
  const phrases = {
    ribbon: ['របៀបសាកល្បង — សាកល្បងទិញ និងលក់តែប៉ុណ្ណោះ • មិនប្រើប្រាក់ពិត ឬគណនីពិតទេ', 'DEMO MODE — Simulated Buy & Sell Only • No Real Money or Real Accounts'],
    mode: ['ជ្រើសរើសសេវា', 'Store mode'], language: ['ភាសា', 'Language'],
    wallet: ['កាបូបសាកល្បង', 'Demo Wallet'], balance: ['សមតុល្យសាកល្បង', 'Demo balance'],
    reset: ['កំណត់ឡើងវិញ', 'Reset Demo'], topUp: ['ទិញ / បញ្ចូលហ្គេម', 'Buy / Top-Up'],
    trade: ['លក់ / ដាក់លក់', 'Sell / Trade'], buyHead: ['បញ្ចូលហ្គេម', 'Game Top-Up'],
    sellHead: ['លក់ប័ណ្ណហ្គេម', 'Sell Game Vouchers'],
    buyOrders: ['ការទិញ', 'Buy orders'], sellOrders: ['ការលក់', 'Sell orders'],
    temporary: ['មិនអាចរក្សាទុកក្នុងកម្មវិធីរុករកបានទេ។ ទិន្នន័យមានតែក្នុងទំព័រនេះប៉ុណ្ណោះ។', 'Browser storage is unavailable. Changes will last only for this page session.'],
    chooseGame: ['ជ្រើសរើសហ្គេម', 'Select a game'], choosePack: ['ជ្រើសរើសកញ្ចប់', 'Select a package'],
    packages: ['កញ្ចប់', 'packages'], checkout: ['ទូទាត់ប្រាក់', 'Checkout'],
    diamonds: ['ពេជ្រ', 'Diamonds'], robux: ['Robux', 'Robux'],
    popular: ['ពេញនិយម', 'Popular'], best: ['ចំណេញបំផុត', 'Best Value'],
    player: ['លេខសម្គាល់អ្នកលេង', 'Player ID'], zone: ['លេខតំបន់', 'Zone ID'],
    username: ['ឈ្មោះអ្នកប្រើ', 'Username'], playerHint: ['ឧ. 12345678', 'e.g. 12345678'],
    zoneHint: ['ឧ. 1234', 'e.g. 1234'], userHint: ['ឧ. Demo_Player', 'e.g. Demo_Player'],
    playerError: ['សូមបញ្ចូលលេខពី 5 ដល់ 12 ខ្ទង់។', 'Enter 5–12 digits.'],
    ffError: ['សូមបញ្ចូលលេខពី 6 ដល់ 12 ខ្ទង់។', 'Enter 6–12 digits.'],
    zoneError: ['សូមបញ្ចូលលេខពី 4 ដល់ 6 ខ្ទង់។', 'Enter 4–6 digits.'],
    userError: ['ប្រើអក្សរឡាតាំង លេខ ឬសញ្ញា _ ពី 3 ដល់ 20 តួ។', 'Use 3–20 letters (A–Z), numbers or underscores.'],
    fakeId: ['សូមប្រើតែព័ត៌មានប្រឌិតសម្រាប់សាកល្បង។', 'Use fictional player details only.'],
    promo: ['កូដបញ្ចុះតម្លៃ', 'Promo code'], viewCodes: ['មើលកូដ', 'View codes'],
    codeHint: ['បញ្ចូលកូដ', 'Enter promo code'], apply: ['ប្រើកូដ', 'Apply'], remove: ['ដកចេញ', 'Remove'],
    codes: ['កូដសាកល្បង', 'Demo promo codes'], off5: ['បញ្ចុះតម្លៃ 5% លើគ្រប់កញ្ចប់', '5% off any package'],
    off2: ['បញ្ចុះតម្លៃ $2.00 ពេលទិញចាប់ពី $10.00', '$2.00 off orders of $10.00 or more'],
    unknown: ['កូដនេះមិនត្រឹមត្រូវទេ។', 'Enter a valid demo promo code.'],
    minimum: ['កូដ DEMO2 តម្រូវឱ្យទិញយ៉ាងតិច $10.00។', 'DEMO2 requires a minimum order of $10.00.'],
    applied: ['បានប្រើកូដបញ្ចុះតម្លៃ', 'Code applied'], selectFirst: ['សូមជ្រើសរើសកញ្ចប់ជាមុន។', 'Select a package first.'],
    payment: ['វិធីទូទាត់ប្រាក់', 'Payment method'], qr: ['ស្កេន KHQR សាកល្បង', 'Demo KHQR Scan'],
    subtotal: ['តម្លៃដើម', 'Subtotal'], discount: ['បញ្ចុះតម្លៃ', 'Discount'], total: ['សរុប', 'Total'],
    pay: ['បញ្ជាក់ការបញ្ចូលហ្គេម', 'Confirm Top-Up'], showQR: ['បង្ហាញ KHQR សាកល្បង', 'Show Demo KHQR'],
    fakeOnly: ['សម្រាប់សាកល្បងប៉ុណ្ណោះ មិនកាត់ប្រាក់ពិតទេ', 'Simulation only. No real money is charged.'],
    low: ['សមតុល្យក្នុងកាបូបសាកល្បងមិនគ្រប់គ្រាន់ទេ។', 'Insufficient Demo Wallet balance.'],
    qrHelp: ['កុំស្កេន។ ការសាកល្បងនេះមិនកាត់ប្រាក់ពីកាបូបរបស់អ្នកទេ។', 'Do not scan. This simulation leaves your Demo Wallet unchanged.'],
    finishQR: ['បញ្ចប់ការទូទាត់សាកល្បង', 'Simulate Payment Completed'],
    receipt: ['បង្កាន់ដៃសាកល្បង', 'Demo Receipt'], success: ['ការសាកល្បងបានជោគជ័យ', 'Simulated Success'],
    approved: ['បានអនុម័តសាកល្បង', 'Simulated Approved'], pending: ['កំពុងរង់ចាំការអនុម័ត', 'Pending'],
    copy: ['ចម្លងបង្កាន់ដៃសាកល្បង', 'Copy Demo Receipt'], copied: ['បានចម្លង', 'Copied'],
    copyManually: ['សូមជ្រើសរើស និងចម្លងអត្ថបទខាងក្រោម។', 'Select and copy the receipt below.'],
    orderId: ['លេខបញ្ជាទិញ', 'Order ID'], date: ['កាលបរិច្ឆេទ', 'Date and time'],
    amount: ['ចំនួនទឹកប្រាក់', 'Amount'], after: ['សមតុល្យក្រោយប្រតិបត្តិការ', 'Balance after transaction'],
    instant: ['លក់ភ្លាមៗ', 'Instant Sell'], market: ['ទីផ្សារសាកល្បង', 'Mock Marketplace'],
    itemType: ['ជ្រើសរើសប្រភេទប័ណ្ណ', 'Select a voucher'], value: ['តម្លៃលើប័ណ្ណ', 'Face value'],
    robloxCard: ['ប័ណ្ណអំណោយ Roblox', 'Roblox Gift Card'], mlbbCard: ['ប័ណ្ណពេជ្រ MLBB', 'MLBB Diamond Voucher'],
    ffCard: ['ប័ណ្ណ Free Fire', 'Free Fire Voucher'], creditCard: ['ប័ណ្ណបញ្ចូលប្រាក់ហ្គេម', 'Gaming Credit Voucher'],
    custom: ['ផ្សេងទៀត', 'Custom'], customValue: ['តម្លៃសាកល្បង ($1–$500)', 'Custom value ($1–$500)'],
    badPrice: ['បញ្ចូលចំនួនពី $1 ដល់ $500 មានខ្ទង់ទសភាគមិនលើសពីពីរ។', 'Enter $1–$500 with up to two decimal places.'],
    warning: ['សម្រាប់សាកល្បងប៉ុណ្ណោះ — កុំបញ្ចូលកូដប័ណ្ណអំណោយពិត ពាក្យសម្ងាត់ លេខកូដប្រើបានតែម្ដង ឬលេខគណនីធនាគារ។', 'DEMO ONLY — Do NOT enter real gift card codes, passwords, OTPs, or bank account numbers.'],
    serial: ['លេខសម្គាល់ប្រឌិត', 'Fake serial / reference code'], note: ['កំណត់ចំណាំ (ស្រេចចិត្ត)', 'Note (optional)'],
    noteHint: ['មិនលើសពី 120 តួ', 'Up to 120 characters'],
    badSerial: ['ប្រើអក្សរឡាតាំង លេខ ឬសញ្ញា - និង _ ពី 3 ដល់ 32 តួ។', 'Enter a fictional 3–32 character code starting with a letter or number. Use A–Z, 0–9, - or _.'],
    quote: ['តម្លៃទទួលទិញសាកល្បង', 'Instant sell quote'], fee: ['កម្រៃសេវាសាកល្បង (10%)', 'Mock platform fee (10%)'],
    net: ['ប្រាក់សាកល្បងដែលទទួលបាន', 'Net demo payout'], sellNow: ['លក់ឱ្យ The ZukaMa', 'Sell to The ZukaMa'],
    creditNote: ['ប្រាក់សាកល្បងនឹងចូលក្នុងកាបូបរបស់អ្នកក្រោយពេលអនុម័ត។', 'After approval, the payout goes to your Demo Wallet.'],
    processing: ['កំពុងពិនិត្យប័ណ្ណសាកល្បងរបស់អ្នក។', 'Checking your simulated trade-in.'],
    listings: ['ទំនិញដាក់លក់', 'Listings'], create: ['ដាក់ទំនិញសាកល្បងលក់', 'Create a demo listing'],
    title: ['ចំណងជើង', 'Title'], titleHint: ['ឧ. ប័ណ្ណអំណោយ Roblox', 'e.g. Roblox Gift Card'],
    category: ['ប្រភេទហ្គេម', 'Game category'], asking: ['តម្លៃលក់សាកល្បង ($1–$500)', 'Demo asking price ($1–$500)'],
    description: ['ការពិពណ៌នាខ្លី', 'Short description'], descHint: ['ពិពណ៌នាទំនិញប្រឌិតរបស់អ្នក', 'Describe your fictional item'],
    required: ['សូមបំពេញប្រអប់នេះ។', 'Please fill in this field.'],
    badText: ['សូមប្រើអត្ថបទធម្មតា ដោយមិនមានសញ្ញា < ឬ >។', 'Use plain text without < or >.'],
    post: ['ដាក់លក់', 'Post listing'], posted: ['បានដាក់លក់រួចរាល់។', 'Demo listing posted.'],
    available: ['នៅសល់', 'available'], sold: ['បានលក់ (DEMO)', 'SOLD (DEMO)'],
    listingLabel: ['ទំនិញសាកល្បង · DEMO', 'DEMO LISTING'], mine: ['របស់ខ្ញុំ', 'Yours'],
    simulateBuy: ['ទិញសាកល្បង', 'Simulated Buy'], confirmBuy: ['បញ្ជាក់ការទិញ', 'Confirm purchase'],
    buyerNote: ['អ្នកកំពុងសាកល្បងជាអ្នកទិញ។ តម្លៃនេះនឹងត្រូវកាត់ពីកាបូបសាកល្បងរបស់អ្នក។', 'You are acting as the buyer. This price will be deducted from your Demo Wallet.'],
    delete: ['លុប', 'Delete'], deleteTitle: ['លុបទំនិញនេះចេញពីទីផ្សារ?', 'Delete this listing?'],
    sample0: ['ប័ណ្ណអំណោយសម្រាប់បញ្ចូលប្រាក់ក្នុងហ្គេម Roblox។', 'A sample gift card for Roblox credit.'],
    sample1: ['ប័ណ្ណសម្រាប់បញ្ចូលពេជ្រក្នុងហ្គេម Mobile Legends។', 'Sample diamond voucher for Mobile Legends.'],
    sample2: ['ប័ណ្ណបញ្ចូលពេជ្រសម្រាប់អ្នកលេង Free Fire។', 'A sample Free Fire diamond top-up voucher.'],
    activity: ['ប្រវត្តិប្រតិបត្តិការ', 'Transaction history'], all: ['ទាំងអស់', 'All'], buy: ['ទិញ', 'Buy'],
    sell: ['លក់', 'Sell'], listing: ['ទីផ្សារ', 'Listing'], none: ['មិនទាន់មានប្រតិបត្តិការទេ', 'No transactions yet'],
    noResults: ['មិនមានប្រតិបត្តិការប្រភេទនេះទេ', 'No matching transactions'],
    resetTitle: ['កំណត់ការសាកល្បងឡើងវិញ?', 'Reset the demo?'],
    resetText: ['សមតុល្យនឹងត្រឡប់ទៅ $100.00 វិញ។ ប្រវត្តិ និងទំនិញដែលអ្នកបានដាក់លក់នឹងត្រូវលុប ហើយទំនិញគំរូនឹងត្រឡប់មកវិញ។', 'Restore the $100.00 wallet and the three sample listings. This clears your transaction history and removes your listings.'],
    close: ['បិទ', 'Close'], cancel: ['បោះបង់', 'Cancel'],
    footer: ['សាកល្បងតែប៉ុណ្ណោះ • ទិន្នន័យរក្សាទុកក្នុងកម្មវិធីរុករកនេះ', 'Simulation only • Data stays in this browser']
  };

  const $ = id => document.getElementById(id);
  const all = selector => document.querySelectorAll(selector);
  const element = (tag, cls = '', text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  function icon(key) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const use = document.createElementNS(ns, 'use');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#i-' + key);
    svg.append(use);
    return svg;
  }
  function button(cls, text, action, iconKey) {
    const node = element('button', cls);
    node.type = 'button';
    if (iconKey) node.append(icon(iconKey));
    if (text) node.append(element('span', '', text));
    node.addEventListener('click', action);
    return node;
  }
  function press(node, active) {
    node.setAttribute('aria-pressed', String(active));
  }
  function label(node, text) {
    node.setAttribute('aria-label', text);
    node.title = text;
  }
  function line(key, value, cls = '') {
    const row = element('div', 'line ' + cls);
    row.append(element('span', '', key), element('strong', '', value));
    return row;
  }
  function error(input, key) {
    $(input.id + '-error').textContent = key ? t(key) : '';
    input.setAttribute('aria-invalid', String(Boolean(key)));
  }
  function clearErrors(form) {
    form.querySelectorAll('.error').forEach(p => { p.textContent = ''; });
    form.querySelectorAll('[aria-invalid]').forEach(field => field.removeAttribute('aria-invalid'));
  }

  // Test all local paths together so a missing set produces just one diagnostic.
  const missing = new Set();
  function localImage(path, ready, fail) {
    const image = element('img');
    image.alt = '';
    image.hidden = true;
    image.addEventListener('load', () => {
      image.hidden = false;
      ready();
    }, { once: true });
    image.addEventListener('error', () => {
      image.hidden = true;
      missing.add(path);
      fail();
    }, { once: true });
    if (typeof path === 'string' && /^assets\/(?:[\w-]+\/)*[\w-]+\.(?:jpe?g|png|webp|svg)$/i.test(path)) {
      image.src = path;
    } else {
      missing.add(path);
      fail();
    }
    return image;
  }
  const paths = [assets.logo, assets.khqr, ...Object.values(assets.games), ...Object.values(assets.currency)];
  Promise.all(paths.map(path => new Promise(resolve => localImage(path, resolve, resolve)))).then(() => {
    if (missing.size) console.info('Missing local assets: ' + Array.from(missing).join(', '));
    if (!missing.has(assets.logo)) {
      const favicon = element('link');
      favicon.rel = 'icon';
      favicon.href = assets.logo;
      document.head.append(favicon);
    }
  });
  function art(path, monogram, cls) {
    const box = element('span', 'art ' + cls);
    const fallback = element('span', 'mono', monogram);
    box.setAttribute('aria-hidden', 'true');
    box.append(fallback);
    if (path && !missing.has(path)) {
      box.append(localImage(path, () => { fallback.hidden = true; }, () => { fallback.hidden = false; }));
    }
    return box;
  }
  const gameArt = (game, cls = 'small-art') => art(assets.games[game.id], game.short, cls);
  const gameById = id => games.find(g => g.id === id);
  const credit = { id: 'credit', short: '$', voucher: 'creditCard' };
  const vouchers = [gameById('roblox'), ...games.filter(g => g.id !== 'roblox'), credit];
  const voucherById = id => vouchers.find(g => g.id === id);
  const seedInfo = [['roblox', 1000, 875], ['mlbb', 500, 450], ['freefire', 2000, 1750]];
  const storageKey = 'the-zukama-demo-v1';
  const validCents = n => Number.isSafeInteger(n) && n >= 0;
  function fresh(lang = 'km') {
    return {
      lang, balanceCents: startingCents, orders: [],
      listings: seedInfo.map(([game, , priceCents], i) => ({ id: 'sample-' + i, game, priceCents, sold: false, seed: i }))
    };
  }
  function validListing(item) {
    if (!item || typeof item.sold !== 'boolean' || !gameById(item.game) ||
        !validCents(item.priceCents) || item.priceCents < 100 || item.priceCents > 50000) return false;
    if (Number.isInteger(item.seed)) return seedInfo[item.seed]?.[0] === item.game && item.id === 'sample-' + item.seed;
    return item.seed === undefined && /^user-\d+-\d+$/.test(item.id) &&
      plainText(item.title, 60, 1) !== null && plainText(item.description, 180, 1) !== null;
  }
  function validOrder(o) {
    if (!o || !/^ZKM-DEMO-[A-Z0-9]{4,}$/.test(o.id) || !validCents(o.balanceCents) ||
        !validCents(o.totalCents) || !Number.isSafeInteger(o.at) || !Number.isFinite(new Date(o.at).getTime()) ||
        !['wallet', 'qr'].includes(o.method)) return false;
    if (o.mode === 'sell') return voucherById(o.game) && validCents(o.feeCents) && validCents(o.faceCents);
    if (!gameById(o.game)) return false;
    if (o.mode === 'listing') return Number.isInteger(o.seed) ? !!seedInfo[o.seed] : plainText(o.title, 60, 1) !== null;
    return o.mode === 'buy' && validCents(o.priceCents) && validCents(o.discountCents) &&
      validCents(o.amount) && plainText(o.bonusLabel, 15) !== null && plainText(o.code, 16) !== null &&
      gameById(o.game).fields.every(field => validPlayer(field, o.player?.[field]));
  }
  let memoryOnly = false;
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved && ['km', 'en'].includes(saved.lang) && validCents(saved.balanceCents) &&
          Array.isArray(saved.listings) && saved.listings.every(validListing) &&
          Array.isArray(saved.orders) && saved.orders.every(validOrder)) return saved;
    } catch {
      memoryOnly = true;
    }
    return fresh();
  }
  let state = load();
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      memoryOnly = false;
    } catch {
      memoryOnly = true;
    }
    $('volatile').hidden = !memoryOnly;
  }
  const t = key => phrases[key]?.[state.lang === 'km' ? 0 : 1] ?? key;
  const voucherName = game => t(game.voucher || game.name);
  const months = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];
  const timestamp = new Intl.DateTimeFormat('en-GB',
    { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  function stamp(at) {
    if (state.lang === 'en') return timestamp.format(at);
    const d = new Date(at);
    return [d.getDate(), months[d.getMonth()], d.getFullYear(), '·', d.toTimeString().slice(0, 5)].join(' ');
  }
  const packName = (game, pack) => [pack.amount.toLocaleString('en-US'), pack.bonusLabel, t(game.unit)].filter(Boolean).join(' ');
  const signed = order => (order.mode === 'sell' ? '+' : '-') + money(order.totalCents);
  function listingName(item) {
    if (item.seed === undefined) return item.title;
    return voucherName(gameById(item.game)) + ' · ' + money(seedInfo[item.seed][1]);
  }
  function orderName(o) {
    if (o.mode === 'listing') return listingName(o);
    if (o.mode === 'sell') return voucherName(voucherById(o.game)) + ' · ' + money(o.faceCents);
    const g = gameById(o.game);
    return g.name + ' · ' + packName(g, o);
  }

  let mode = 'buy';
  let sub = 'instant';
  let filter = 'all';
  let game = games[0];
  let pack = game.packages.find(p => p.badge === 'popular') || game.packages[0];
  let code = '';
  let voucher = vouchers[0];
  let preset = 1000;
  let pending = false;
  let pendingTimer;
  const modal = $('modal');
  const content = $('modal-content');
  const close = () => modal.close();

  function show(title, ...nodes) {
    $('modal-title').textContent = title;
    content.replaceChildren(...nodes);
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    $('close').focus({ preventScroll: true });
  }
  function confirmBox(title, nodes, actionLabel, onConfirm) {
    const controls = element('div', 'actions');
    controls.append(button('secondary', t('cancel'), close), button('primary', actionLabel, onConfirm));
    show(title, ...nodes, controls);
  }
  function renderStats() {
    all('[data-balance]').forEach(node => { node.textContent = money(state.balanceCents); });
    const sales = state.orders.filter(order => order.mode === 'sell').length;
    $('buys').textContent = state.orders.length - sales;
    $('sales').textContent = sales;
    $('volatile').hidden = !memoryOnly;
  }
  function renderMode() {
    $('headline').textContent = t(mode + 'Head');
    document.title = 'The ZukaMa · ' + t(mode + 'Head') + ' · DEMO';
    $('buy').hidden = mode !== 'buy';
    $('sell').hidden = mode !== 'sell';
    $('instant').hidden = sub !== 'instant';
    $('market').hidden = sub !== 'market';
    all('[data-mode]').forEach(b => press(b, b.dataset.mode === mode));
    all('[data-sub]').forEach(b => press(b, b.dataset.sub === sub));
  }
  function checkDot() {
    const dot = element('span', 'check');
    dot.append(icon('check'));
    return dot;
  }
  function renderGames() {
    $('games').replaceChildren();
    for (const g of games) {
      const tile = button('game', '', () => {
        if (game === g) return;
        game = g;
        pack = null;
        clearErrors($('checkout'));
        clearPromo();
        renderPlayers();
        renderPackages();
        renderTotal();
        Array.from($('games').children).forEach((b, i) => press(b, games[i] === game));
      });
      press(tile, g === game);
      tile.dataset.game = g.id;
      const cover = art(assets.games[g.id], '', 'cover');
      tile.append(cover, gameArt(g, 'game-icon'), element('span', 'game-name', g.name), checkDot());
      $('games').append(tile);
    }
  }
  function renderPackages() {
    $('packages').replaceChildren();
    $('pack-count').textContent = game.packages.length + ' ' + t('packages');
    for (const item of game.packages) {
      const tile = button('package', '', () => {
        pack = item;
        Array.from($('packages').children).forEach((b, i) => press(b, game.packages[i] === pack));
        $('package-error').textContent = '';
        if (code) applyCode(code);
        else { promoMessage(); renderTotal(); }
      });
      const details = element('span', 'pack-details');
      const amount = element('span', 'pack-amount', item.amount.toLocaleString('en-US'));
      if (item.bonusLabel) amount.append(element('span', 'bonus', item.bonusLabel));
      details.append(amount, element('span', 'price', money(item.priceCents)));
      tile.append(art(assets.currency[game.id], '$', 'currency ' + game.id), details);
      if (item.badge) tile.append(element('span', 'ribbon-tag ' + item.badge, t(item.badge)));
      tile.append(checkDot());
      tile.setAttribute('aria-label', [packName(game, item), money(item.priceCents), t(item.badge)].filter(Boolean).join(', '));
      press(tile, item === pack);
      $('packages').append(tile);
    }
  }
  function renderPlayers(keep = false) {
    const values = {};
    if (keep) $('players').querySelectorAll('input').forEach(input => { values[input.id] = input.value; });
    $('players').replaceChildren();
    for (const key of game.fields) {
      const spec = fields[key];
      const box = element('div');
      const labelRow = element('div', 'field-label');
      const fieldLabel = element('label', '', t(spec.label));
      fieldLabel.htmlFor = key;
      const help = button('help', '', () => show(t(spec.label), element('p', '', t('fakeId') + ' ' + t(spec.error)),
        element('p', 'hint', t(spec.hint))), 'help');
      label(help, t(spec.label) + ' · ' + t('fakeId'));
      labelRow.append(fieldLabel, help);
      const input = element('input');
      input.id = key;
      input.maxLength = spec.max;
      input.placeholder = t(spec.hint);
      input.value = values[key] || '';
      input.inputMode = key === 'username' ? 'text' : 'numeric';
      input.spellcheck = false;
      input.required = true;
      const msg = element('p', 'error');
      msg.id = key + '-error';
      msg.setAttribute('role', 'alert');
      input.setAttribute('aria-describedby', msg.id);
      input.addEventListener('input', () => error(input));
      box.append(labelRow, input, msg);
      $('players').append(box);
    }
  }
  function promoMessage(key = '') {
    $('promo-msg').className = code ? 'success' : 'error';
    $('promo-msg').textContent = key ? t(key) : '';
    $('promo').readOnly = Boolean(code);
    $('promo').setAttribute('aria-invalid', String(!!key && !code));
    $('apply').textContent = t(code ? 'remove' : 'apply');
  }
  function clearPromo() {
    code = '';
    $('promo').value = '';
    promoMessage();
  }
  function applyCode(raw) {
    code = '';
    const next = (plainText(raw, 16) || '').toUpperCase();
    const problem = !pack ? 'selectFirst' : !next ? 'unknown' : priceQuote(pack.priceCents, next).error;
    if (!problem) {
      code = next;
      $('promo').value = code;
    }
    promoMessage(problem || 'applied');
    renderTotal();
  }
  function chooseCode() {
    const choices = Object.keys(ZUKAMA_CONFIG.promos).map(key => {
      const option = button('offer', '', () => {
        close();
        $('promo').value = key;
        applyCode(key);
      });
      option.append(element('strong', '', key), element('span', '', t(key === 'DEMO2' ? 'off2' : 'off5')), icon('arrow'));
      return option;
    });
    show(t('codes'), ...choices);
  }
  function renderTotal() {
    const area = $('basket');
    const bill = priceQuote(pack?.priceCents || 0, code);
    area.replaceChildren();
    if (pack) {
      area.append(line(game.name, packName(game, pack), 'item-line'),
        line(t('subtotal'), money(bill.priceCents)),
        line(t('discount') + (code ? ' · ' + code : ''), (code ? '-' : '') + money(bill.discountCents),
          code ? 'savings' : 'no-savings'));
    } else {
      area.append(element('p', 'muted', t('selectFirst')));
    }
    area.append(line(t('total'), money(bill.totalCents), 'total'));
    const wallet = $('checkout').elements.method.value === 'wallet';
    $('pay-label').textContent = t(wallet ? 'pay' : 'showQR');
    $('checkout-error').textContent = wallet && bill.totalCents > state.balanceCents ? t('low') : '';
  }
  function checkout(event) {
    event.preventDefault();
    if (!pack) {
      $('package-error').textContent = t('selectFirst');
      $('packages').firstElementChild.focus();
      return;
    }
    const player = {};
    let firstError;
    for (const key of game.fields) {
      const input = $(key);
      player[key] = input.value.trim();
      if (!validPlayer(key, player[key])) {
        error(input, fields[key].error);
        if (!firstError) firstError = input;
      } else error(input);
    }
    if (firstError) { firstError.focus(); return; }
    if (!code && $('promo').value.trim()) {
      applyCode($('promo').value);
      if (!code) { $('promo').focus(); return; }
    }
    const bill = priceQuote(pack.priceCents, code);
    const method = $('checkout').elements.method.value;
    const order = { mode: 'buy', method, game: game.id, player, amount: pack.amount,
      bonusLabel: pack.bonusLabel || '', code, ...bill };
    if (method === 'wallet') {
      if (!record(order)) $('checkout-error').textContent = t('low');
      return;
    }
    const card = art(assets.khqr, 'DEMO KHQR — DO NOT SCAN / NO REAL PAYMENT', 'qr-card');
    card.removeAttribute('aria-hidden');
    card.setAttribute('role', 'img');
    card.setAttribute('aria-label', 'DEMO KHQR — DO NOT SCAN / NO REAL PAYMENT');
    const finish = button('primary full', t('finishQR'), () => {
      finish.disabled = true;
      record(order);
    }, 'check');
    show(t('qr'), card, line(orderName(order), money(order.totalCents)), element('p', 'warning', t('qrHelp')), finish);
  }

  function renderVouchers() {
    $('items').replaceChildren();
    for (const item of vouchers) {
      const tile = button('voucher', '', () => {
        voucher = item;
        Array.from($('items').children).forEach((b, i) => press(b, vouchers[i] === item));
        renderQuote();
      });
      tile.append(gameArt(item), element('span', '', voucherName(item)), checkDot());
      press(tile, item === voucher);
      $('items').append(tile);
    }
    $('presets').replaceChildren();
    const choices = [500, 1000, 2000, 5000, null];
    for (const cents of choices) {
      const tile = button('preset', cents ? '$' + (cents / 100) : t('custom'), () => {
        preset = cents;
        Array.from($('presets').children).forEach((b, i) => press(b, choices[i] === preset));
        $('custom-wrap').hidden = preset !== null;
        error($('custom'));
        if (preset === null) $('custom').focus();
        renderQuote();
      });
      press(tile, cents === preset);
      $('presets').append(tile);
    }
    $('custom-wrap').hidden = preset !== null;
  }
  const faceValue = () => preset ?? parseCents($('custom').value);
  function renderQuote() {
    const value = faceValue();
    const { feeCents, totalCents } = sellQuote(value || 0);
    const name = element('div', 'quote-name');
    name.append(gameArt(voucher), element('strong', '', voucherName(voucher)));
    $('quote-info').replaceChildren(name, line(t('value'), money(value || 0)),
      line(t('fee'), '-' + money(feeCents)), line(t('net'), '+' + money(totalCents), 'total credit'));
    $('sell-button').disabled = pending;
  }
  function instantSell(event) {
    event.preventDefault();
    if (pending) return;
    const value = faceValue();
    const serialOk = validSerial($('serial').value);
    const noteOk = plainText($('note').value, 120) !== null;
    error($('custom'), value ? '' : 'badPrice');
    error($('serial'), serialOk ? '' : 'badSerial');
    error($('note'), noteOk ? '' : 'badText');
    if (!value || !serialOk || !noteOk) {
      $(!value ? 'custom' : !serialOk ? 'serial' : 'note').focus();
      return;
    }
    // Serial and note are checked locally but never written to browser storage.
    const order = { mode: 'sell', method: 'wallet', game: voucher.id, ...sellQuote(value) };
    pending = true;
    $('sell-button').disabled = true;
    const status = element('p', 'pending', t('processing'));
    status.setAttribute('role', 'status');
    show(t('pending'), status, line(voucherName(voucher), '+' + money(order.totalCents), 'credit'));
    pendingTimer = setTimeout(() => {
      pending = false;
      $('serial').value = '';
      $('note').value = '';
      $('sell-button').disabled = false;
      record(order);
    }, 1200);
  }
  function cancelPending() {
    if (!pending) return;
    clearTimeout(pendingTimer);
    pending = false;
    $('sell-button').disabled = false;
  }
  function postListing(event) {
    event.preventDefault();
    $('posted').textContent = '';
    const title = plainText($('listing-title').value, 60, 1);
    const description = plainText($('description').value, 180, 1);
    const priceCents = parseCents($('asking').value);
    const category = $('category').value;
    for (const [id, value] of [['listing-title', title], ['description', description]]) {
      error($(id), value ? '' : $(id).value.trim() ? 'badText' : 'required');
    }
    error($('asking'), priceCents ? '' : 'badPrice');
    if (!title || !description || !priceCents || !gameById(category)) {
      $(!title ? 'listing-title' : !priceCents ? 'asking' : !description ? 'description' : 'category').focus();
      return;
    }
    state.listings.unshift({ id: 'user-' + Date.now() + '-' + state.listings.length,
      title, description, game: category, priceCents, sold: false });
    save();
    renderListings();
    $('post').reset();
    $('posted').textContent = t('posted');
    $('listings').firstElementChild.focus();
  }
  function buyListing(item) {
    if (item.sold) return;
    const msg = element('p', 'error');
    msg.setAttribute('role', 'alert');
    if (item.priceCents > state.balanceCents) msg.textContent = t('low');
    confirmBox(t('simulateBuy'), [element('span', 'badge', t('listingLabel')),
      line(listingName(item), money(item.priceCents)), line(t('wallet'), money(state.balanceCents)),
      element('p', 'muted', t('buyerNote')), msg], t('confirmBuy'), () => {
      if (item.sold || !state.listings.includes(item)) { close(); return; }
      const order = { mode: 'listing', method: 'wallet', game: item.game,
        totalCents: item.priceCents, seed: item.seed, title: item.title };
      if (!record(order, item)) msg.textContent = t('low');
    });
  }
  function deleteListing(item) {
    if (item.seed !== undefined) return;
    confirmBox(t('deleteTitle'), [element('p', '', listingName(item))], t('delete'), () => {
      state.listings = state.listings.filter(other => other !== item);
      save();
      close();
      $('posted').textContent = '';
      renderListings();
      $('listings').firstElementChild?.focus();
    });
  }
  function renderListings() {
    $('listings').replaceChildren();
    $('listing-count').textContent = state.listings.filter(o => !o.sold).length + ' ' + t('available');
    for (const item of state.listings) {
      const card = element('article', 'listing' + (item.sold ? ' sold' : ''));
      card.tabIndex = -1;
      const g = gameById(item.game);
      const head = element('div', 'list-head');
      const tags = element('div', 'list-tags');
      tags.append(element('span', 'badge', t('listingLabel')), element('span', 'muted', g.name));
      head.append(gameArt(g), tags);
      if (item.seed === undefined) {
        const trash = button('trash', '', () => deleteListing(item), 'trash');
        label(trash, t('delete') + ' · ' + listingName(item));
        head.append(trash);
      }
      const description = item.seed === undefined ? item.description : t('sample' + item.seed);
      const group = element('div', 'listing-actions');
      const buy = button('secondary', t(item.sold ? 'sold' : 'simulateBuy'), () => buyListing(item));
      buy.disabled = item.sold;
      group.append(element('strong', 'price', money(item.priceCents)), buy);
      card.append(head, element('h3', '', listingName(item)), element('p', 'muted', description), group);
      $('listings').append(card);
    }
  }

  // All three paths commit one order. Only wallet debits consume the local balance.
  function record(order, listing) {
    const credit = order.mode === 'sell';
    const debitCents = credit || order.method === 'qr' ? 0 : order.totalCents;
    if (debitCents > state.balanceCents) return false;
    const balanceCents = credit ? state.balanceCents + order.totalCents : subtract(state.balanceCents, debitCents);
    if (!validCents(balanceCents)) return false;
    order.balanceCents = balanceCents;
    order.at = Date.now();
    order.id = 'ZKM-DEMO-' + (state.orders.length + 1).toString(36).toUpperCase().padStart(4, '0');
    state.balanceCents = balanceCents;
    if (listing) listing.sold = true;
    state.orders.unshift(order);
    save();
    filter = 'all';
    renderStats();
    if (listing) renderListings();
    if (order.mode === 'buy') {
      clearPromo();
      clearErrors($('checkout'));
    }
    renderTotal();
    renderHistory();
    receipt(order);
    return true;
  }
  function renderHistory() {
    all('[data-filter]').forEach(b => press(b, b.dataset.filter === filter));
    const list = $('orders');
    list.replaceChildren();
    const orders = state.orders.filter(o => filter === 'all' || o.mode === filter);
    if (!orders.length) {
      list.append(element('p', 'empty', t(state.orders.length ? 'noResults' : 'none')));
      return;
    }
    for (const o of orders) {
      const row = button('order', '', () => receipt(o));
      const ref = element('span', 'reference');
      ref.append(element('strong', '', o.id), element('span', 'muted', stamp(o.at)));
      const badges = element('span', 'order-labels');
      badges.append(element('span', 'badge', 'DEMO'), element('span', 'mode-badge', t(o.mode)));
      const item = element('span', 'order-item');
      item.append(gameArt(voucherById(o.game)), element('span', '', orderName(o)));
      const open = icon('receipt');
      open.setAttribute('aria-label', t('receipt'));
      row.append(ref, badges, item, element('strong', o.mode === 'sell' ? 'credit' : '', signed(o)), open);
      row.title = t('receipt');
      list.append(row);
    }
  }
  async function copyReceipt(text, control) {
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      const textarea = element('textarea', 'clipboard');
      textarea.readOnly = true;
      textarea.value = text;
      content.append(textarea);
      textarea.select();
      try { copied = document.execCommand('copy'); } catch { copied = false; }
      textarea.remove();
    }
    if (!control.isConnected) return;
    if (copied) {
      control.replaceChildren(icon('check'), element('span', '', t('copied')));
    } else {
      const message = element('p', 'muted', t('copyManually'));
      const manual = element('textarea');
      manual.readOnly = true;
      manual.value = text;
      manual.setAttribute('aria-label', t('receipt'));
      control.replaceWith(message, manual);
      manual.select();
    }
  }
  function receipt(o) {
    const sale = o.mode === 'sell';
    const status = element('div', 'status');
    status.append(element('span', 'badge', 'DEMO'), icon('check'), element('strong', '', t(sale ? 'approved' : 'success')));
    const details = [[t('orderId'), o.id], [t('date'), stamp(o.at)], [t(o.mode), orderName(o)]];
    if (o.mode === 'buy') {
      for (const key of gameById(o.game).fields) details.push([t(fields[key].label), o.player[key]]);
      details.push([t('subtotal'), money(o.priceCents)]);
      if (o.code) details.push([t('discount') + ' · ' + o.code, '-' + money(o.discountCents)]);
    }
    if (sale) details.push([t('value'), money(o.faceCents)], [t('fee'), '-' + money(o.feeCents)]);
    details.push([t('payment'), t(o.method)], [t('after'), money(o.balanceCents)],
      [t(sale ? 'net' : 'total'), signed(o)]);
    const rows = element('div', 'receipt-lines');
    details.forEach(([key, value], i) => rows.append(line(key, value,
      i === details.length - 1 ? (sale ? 'total credit' : 'total') : '')));
    const notice = t(o.method === 'qr' ? 'qrHelp' : 'fakeOnly');
    const text = ['The ZukaMa · DEMO', t(sale ? 'approved' : 'success'), ...details.map(pair => pair.join('  ')), notice].join('\n');
    const copy = button('primary full', t('copy'), () => copyReceipt(text, copy), 'copy');
    show(t('receipt'), status, rows, element('p', 'muted', notice), copy);
  }
  function render() {
    document.documentElement.lang = state.lang;
    all('[data-t]').forEach(n => { n.textContent = t(n.dataset.t); });
    all('[data-ph]').forEach(n => { n.placeholder = t(n.dataset.ph); });
    all('[data-label]').forEach(n => {
      n.setAttribute('aria-label', t(n.dataset.label));
      if (n.tagName === 'BUTTON') n.title = t(n.dataset.label);
    });
    all('[data-lang]').forEach(b => press(b, b.dataset.lang === state.lang));
    all('form').forEach(clearErrors);
    $('posted').textContent = '';
    renderMode();
    renderStats();
    renderGames();
    renderPackages();
    renderPlayers(true);
    promoMessage(code ? 'applied' : '');
    renderTotal();
    renderVouchers();
    renderQuote();
    renderListings();
    renderHistory();
  }
  function reset() {
    close();
    state = fresh(state.lang);
    save();
    mode = 'buy';
    sub = 'instant';
    filter = 'all';
    game = games[0];
    pack = game.packages.find(p => p.badge === 'popular') || game.packages[0];
    code = '';
    voucher = vouchers[0];
    preset = 1000;
    all('form').forEach(form => form.reset());
    render();
    window.scrollTo(0, 0);
  }

  all('[data-icon]').forEach(n => n.replaceWith(icon(n.dataset.icon)));
  $('brand-mark').append(art(assets.logo, 'ZKM', 'logo'));
  for (const g of games) {
    const option = element('option', '', g.name);
    option.value = g.id;
    $('category').append(option);
  }
  all('[data-lang]').forEach(b => b.addEventListener('click', () => {
    state.lang = b.dataset.lang;
    save();
    render();
  }));
  all('[data-mode]').forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.mode;
    renderMode();
    window.scrollTo(0, 0);
  }));
  all('[data-sub]').forEach(b => b.addEventListener('click', () => {
    sub = b.dataset.sub;
    renderMode();
  }));
  all('[data-filter]').forEach(b => b.addEventListener('click', () => {
    filter = b.dataset.filter;
    renderHistory();
  }));
  $('reset').addEventListener('click', () => confirmBox(t('resetTitle'), [element('p', '', t('resetText'))], t('reset'), reset));
  $('close').addEventListener('click', () => { cancelPending(); close(); });
  modal.addEventListener('cancel', cancelPending);
  modal.addEventListener('click', event => {
    if (event.target !== modal) return;
    const r = modal.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) {
      cancelPending();
      close();
    }
  });
  $('codes').addEventListener('click', chooseCode);
  $('apply').addEventListener('click', () => {
    if (code) { clearPromo(); renderTotal(); }
    else applyCode($('promo').value);
  });
  $('promo').addEventListener('input', () => promoMessage());
  $('promo').addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!code) applyCode($('promo').value);
    }
  });
  all('[name="method"]').forEach(radio => radio.addEventListener('change', renderTotal));
  for (const id of ['custom', 'serial', 'note', 'listing-title', 'asking', 'description']) {
    $(id).addEventListener('input', () => {
      error($(id));
      if (id === 'custom') renderQuote();
      $('posted').textContent = '';
    });
  }
  $('checkout').addEventListener('submit', checkout);
  $('instant').addEventListener('submit', instantSell);
  $('jump-post').addEventListener('click', () => {
    $('listing-title').focus({ preventScroll: true });
    $('post').scrollIntoView({ block: 'start' });
  });
  $('post').addEventListener('submit', postListing);
  render();
}
