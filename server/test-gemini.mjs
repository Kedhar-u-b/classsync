import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;

// Try listing available models to see what this key can access
try {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
  const data = await res.json();
  if (data.models) {
    console.log('✅ Available models:');
    data.models.filter(m => m.supportedGenerationMethods?.includes('generateContent')).forEach(m => {
      console.log(' -', m.name, '|', m.displayName);
    });
  } else {
    console.log('Response:', JSON.stringify(data, null, 2));
  }
} catch(e) {
  console.error('Error:', e.message);
}
