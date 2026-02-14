try {
    const storeModule = require('@whiskeysockets/baileys/lib/Store');
    console.log('Store Module keys:', Object.keys(storeModule));
    console.log('Store Module makeInMemoryStore:', typeof storeModule.makeInMemoryStore);
} catch (e) {
    console.log('Error importing lib/Store:', e.message);
}

try {
    const main = require('@whiskeysockets/baileys');
    console.log('Main makeInMemoryStore (2nd check):', typeof main.makeInMemoryStore);
    if (!main.makeInMemoryStore) {
        // Checking if it's nested
        const keys = Object.keys(main);
        const storeKey = keys.find(k => k.toLowerCase().includes('store'));
        console.log('Keys containing "store":', storeKey);
    }
} catch (e) { }
