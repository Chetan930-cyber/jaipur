// Next.js API route to proxy HuggingFace requests and avoid CORS issues
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const { model, inputs } = req.body;
    if (!model || !inputs) {
      return res.status(400).json({ error: 'model and inputs are required' });
    }
    const response = await fetch(`https://api-inference.huggingface.co/models/${model}`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.HUGGINGFACE_API_KEY || process.env.NEXT_PUBLIC_HUGGINGFACE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inputs }),
      }
    );
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({ error: 'HuggingFace proxy error', details: err.message });
  }
}
