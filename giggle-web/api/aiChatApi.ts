import axios from 'axios';

const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY || "";

export async function sendMessageToAI(message: string, history?: { role: string; content: string }[]) {
  try {
    const response = await fetch('/api/perplexity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history }),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to contact AI');
    }
    return await response.json();
  } catch (error: any) {
    return {
      reply: error.message || 'Sorry, there was an error contacting the AI.',
      messageSent: message,
      error: error.message,
    };
  }
}
