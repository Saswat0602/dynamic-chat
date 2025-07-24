import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY || '';

export async function POST(req: NextRequest) {
  const { message, history } = await req.json();
  if (!message) {
    return NextResponse.json({ error: 'Message is required' }, { status: 400 });
  }
  try {
    // Build the messages array: system + history (if any) + current user message
    const messagesArr = [
      {
        role: 'system',
        content:
          'You are a helpful, friendly, and conversational AI assistant. Answer user questions in a natural, concise, and conversational way. Only cite sources or provide references if the user specifically asks for them. Do not just list search results. If the user asks for weather, news, or facts, summarize clearly and conversationally.'
      },
      ...(Array.isArray(history) ? history : []),
      { role: 'user', content: message },
    ];
    const response = await axios.post(
      'https://api.perplexity.ai/chat/completions',
      {
        search_mode: 'web',
        reasoning_effort: 'medium',
        temperature: 0.2,
        top_p: 0.9,
        return_images: false,
        return_related_questions: false,
        top_k: 0,
        stream: false,
        presence_penalty: 0,
        frequency_penalty: 0,
        web_search_options: {
          search_context_size: 'low',
        },
        model: 'sonar-pro',
        messages: messagesArr,
      },
      {
        headers: {
          'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );
    const aiMessage = response.data.choices?.[0]?.message?.content || 'No response from AI.';
    return NextResponse.json({ reply: aiMessage, messageSent: message });
  } catch (error) {
    // error is unknown, but axios errors are objects
    let errorMsg = 'Sorry, there was an error contacting the AI.';
    if (axios.isAxiosError(error)) {
      if (error.response) {
        errorMsg = `Error ${error.response.status}: ${error.response.data?.error || JSON.stringify(error.response.data)}`;
      } else if (error.request) {
        errorMsg = 'No response received from the AI service.';
      } else if (error.message) {
        errorMsg = error.message;
      }
    } else if (error instanceof Error) {
      errorMsg = error.message;
    }
    return NextResponse.json({ reply: errorMsg, messageSent: message, error: errorMsg }, { status: 500 });
  }
} 