import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import admin from 'firebase-admin';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error(
    'Please set FIREBASE_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS in backend/.env before seeding.'
  );
  process.exit(1);
}

admin.initializeApp({
  credential: process.env.FIREBASE_SERVICE_ACCOUNT_JSON
    ? admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON))
    : admin.credential.applicationDefault(),
});

const db = admin.firestore();

async function seed() {
  const productsPath = path.join(rootDir, 'data', 'products.json');
  const rawProducts = JSON.parse(fs.readFileSync(productsPath, 'utf8').replace(/^\uFEFF/, ''));

  console.log(`Seeding ${rawProducts.length} products into Firestore...`);
  const batchSize = 400;
  for (let i = 0; i < rawProducts.length; i += batchSize) {
    const batch = db.batch();
    const chunk = rawProducts.slice(i, i + batchSize);
    for (const p of chunk) {
      const ref = db.collection('products').doc(p.id);
      batch.set(ref, {
        ...p,
        stock: 15,
        featured: i < 12,
        isNew: true,
        local_image: p.local_image.startsWith('/') ? p.local_image : `/${p.local_image}`,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
    }
    await batch.commit();
  }

  // Seed default storefront settings
  await db.collection('settings').doc('storefront').set(
    {
      brandName: 'Blackman Kids Collection',
      phone: '0789111565',
      whatsapp: '256789111565',
      email: 'info@blackmankidscollection.com',
      address: 'KingsGate Mall, Kabalagala, Level 1, Kampala, Uganda',
      mtnMerchantCode: '123456',
      mtnMerchantName: 'Blackman Kids Collection',
      airtelMerchantCode: '654321',
      airtelMerchantName: 'Blackman Kids Collection',
      announcementText: 'Free Kampala delivery on orders over UGX 150,000 · Easy 7-day exchanges at KingsGate Mall',
      freeDeliveryThreshold: 150000,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  console.log('Seed complete!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
