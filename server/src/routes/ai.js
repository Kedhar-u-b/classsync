import express from 'express';
import { verifyFirebaseToken } from '../middleware/auth.js';
import Group from '../models/Group.js';
import Assignment from '../models/Assignment.js';
import Exam from '../models/Exam.js';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const router = express.Router();

// RAG query — streams response via SSE
router.post('/query', verifyFirebaseToken, async (req, res) => {
  const { question, groupId } = req.body;

  if (!question || !groupId) {
    return res.status(400).json({ error: 'question and groupId are required' });
  }

  // Check API key before doing anything
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.startsWith('REPLACE_WITH')) {
    return res.status(503).json({
      error: 'Gemini API key is not configured. Add it to server/.env as GEMINI_API_KEY=your_key',
    });
  }

  try {
    const group = await Group.findById(groupId);
    if (!group || !group.members.find(m => m.uid === req.user.uid)) {
      return res.status(403).json({ error: 'You are not a member of this group' });
    }

    // Build rich context from live DB data (no embeddings needed)
    const [assignments, exams] = await Promise.all([
      Assignment.find({ groupId }).sort({ dueDate: 1 }).limit(20),
      Exam.find({ groupId }).sort({ date: 1 }).limit(10),
    ]);

    const now = new Date();

    const assignmentContext = assignments.length > 0
      ? assignments.map(a => {
          const due = new Date(a.dueDate);
          const daysLeft = Math.ceil((due - now) / 86400000);
          const status = daysLeft < 0 ? 'OVERDUE' : daysLeft === 0 ? 'DUE TODAY' : `due in ${daysLeft} days`;
          return `- "${a.title}" (${a.priority} priority) — ${status} [${due.toLocaleDateString('en-IN')}]${a.description ? ` — ${a.description}` : ''}`;
        }).join('\n')
      : 'No assignments yet.';

    const examContext = exams.length > 0
      ? exams.map(e => {
          const date = new Date(e.date);
          const daysLeft = Math.ceil((date - now) / 86400000);
          const status = daysLeft < 0 ? 'PAST' : daysLeft === 0 ? 'TODAY' : `in ${daysLeft} days`;
          return `- "${e.subject}" exam — ${status} [${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}]${e.venue ? ` at ${e.venue}` : ''}`;
        }).join('\n')
      : 'No exams scheduled.';

    const systemPrompt = `You are ClassSync AI, a helpful academic assistant for the classroom group "${group.name}" (${group.subject}).
Today's date is ${now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.

ASSIGNMENTS:
${assignmentContext}

UPCOMING EXAMS:
${examContext}

Instructions:
- Answer concisely and helpfully based on the above context
- If asking about deadlines or priorities, reference the real data above
- If the question is unrelated to the group, still help as a general academic assistant
- Format your response clearly with bullet points where appropriate`;

    // Set SSE headers for streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const result = await model.generateContentStream([
      { text: systemPrompt },
      { text: `Student question: ${question}` },
    ]);

    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) {
        res.write(`data: ${JSON.stringify({ chunk: text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();

  } catch (err) {
    console.error('AI route error:', err.message);
    const userMessage = err.message.includes('API_KEY_INVALID')
      ? 'Invalid Gemini API key. Get a valid key from aistudio.google.com/app/apikey and set it in server/.env'
      : err.message.includes('PERMISSION_DENIED')
      ? 'Gemini API key does not have permission. Make sure it is enabled in Google AI Studio.'
      : `AI error: ${err.message}`;

    if (!res.headersSent) {
      res.status(500).json({ error: userMessage });
    } else {
      res.write(`data: ${JSON.stringify({ error: userMessage })}\n\n`);
      res.end();
    }
  }
});

export default router;
