import dotenv from 'dotenv';
dotenv.config();
import admin from 'firebase-admin';

try {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
  console.log('✅ Firebase Admin init SUCCESS');
  console.log('Project:', process.env.FIREBASE_PROJECT_ID);
  console.log('Email:', process.env.FIREBASE_CLIENT_EMAIL);
} catch(e) {
  console.error('❌ Firebase Admin FAILED:', e.message);
}
