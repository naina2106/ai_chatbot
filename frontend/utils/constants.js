export const CATEGORIES = [
  {
    id: 'casual',
    label: 'Casual',
    description: 'Warm, everyday chat',
    badge: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  },
  {
    id: 'professional',
    label: 'Professional',
    description: 'Structured & executive',
    badge: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  },
  {
    id: 'creative',
    label: 'Creative',
    description: 'Brainstorming & writing',
    badge: 'bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/20',
  },
  {
    id: 'coding',
    label: 'Coding',
    description: 'Engineering & debugging',
    badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
  {
    id: 'tutor',
    label: 'Tutor',
    description: 'Step-by-step learning',
    badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export const STARTER_PROMPTS = [
  {
    category: 'coding',
    title: 'Design a REST + WebSocket chat',
    prompt: 'How should I architect a real-time chat app using Next.js, Express.js, Socket.io, and MongoDB?',
  },
  {
    category: 'creative',
    title: 'Brainstorm launch taglines',
    prompt: 'Give me 5 punchy taglines for launching a smart AI assistant web app.',
  },
  {
    category: 'tutor',
    title: 'Explain JWT authentication',
    prompt: 'Explain how JWT authentication works step by step with a simple analogy.',
  },
  {
    category: 'professional',
    title: 'Draft a sprint summary',
    prompt: 'Draft a concise executive summary for completing Week 1 and Week 2 of our chatbot roadmap.',
  },
];
