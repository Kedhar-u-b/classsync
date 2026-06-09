import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Cosine similarity between two vectors
const cosineSimilarity = (a, b) => {
  const dot = a.reduce((sum, val, i) => sum + val * b[i], 0);
  const magA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const magB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  return dot / (magA * magB);
};

// Embed a text string using text-embedding-004
export const embedText = async (text) => {
  try {
    const model = genAI.getGenerativeModel({ model: 'text-embedding-004' });
    const result = await model.embedContent(text);
    return result.embedding.values;
  } catch (err) {
    console.error('Embedding error:', err.message);
    return null;
  }
};

// RAG query: embed question, find top-k similar chunks, then generate
export const queryRAG = async (question, embeddings, onChunk) => {
  try {
    // Embed the question
    const questionVector = await embedText(question);

    let context = '';
    if (questionVector && embeddings.length > 0) {
      // Compute similarities
      const scored = embeddings
        .filter(e => e.vector && e.vector.length > 0)
        .map(e => ({
          text: e.text,
          score: cosineSimilarity(questionVector, e.vector),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 4);

      context = scored.map(s => s.text).join('\n\n');
    }

    const systemPrompt = `You are ClassSync AI, a helpful assistant for a student classroom group.
You have access to the following context about this group's assignments, exams, and schedules:

${context || 'No specific documents available yet. Answer based on general knowledge.'}

Answer the student's question helpfully and concisely. If the question is about assignments or deadlines, reference the context above.`;

    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
    const result = await model.generateContentStream([
      { text: systemPrompt },
      { text: `Student question: ${question}` },
    ]);

    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) onChunk(text);
    }
  } catch (err) {
    console.error('RAG error:', err.message);
    onChunk('Sorry, I encountered an error. Please try again.');
  }
};
