const MAX_API_USAGE = 15;
const RECIPE_CACHE_KEY = 'recipeCache';
const API_USAGE_COUNT_KEY = 'apiUsageCount';

const MAX_USAGE_MESSAGE =
  'Maximum usage reached (15 extractions). Cached recipes still work.';

function storageGet(keys) {
  return new Promise((resolve) => chrome.storage.local.get(keys, resolve));
}

function storageSet(items) {
  return new Promise((resolve) => chrome.storage.local.set(items, resolve));
}

function normalizeUrl(url) {
  try {
    const parsed = new URL(url);
    if (!parsed.protocol.startsWith('http')) {
      return {
        ok: false,
        reason: 'This page cannot be cached. Open a regular recipe website.',
      };
    }
    return { ok: true, key: parsed.origin + parsed.pathname + parsed.search };
  } catch {
    return { ok: false, reason: 'Invalid page URL.' };
  }
}

function isValidRecipe(recipe) {
  return (
    recipe &&
    typeof recipe.title === 'string' &&
    Array.isArray(recipe.ingredients) &&
    Array.isArray(recipe.instructions)
  );
}

async function getRecipeFromCache(cacheKey) {
  const data = await storageGet([RECIPE_CACHE_KEY]);
  const cache = data[RECIPE_CACHE_KEY] || {};
  const entry = cache[cacheKey];
  if (!isValidRecipe(entry)) return null;
  return entry;
}

// Stale entries remain until storage is cleared or TTL is added later.
async function setRecipeCache(cacheKey, recipe) {
  const data = await storageGet([RECIPE_CACHE_KEY]);
  const cache = data[RECIPE_CACHE_KEY] || {};
  cache[cacheKey] = {
    title: recipe.title,
    ingredients: recipe.ingredients,
    instructions: recipe.instructions,
    cachedAt: Date.now(),
  };
  await storageSet({ [RECIPE_CACHE_KEY]: cache });
}

async function getApiUsageCount() {
  const data = await storageGet([API_USAGE_COUNT_KEY]);
  return data[API_USAGE_COUNT_KEY] || 0;
}

async function incrementApiUsageCount() {
  const count = await getApiUsageCount();
  await storageSet({ [API_USAGE_COUNT_KEY]: count + 1 });
  return count + 1;
}

async function hasReachedUsageLimit() {
  const count = await getApiUsageCount();
  return count >= MAX_API_USAGE;
}

async function updateUsageDisplay() {
  const usageEl = document.getElementById('usage');
  if (!usageEl) return;
  const count = await getApiUsageCount();
  usageEl.textContent = `Extractions used: ${count} / ${MAX_API_USAGE}`;
}
