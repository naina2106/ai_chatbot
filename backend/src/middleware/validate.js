const { z } = require('zod');

const categories = ['casual', 'professional', 'creative', 'coding', 'tutor'];

const schemas = {
  register: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
    email: z.string().trim().email('Please enter a valid email address'),
    password: z
      .string()
      .min(6, 'Password must be at least 6 characters')
      .max(100),
  }),
  login: z.object({
    email: z.string().trim().email('Please enter a valid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
  createConversation: z.object({
    title: z.string().trim().min(1).max(120).optional(),
    category: z.enum(categories).optional(),
  }),
  updateConversation: z.object({
    title: z.string().trim().min(1).max(120).optional(),
    category: z.enum(categories).optional(),
    isArchived: z.boolean().optional(),
  }),
  sendMessage: z.object({
    content: z
      .string()
      .trim()
      .min(1, 'Message cannot be empty')
      .max(8000, 'Message is too long (max 8000 characters)'),
    category: z.enum(categories).optional(),
  }),
  feedback: z.object({
    rating: z.enum(['up', 'down']).nullable(),
    feedback: z.string().trim().max(500).optional(),
  }),
  updatePreferences: z.object({
    chatbotName: z.string().trim().min(1).max(40).optional(),
    systemPersona: z.string().trim().max(500).optional(),
    themeMode: z.enum(['light', 'dark', 'system']).optional(),
    defaultCategory: z.enum(categories).optional(),
    enterToSend: z.boolean().optional(),
    enableCache: z.boolean().optional(),
  }),
};

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body || {});
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      return res.status(400).json({
        error: firstIssue ? firstIssue.message : 'Invalid request payload',
        details: result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }
    req.validatedBody = result.data;
    return next();
  };
}

module.exports = {
  categories,
  schemas,
  validateBody,
};
