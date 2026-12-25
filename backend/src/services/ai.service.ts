import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';

interface RecommendationInput {
  query?: string;
  occasion?: string;
  eggless?: boolean;
  budgetMax?: number;
  userId?: string;
}

export async function getAICakeRecommendations(input: RecommendationInput) {
  const where: Record<string, unknown> = { isAvailable: true };
  if (input.eggless !== undefined) {
    where.isEggless = input.eggless;
  }
  if (input.budgetMax) {
    where.basePrice = { lte: input.budgetMax };
  }

  const products = await prisma.product.findMany({
    where,
    include: {
      category: true,
      images: { orderBy: { sortOrder: 'asc' }, take: 1 },
      variants: { orderBy: { price: 'asc' }, take: 1 },
    },
    orderBy: [{ isBestSeller: 'desc' }, { averageRating: 'desc' }],
    take: 30,
  });

  const keywords = [input.query, input.occasion]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const scored = products
    .map((p) => {
      let score = Number(p.averageRating) * 2 + (p.isBestSeller ? 3 : 0);
      const haystack = `${p.name} ${p.shortDescription} ${p.flavour} ${p.category.name}`.toLowerCase();
      for (const kw of keywords) {
        if (haystack.includes(kw)) score += 5;
      }
      return { product: p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((s) => s.product);

  let assistantSummary = '';

  if (env.geminiApiKey) {
    try {
      const names = scored.map((p) => `${p.name} (₹${p.discountPrice ?? p.basePrice}, ${p.flavour})`).join('; ');
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are the luxury concierge at Maison Crème Patisserie. Recommend from these cakes in 2 warm, concise sentences for query "${input.query || input.occasion || 'celebration'}": ${names}`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (resp.ok) {
        const data = (await resp.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        assistantSummary = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      }
    } catch {
      // Fallback to deterministic summary below
    }
  }

  if (!assistantSummary) {
    const occasionText = input.occasion ? ` for your ${input.occasion}` : '';
    const egglessText = input.eggless ? ' (100% eggless options)' : '';
    assistantSummary =
      scored.length > 0
        ? `Here are our top artisanal selections${occasionText}${egglessText}, curated from our freshest patisserie creations like ${scored[0].name}.`
        : 'Tell us your preferred flavour, occasion, or budget and our patisserie concierge will match the perfect cake.';
  }

  return { summary: assistantSummary, recommendations: scored };
}

export async function handleAIChat(message: string, userId?: string) {
  const lower = message.toLowerCase();
  const isEggless = lower.includes('eggless') || lower.includes('veg');
  let occasion: string | undefined;
  if (lower.includes('birthday')) occasion = 'Birthday';
  else if (lower.includes('wedding')) occasion = 'Wedding';
  else if (lower.includes('anniversary')) occasion = 'Anniversary';
  else if (lower.includes('kids')) occasion = 'Kids';

  const result = await getAICakeRecommendations({
    query: message,
    occasion,
    eggless: isEggless ? true : undefined,
    userId,
  });

  if (lower.includes('delivery') || lower.includes('time') || lower.includes('same day')) {
    return {
      reply:
        'We offer same-day delivery across our serviceable pincodes when ordered at least 3 hours before your chosen slot, plus scheduled deliveries for custom & wedding cakes. Free delivery applies on orders above ₹1,499!',
      suggestions: result.recommendations.slice(0, 3),
    };
  }

  if (lower.includes('custom') || lower.includes('design') || lower.includes('photo')) {
    return {
      reply:
        'You can design your dream cake in our Cake Customizer (/customize)—choose flavour, weight, shape, cream type, filling, custom message, and even upload a reference photo with instant live pricing!',
      suggestions: result.recommendations.slice(0, 3),
    };
  }

  return {
    reply: result.summary,
    suggestions: result.recommendations.slice(0, 4),
  };
}
