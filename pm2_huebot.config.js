/* eslint-disable */

// Example pm2 config to run several bots at once
// Each bot uses configs/<name>.json and files/<name>/
// Usage: pm2 start pm2_huebot.config.js

const OPENAI_KEY = ``
const GOOGLE_KEY = ``
const OPENROUTER_KEY = ``

const BOTS = [
  `john`,
  `paul`,
  `george`,
  `ringo`,
]

const COMMON = {
  script: `src/huebot.js`,
  cwd: __dirname,
  instances: 1,
  autorestart: true,
  watch: false,
  max_memory_restart: `1G`,
  env: {
    NODE_ENV: `production`,
    OPENAI_API_KEY: OPENAI_KEY,
    GOOGLE_API_KEY: GOOGLE_KEY,
    OPENROUTER_API_KEY: OPENROUTER_KEY,
  },
}

function bot(name) {
  return Object.assign({}, COMMON, {
    name: `huebot_${name}`,
    args: `${name} ${name}`,
  })
}

module.exports = {
  apps: BOTS.map(bot),
}
