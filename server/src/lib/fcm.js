import { admin } from '../middleware/auth.js';

export const sendFCMNotification = async (tokens, title, body, data = {}) => {
  const validTokens = tokens.filter(Boolean);
  if (!validTokens.length) return;

  try {
    const message = {
      notification: { title, body },
      data,
      tokens: validTokens,
    };
    const response = await admin.messaging().sendEachForMulticast(message);
    console.log(`📨 FCM sent: ${response.successCount} success, ${response.failureCount} failed`);
    return response;
  } catch (err) {
    console.error('FCM error:', err.message);
  }
};
