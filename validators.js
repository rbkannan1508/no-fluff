const RECIPE_KEYWORDS = [
  'ingredients',
  'recipe',
  'instructions',
  'prep time',
  'cook time',
  'servings',
  'tablespoon',
  'teaspoon',
  'chicken',
  'mutton',
  'beef',
  'pork',
  'fish',
  'vegetables',
  'onion',
  'garlic',
  'oven',
  'bake',
  'simmer',
  'marinate',
];

const ENGLISH_TOKENS = [
  'the', 'and', 'with', 'for', 'from', 'this', 'that', 'your', 'you',
  'cup', 'cups', 'tablespoon', 'teaspoon', 'minutes', 'hour', 'until',
  'heat', 'add', 'mix', 'stir', 'bake', 'cook', 'serve', 'recipe',
  'ingredients', 'instructions', 'salt', 'pepper', 'oil', 'water',
];

const MESSAGES = {
  keywords: "This page doesn't look like a recipe. Open a cooking/recipe page and try again.",
  english: 'Only English recipe pages are supported right now.',
};

const MIN_KEYWORD_HITS = 2;
const ENGLISH_SAMPLE_LENGTH = 8000;
const MIN_ENGLISH_TOKEN_HITS = 8;
const MAX_NON_LATIN_RATIO = 0.15;

function countKeywordHits(text) {
  const lower = text.toLowerCase();
  let hits = 0;
  for (const keyword of RECIPE_KEYWORDS) {
    if (lower.includes(keyword)) hits += 1;
  }
  return hits;
}

function validateKeywords(text) {
  if (!text || !text.trim()) {
    return { ok: false, reason: MESSAGES.keywords };
  }
  if (countKeywordHits(text) < MIN_KEYWORD_HITS) {
    return { ok: false, reason: MESSAGES.keywords };
  }
  return { ok: true };
}

function validateEnglish(text) {
  const sample = text.slice(0, ENGLISH_SAMPLE_LENGTH);
  const letters = sample.match(/\p{L}/gu) || [];
  if (letters.length === 0) {
    return { ok: false, reason: MESSAGES.english };
  }

  const nonLatin = letters.filter((ch) => !/^[A-Za-z]$/.test(ch)).length;
  if (nonLatin / letters.length > MAX_NON_LATIN_RATIO) {
    return { ok: false, reason: MESSAGES.english };
  }

  const words = sample.toLowerCase().match(/[a-z']+/g) || [];
  if (words.length === 0) {
    return { ok: false, reason: MESSAGES.english };
  }

  const wordSet = new Set(words);
  let tokenHits = 0;
  for (const token of ENGLISH_TOKENS) {
    if (wordSet.has(token)) tokenHits += 1;
  }

  if (tokenHits < MIN_ENGLISH_TOKEN_HITS) {
    return { ok: false, reason: MESSAGES.english };
  }

  return { ok: true };
}

function validateRecipePage(text) {
  const keywordResult = validateKeywords(text);
  if (!keywordResult.ok) return keywordResult;

  const englishResult = validateEnglish(text);
  if (!englishResult.ok) return englishResult;

  return { ok: true };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { validateRecipePage, MESSAGES };
}
