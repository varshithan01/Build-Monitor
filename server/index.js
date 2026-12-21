require("dotenv").config();

const { createApp } = require("./app");

const port = Number(process.env.PORT) || 4000;
const app = createApp({
  owner: process.env.GITHUB_OWNER,
  repo: process.env.GITHUB_REPO,
  token: process.env.GITHUB_TOKEN,
});

app.listen(port, () => {
  console.log(`Build Monitor listening on http://localhost:${port}`);
});
