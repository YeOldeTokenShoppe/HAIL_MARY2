// Checks a visitor's message before it is shown in public on /illumin80.
// Uses OpenAI's moderation endpoint. Returns:
//   'ok'      fine to post
//   'care'    the writer may be in danger: don't post, point them to help
//   'blocked' abusive, sexual, threatening and so on: don't post
// Throws when the check can't be made, so nothing goes up unscreened.

export async function screenMessage(message) {
  const key = process.env.OPENAI_API_KEY || process.env.OPENAI_SECRET_KEY;
  if (!key) throw new Error('OPENAI_API_KEY is not set');
  const response = await fetch('https://api.openai.com/v1/moderations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: 'omni-moderation-latest', input: message }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`moderation failed: ${response.status}`);
  const result = (await response.json()).results?.[0];
  if (!result) throw new Error('moderation returned nothing');
  const hit = (name) => result.categories?.[name] || (result.category_scores?.[name] ?? 0) > 0.35;
  if (hit('self-harm') || hit('self-harm/intent') || hit('self-harm/instructions')) return 'care';
  return result.flagged ? 'blocked' : 'ok';
}
