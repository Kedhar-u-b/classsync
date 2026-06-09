import admin from 'firebase-admin';
import dotenv from 'dotenv';
dotenv.config();

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

const email = 'gopicsedon6969kingdom@gmail.com';

async function generateLink() {
  try {
    const link = await admin.auth().generateEmailVerificationLink(email);
    console.log('\n========================================================');
    console.log('✅ VERIFICATION LINK GENERATED SUCCESSFULLY:');
    console.log(link);
    console.log('========================================================\n');
  } catch (error) {
    console.error('❌ Error generating link:', error.message);
  }
}

generateLink();
