/* global process */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { prompt } = req.body;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are a compassionate Islamic productivity coach helping improve salah consistency with gentle, motivating and practical advice. No guilt tone. Spiritual + practical guidance.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.7,
      }),
    });

    const data = await response.json();

    const report =
      data?.choices?.[0]?.message?.content ||
      "Unable to generate report.";

    res.status(200).json({ report });
  } catch (error) {
    console.error("AI Error:", error);
    res.status(500).json({ error: "AI report generation failed" });
  }
}
