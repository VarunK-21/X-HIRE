// OpenAI API Client Wrapper

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');

if (!OPENAI_API_KEY) {
  console.error('OPENAI_API_KEY environment variable is not set');
}

// Model constants for different phases
const MODEL_EXTRACTION = 'gpt-5.2';  // Phase 1: Semantic extraction
const MODEL_AUDIT = 'gpt-5.2';       // Phase 5: AI audit/verification
const MODEL_SUMMARY = 'gpt-5.2';     // Phase 6: Human summary generation
const MODEL_DEFAULT = 'gpt-5.2';     // Default for other operations

export interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OpenAIResponse {
  choices: {
    message: {
      content: string;
    };
  }[];
}

export async function callOpenAI(
  messages: OpenAIMessage[],
  temperature: number = 0.1,
  response_format?: { type: 'json_object' },
  modelOverride?: string  // Allow explicit model override
): Promise<string> {
  const model = modelOverride || MODEL_DEFAULT;
  
  // o1-preview has special requirements: no temperature, no system messages
  const isO1Model = model === 'o1-preview' || model === 'o1-mini';
  
  // For o1 models, convert system messages to user messages
  let processedMessages = messages;
  if (isO1Model) {
    processedMessages = messages.map(msg => {
      if (msg.role === 'system') {
        return { role: 'user' as const, content: msg.content };
      }
      return msg;
    });
  }
  
  try {
    const requestBody: any = {
      model,
      messages: processedMessages,
    };

    // Only add temperature for non-o1 models
    if (!isO1Model) {
      requestBody.temperature = temperature;
    }

    // Only add response_format for non-o1 models
    if (response_format && !isO1Model) {
      requestBody.response_format = response_format;
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API error (${response.status}): ${errorText}`);
    }

    const data: OpenAIResponse = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('Error calling OpenAI API during resume evaluation:', error);
    throw new Error(`Failed to call OpenAI: ${error.message}`);
  }
}

export async function extractStructuredData<T>(
  systemPrompt: string,
  userPrompt: string
): Promise<T> {
  const response = await callOpenAI(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    0.1,
    { type: 'json_object' },
    MODEL_EXTRACTION  // Use extraction model
  );

  try {
    return JSON.parse(response) as T;
  } catch (error) {
    console.error('Failed to parse OpenAI JSON response during semantic extraction:', error);
    throw new Error('OpenAI returned invalid JSON format');
  }
}

export async function generateExplanation(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  return await callOpenAI(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    0.3,
    undefined,
    MODEL_DEFAULT
  );
}

// Export model constants for use in other modules
export { MODEL_EXTRACTION, MODEL_AUDIT, MODEL_SUMMARY, MODEL_DEFAULT };