const baileys = require('@whiskeysockets/baileys');
console.log('Keys:', Object.keys(baileys));
console.log('default keys:', baileys.default ? Object.keys(baileys.default) : 'no default');
console.log('makeWASocket type:', typeof baileys.default);
console.log('makeInMemoryStore type:', typeof baileys.makeInMemoryStore);
