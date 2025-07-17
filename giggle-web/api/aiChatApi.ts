import axios from 'axios';

const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY || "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";

export async function sendMessageToAI(message: string) {
  try {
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
        messages: [
          {
            role: 'system',
            content:
              'You are a helpful, friendly, and conversational AI assistant. Answer user questions in a natural, concise, and conversational way. Only cite sources or provide references if the user specifically asks for them. Do not just list search results. If the user asks for weather, news, or facts, summarize clearly and conversationally.'
          },
          { role: 'user', content: message },
        ],
      },
      {
        headers: {
          'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );
    const aiMessage = response.data.choices?.[0]?.message?.content || 'No response from AI.';
    return {
      reply: aiMessage,
      messageSent: message,
    };
  } catch (error: any) {
    let errorMsg = 'Sorry, there was an error contacting the AI.';
    if (error.response) {
      errorMsg = `Error ${error.response.status}: ${error.response.data?.error || JSON.stringify(error.response.data)}`;
    } else if (error.request) {
      errorMsg = 'No response received from the AI service.';
    } else if (error.message) {
      errorMsg = error.message;
    }
    return {
      reply: errorMsg,
      messageSent: message,
      error: errorMsg,
    };
  }
}
