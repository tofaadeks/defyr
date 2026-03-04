exports.handler = async function(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }
  try {
    const body = JSON.parse(event.body);
    const term = body.term;
    const mode = body.mode || 'define';
    const isWotd = mode === 'wotd';

    const system = isWotd
      ? `Pick an interesting rare English word. Respond ONLY in this JSON, no other text: {"term":"word","pos":"part of speech","definition":"clear definition","example":"example sentence","related":["w1","w2","w3"],"sources":[{"name":"Merriam-Webster","url":"https://www.merriam-webster.com/dictionary/word"}]}`
      : `You are a definition engine. Give a clear accurate definition from real sources. Respond ONLY in this JSON, no other text: {"term":"searched term","pos":"part of speech or domain","definition":"full definition","example":"example sentence","related":["w1","w2","w3"],"sources":[{"name":"Source","url":"https://url.com"}]}`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: system,
        messages: [{ role: 'user', content: isWotd ? 'Give me a word of the day.' : `Define: ${term}` }]
      })
    });

    const data = await response.json();
    const raw = data.content?.[0]?.text || '';
    const clean = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, result: parsed })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: false, error: err.message })
    };
  }
};
