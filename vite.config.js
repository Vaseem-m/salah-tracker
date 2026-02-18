import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

function aiReportPlugin(openAiApiKey) {
  return {
    name: "ai-report-plugin",
    configureServer(server) {
      server.middlewares.use("/api/ai-report", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "Method not allowed" }));
          return;
        }

        if (!openAiApiKey) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "OPENAI_API_KEY is missing" }));
          return;
        }

        try {
          let bodyString = "";
          for await (const chunk of req) {
            bodyString += chunk;
          }
          const body = bodyString ? JSON.parse(bodyString) : {};
          const prompt = body.prompt;

          const openAiResponse = await fetch(
            "https://api.openai.com/v1/chat/completions",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${openAiApiKey}`,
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
            }
          );

          const data = await openAiResponse.json();
          const report =
            data?.choices?.[0]?.message?.content ||
            "Unable to generate report.";

          if (!openAiResponse.ok) {
            res.statusCode = openAiResponse.status || 500;
            res.setHeader("Content-Type", "application/json");
            res.end(
              JSON.stringify({
                error: data?.error?.message || "AI report generation failed",
              })
            );
            return;
          }

          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ report }));
        } catch {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "AI report generation failed" }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  return {
    plugins: [react(), aiReportPlugin(env.OPENAI_API_KEY)],
  };
});
