// Vercel picks as its entry the file that imports express, so this one does.
import "express";
import { app, ready } from "./createApp";
import { config } from "./config";

// Vercel calls this module's export once per request (VERCEL is set there), so
// the file exports the Express app itself. Everywhere else (laptop, Render) we
// connect to the database first and then listen on a port.
if (!process.env.VERCEL) {
  ready()
    .then(() => {
      app.listen(config.port, () => {
        console.log(`SkillSwap API on http://localhost:${config.port} (AI plans: ${config.groqApiKey ? "Groq" : "templates"})`);
      });
    })
    .catch((err: Error) => {
      console.error("Could not connect to the database:", err.message);
      process.exit(1);
    });
}

export = app;
