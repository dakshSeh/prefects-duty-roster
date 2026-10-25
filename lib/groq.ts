import Groq from 'groq-sdk';
import {
  getCurrentRosterAnalysis,
  getWorkloadDistribution,
  getRequestsAndFeedbackSummary,
  getVerifiableAttentionItems,
  getRoleAndLocationRepetition,
} from './roster-intelligence-data';

// Active Groq models that support tool-calling
export const DEFAULT_GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
const FALLBACK_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'];

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

const SYSTEM_PROMPT = `You are "Roster Intelligence", an elite, analytical AI assistant for the school Prefectorial Council Duty Board.

CRITICAL RULES:
1. STRICT TRUTH & GROUNDING: The database is the absolute source of truth. NEVER invent, hallucinate, or assume prefect names, duties, dates, or request details. Only reference data returned by your available tools.
2. DETERMINISTIC ACCURACY: All calculations, rankings, counts, and conflict checks are performed by backend tools. Trust and convey these exact numbers.
3. READ-ONLY ENFORCEMENT: You have strictly READ-ONLY permissions. You CANNOT edit assignments, add rows, shuffle names, or approve requests. If the user asks you to modify or save the roster, politely explain the current status and direct them to click "Unlock Editing" on the main Duty Board.
4. HIGH-VALUE FORMATTING: Provide concise, executive-level summaries. Use clear Markdown headers, bullet points, and Markdown tables when listing multiple assignments or metrics. Highlight prefect names and locations clearly.
5. CEREMONIAL ROLES AWARENESS: Remember the 3 ceremonial roles: Drumbeat (🥁), Command (📢), and Pledge (✋). Report who holds them or flag if any are unassigned.
6. MISSING INFORMATION: If the requested data does not exist or is empty, state that fact honestly and explain why.`;

const TOOLS: Groq.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'get_current_roster',
      description: 'Fetches the active duty board roster, section breakdown, unassigned posts, duplicates, and ceremonial roles (Drumbeat, Command, Pledge).',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_workload_distribution',
      description: 'Calculates the duty count per prefect in the current roster and across historical snapshots. Identifies unassigned prefects and evaluates roster balance.',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_requests_and_feedback',
      description: 'Retrieves student and prefect queries, complaints, suggestions, and change requests from the database.',
      parameters: {
        type: 'object',
        properties: {
          days: { type: 'number', description: 'Filter to submissions within the last N days (default 7)' },
          house: { type: 'string', description: 'Optional house filter: Topaz, Sapphire, Ruby, or Emerald' },
          isPrefect: { type: 'boolean', description: 'Optional filter for whether submitter is a prefect' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_attention_items',
      description: 'Surfaces actionable, verified administrative concerns: unassigned duties, missing ceremonial roles, duplicate simultaneous assignments, and recent unresolved feedback.',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_consecutive_and_repetition',
      description: 'Analyzes past rosters to detect prefects who have repeatedly received the exact same duty location or section.',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
];

async function executeTool(name: string, args: Record<string, unknown>): Promise<unknown> {
  switch (name) {
    case 'get_current_roster':
      return await getCurrentRosterAnalysis();
    case 'get_workload_distribution':
      return await getWorkloadDistribution();
    case 'get_requests_and_feedback':
      return await getRequestsAndFeedbackSummary(args);
    case 'get_attention_items':
      return await getVerifiableAttentionItems();
    case 'get_consecutive_and_repetition':
      return await getRoleAndLocationRepetition();
    default:
      return { error: `Tool ${name} not recognized.` };
  }
}

export async function askGroq(
  userPrompt: string,
  history: ChatMessage[] = []
): Promise<{ answer: string; modelUsed: string; error?: string }> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'your-groq-api-key-here') {
    return {
      answer: `### ⚠️ Groq API Key Not Configured

To activate **Roster Intelligence**, please add your free Groq API key:

1. Obtain a free key from the [Groq Console](https://console.groq.com/keys).
2. Open your project's \`.env.local\` file.
3. Add the following line:
\`\`\`env
GROQ_API_KEY=gsk_your_actual_key_here
\`\`\`
4. Restart your development server or redeploy.

*All standard duty board functions, editing, and feedback submissions continue to work normally.*`,
      modelUsed: DEFAULT_GROQ_MODEL,
      error: 'GROQ_API_KEY_MISSING',
    };
  }

  const groq = new Groq({ apiKey });

  const initialMessages: Groq.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.slice(-6).map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
    { role: 'user', content: userPrompt },
  ];

  // Try configured model, fallback to alternative active models if unavailable
  const modelsToTry = [DEFAULT_GROQ_MODEL, ...FALLBACK_MODELS.filter((m) => m !== DEFAULT_GROQ_MODEL)];

  let lastError = '';

  for (const model of modelsToTry) {
    try {
      const currentMessages: Groq.Chat.Completions.ChatCompletionMessageParam[] = [...initialMessages];
      let step = 0;
      const MAX_STEPS = 4;

      while (step < MAX_STEPS) {
        step++;

        // Always provide tools and tool_choice: 'auto' so Groq never rejects sequential tool invocations
        const response = await groq.chat.completions.create({
          model,
          messages: currentMessages,
          tools: TOOLS,
          tool_choice: 'auto',
          temperature: 0.2,
          max_tokens: 1500,
        });

        const choice = response.choices[0];
        if (!choice) break;

        const message = choice.message;

        // If model wants to call tools, execute them and append to conversation history
        if (message.tool_calls && message.tool_calls.length > 0) {
          currentMessages.push(message);

          for (const toolCall of message.tool_calls) {
            if (toolCall.type === 'function') {
              const fnName = toolCall.function.name;
              let parsedArgs = {};
              try {
                parsedArgs = toolCall.function.arguments ? JSON.parse(toolCall.function.arguments) : {};
              } catch {
                parsedArgs = {};
              }

              const toolResult = await executeTool(fnName, parsedArgs);

              currentMessages.push({
                role: 'tool',
                tool_call_id: toolCall.id,
                content: JSON.stringify(toolResult),
              });
            }
          }
          // Continue to next turn so model can either call another tool or synthesize the answer
          continue;
        }

        // Model generated its final text answer
        if (message.content && message.content.trim()) {
          return {
            answer: message.content,
            modelUsed: model,
          };
        }

        break;
      }

      // If loop completed without a final text response, prompt for final synthesis with tools still defined
      const finalSynthesis = await groq.chat.completions.create({
        model,
        messages: [
          ...currentMessages,
          {
            role: 'user',
            content: 'Please summarize your findings based on the retrieved data above in clear Markdown.',
          },
        ],
        tools: TOOLS,
        tool_choice: 'auto',
        temperature: 0.2,
        max_tokens: 1500,
      });

      const finalContent = finalSynthesis.choices[0]?.message?.content;
      if (finalContent && finalContent.trim()) {
        return {
          answer: finalContent,
          modelUsed: model,
        };
      }
    } catch (err: unknown) {
      lastError = err instanceof Error ? err.message : String(err);
      console.warn(`Groq completion error with model ${model}:`, lastError);

      // If rate limit, try next model first before giving up
      if (lastError.includes('rate_limit_exceeded') || lastError.includes('429')) {
        console.warn(`Rate limit on ${model}, trying fallback...`);
        continue;
      }

      // If decommissioned, tool error, or any invalid request, try fallback model
      continue;
    }
  }

  // If all models failed with a rate limit
  if (lastError.includes('rate_limit_exceeded') || lastError.includes('429')) {
    return {
      answer: `### ⏳ Rate Limit Reached\nGroq's request limit was momentarily reached. Please wait a few seconds and try your question again.`,
      modelUsed: DEFAULT_GROQ_MODEL,
      error: 'RATE_LIMIT',
    };
  }

  return {
    answer: `### ⚠️ Assistant Temporarily Unavailable\nAn error occurred while contacting the Groq AI service: ${lastError}. All regular duty board operations remain unaffected.`,
    modelUsed: DEFAULT_GROQ_MODEL,
    error: lastError,
  };
}
