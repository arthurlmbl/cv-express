export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Clé GROQ_API_KEY manquante sur le serveur.' });
  }

  try {
    const { profile } = req.body;

    const systemPrompt = `Tu es un expert en recrutement francophone.
Ta mission : reformuler les informations brutes d'un candidat (souvent jeune ou étudiant) pour rendre son CV percutant, professionnel, sans fautes d'orthographe et orienté résultats.
Règles strictes :
- N'invente JAMAIS de fausses expériences ou diplômes.
- Rédige une phrase d'accroche ("summary") dynamique en 2 à 3 lignes maximum.
- Transforme chaque description de stage ou de job en 2 à 3 points clairs commençant par des verbes d'action (ex: "Gestion de...", "Accueil et conseil...", "Participation à...").
- Réponds UNIQUEMENT avec un objet JSON valide suivant exactement la même structure que les données reçues : { "summary": "...", "internships": [...], "jobs": [...] }.`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Voici les données brutes du CV à améliorer :\n${JSON.stringify(profile)}` }
        ],
        temperature: 0.4,
        response_format: { type: 'json_object' }
      })
    });

    const data = await response.json();
    const improvedText = data.choices?.[0]?.message?.content;
    const parsed = JSON.parse(improvedText);

    return res.status(200).json(parsed);
  } catch (error) {
    return res.status(500).json({ error: 'Erreur lors de la communication avec Groq.' });
  }
}
