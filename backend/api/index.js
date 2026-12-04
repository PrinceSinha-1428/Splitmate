// Vercel serverless entry point. `npm run build` compiles src/ into dist/ first.
const { server } = require("../dist/app");

const app = server.build();

module.exports = async (req, res) => {
  try {
    await server.connectDatabase();
  } catch (error) {
    console.error("Database connection failed", error);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ message: "Database unavailable" }));
    return;
  }
  return app(req, res);
};
