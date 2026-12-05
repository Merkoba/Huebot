# Huebot

A companion bot for [Hue](https://github.com/Merkoba/Hue), the chat server with a synced image and TV.

Huebot joins one or more Hue rooms as a regular user and adds:

- Custom commands that change the image or TV (`.cats` → a saved video)
- Media queues for the image and TV
- Saved room themes (colors and background), optionally rotated on a timer
- An AI chat command (OpenAI, Google Gemini or OpenRouter) and image generation
- RSS feeds posted into the chat
- Reminders, dice, math, Wikipedia lookups and a few toys
- A small HTTP endpoint to make the bot say things from scripts

## Requirements

- Node.js 18 or newer
- A Hue server and a user account for the bot

## Installation

```sh
git clone <this repo> huebot
cd huebot
npm install
```

## Running

Configs live in `configs/`. `configs/default.json` holds the defaults and is
tracked by git, so for a real bot copy it and edit the copy:

```sh
cp configs/default.json configs/mybot.json
# edit configs/mybot.json
node src/huebot.js mybot
```

The arguments are:

```sh
node src/huebot.js [config_name] [files_name]
```

- `config_name` picks `configs/<config_name>.json` (default: `default`)
- `files_name` picks the data directory `files/<files_name>/` (default: `default`)

The data directory is created on first run from `files/_template_/`. It holds
custom commands, themes, admins, the queue, reminders and so on, as JSON.
Two bots can share data by pointing them at the same `files_name`.

Any keys missing from your config are filled in from `configs/default.json`
on startup and written back to your config file.

To run several bots under [pm2](https://pm2.keymetrics.io/), see
`pm2_huebot.config.js`.

## Configuration

| Key | Description |
| --- | --- |
| `bot_username` | Username of the bot's Hue account |
| `bot_password` | Password of the bot's Hue account |
| `server_address` | Address of the Hue server, e.g. `http://localhost:3210` |
| `room_ids` | Rooms to join on startup |
| `protected_admins` | Superusers. They can't be removed with commands, and only they can add or remove normal admins, join/leave rooms, clear lists and change settings. Set this to your own username |
| `command_prefix` | Single character that starts a command (default `.`) |
| `speak_chance_percentage` | Chance (0-100) that the bot says something random after a chat message. `0` disables it |
| `speak_modes` | Which random things it can say: `1` random sentence, `2` random words, `3` random board post, `4` "it's over" |
| `youtube_enabled` | Enables the YouTube based `.stream` command |
| `youtube_client_id` | YouTube Data API key, used by `.stream` |
| `use_webserver` | Enables the HTTP endpoint (see below) |
| `webserver_host` | Address the endpoint listens on (default `127.0.0.1`) |
| `webserver_port` | Port the endpoint listens on |
| `webserver_token` | If set, requests must include `token=<value>` |
| `rss_enabled` | Post new RSS items into all rooms |
| `rss_delay` | Minutes between RSS checks |
| `rss_urls` | Feeds to check, see below |
| `ai_enabled` | Enables `.ai` and `.imagine` |
| `model` | AI model, see below |
| `max_tokens` | Max tokens of an AI response |
| `words` | The AI is asked to answer in this many words or less |
| `rules` | Extra instructions added to the AI system prompt |
| `context` | How many previous exchanges the AI remembers (0-10) |
| `clear`, `explain`, `continue`, `emphasize` | AI shortcuts, see below |
| `auto_theme` | Apply a random saved theme on a timer |
| `auto_theme_delay` | Minutes between automatic theme changes |
| `fourget` | [4get](https://git.lolcat.ca/lolcat/4get) instance used for image search |
| `scraper` | 4get scraper used for image search, e.g. `ddg` |
| `invidious` | Invidious instance used by `.inv` |

Many of these can be changed at runtime by protected admins, e.g.
`.model gpt-4o`, `.rss on`, `.autothemedelay 30`. Pass no value to see the
current one, or `reset` to restore the default.

### RSS

Each entry in `rss_urls` is a URL optionally followed by a space and a
comma separated list of modes:

- `text`: post the item's text
- `link`: post the item's link
- `bullet`: prefix the text with `• `

```json
"rss_urls": [
    "https://example.com/feed.xml text,link",
    "https://example.com/other.xml link"
]
```

Without modes, `text,link` is used.

### AI

API keys are read from environment variables:

| Variable | Used for models named |
| --- | --- |
| `OPENAI_API_KEY` | `gpt-*` (also required for `.imagine`) |
| `GOOGLE_API_KEY` | `gemini-*` |
| `OPENROUTER_API_KEY` | `openrouter/<provider>/<model>` |

Shortcuts, when sent as the whole prompt of `.ai`:

- `>` asks it to continue
- `?` asks it to explain
- `!` asks it to emphasize the last point
- A prompt starting with `^` clears the conversation context first

### Web server

When `use_webserver` is on, this makes the bot say something in every room
it's in:

```sh
curl "http://127.0.0.1:1845/show_message?message=hello&token=secret"
```

It listens on localhost by default. If you expose it, set a `webserver_token`.

## Permissions

There are three levels:

- **Protected admins**: listed in the config. Full control.
- **Admins**: added with `.adminadd <username>` by a protected admin.
  They can use every command except the ones that are protected-admin only.
- **Everyone else**: can use public commands and custom commands while
  public commands are on (`.public on|off`).

Some actions (changing the theme or background) also need the bot itself to
be an op or admin in the room.

## Commands

Use `.help` to get the full list as a whisper, and `.whatis <command>` to
inspect any command.

| Command | Aliases | Public | Description |
| --- | --- | --- | --- |
| `activity` | | | Show recent bot users |
| `add` | | | Shortcut to add a tv command |
| `addroom` | | | Add a room to join on startup |
| `adminadd` | | | Add a bot admin |
| `adminremove` | | | Remove a bot admin |
| `admins` | | | List admins |
| `ai` | `ia` | | Ask something to the AI |
| `aienabled` | | | Enable or disable the AI |
| `autotheme` | | | Enable or disable the auto theme |
| `autothemedelay` | | | Set the auto theme delay in minutes |
| `calc` | | yes | Make a math calculation |
| `clearadmins` | | | Remove all bot admins |
| `commands` | `cmd`, `cmds` | | Manage custom commands |
| `context` | | | Change the context size for the AI |
| `decide` | | yes | Decide on multiple options |
| `fourget` | | | Change 4get instance for image search |
| `harambe` | `h` | | Harambe: Random Media |
| `harambeaudio` | `ha` | | Harambe: Random Audio |
| `harambeimage` | `hi` | | Harambe: Random Image |
| `harambevideo` | `hv` | | Harambe: Random Video |
| `help` | | yes | Show a summary of commands |
| `image` | `img`, `i` | | Search for an image, or set one from a URL |
| `imagine` | | | Generate an image with DALL-E |
| `inv` | | yes | Change a YouTube tv to its Invidious version |
| `join` | | | Join a room |
| `leave` | | | Leave the room |
| `model` | | | Change the AI model |
| `next` | | yes | Play the next tv item in the queue |
| `nextimage` | `pp` | | Show the next image search result |
| `ping` | | | Returns a Pong |
| `public` | | | Enable or disable public commands |
| `q` | | yes | Manage the queue |
| `random` | | yes | Random video. Optional keyword for semi-random search |
| `remind` | | | Leave a message for a user, shown when they're next active |
| `removeroom` | | | Remove a room from the startup list |
| `roll` | | yes | Roll dice, e.g. `2d6` |
| `rss` | | | Enable or disable RSS |
| `rssdelay` | | | Change the RSS delay |
| `rules` | | | Change the rules for the AI |
| `say` | | | Make the bot say something |
| `say2` | | | Make the bot say something through a whisper |
| `scraper` | | | Change the scraper for image search |
| `shitpost` | | | Random board post |
| `sleep` | | | Wait before the next command in a `&&` chain (ms) |
| `stream` | | | Put a random YouTube live stream |
| `suggest` | | | Suggest topics |
| `themes` | | | Manage themes |
| `tobackground` | | | Make the current image the background image |
| `tv` | `yt`, `video`, `v` | | Change the tv |
| `users` | | yes | List connected users |
| `whatis` | | yes | Inspect a command |
| `wiki` | | yes | Look something up on Wikipedia |
| `words` | | | Change the word limit for the AI |

### Custom commands

```
.commands add tv cats https://youtube.com/watch?v=...
.add cats https://youtube.com/watch?v=...     (same, tv only)
.cats                                         (plays it)
.commands                                     (random list)
.commands ca                                  (list filtered by "ca")
.commands rename cats kittens
.commands remove kittens
.commands random image                        (run a random image command)
```

### Queue

```
.q tv <url>        add to the tv queue (tv is the default)
.q image <url>     add to the image queue
.next              play the next tv item (same as .q tv next)
.q image next
.q tv list | size | clear
```

### Themes

```
.themes add [name]       save the room's current colors and background
.themes <name>           apply a theme
.themes random
.themes                  list themes
.themes rename <old> <new>
.themes remove [name]    (defaults to the last applied theme)
```

### Chaining

Commands can be chained with ` && `, optionally with pauses:

```
.tv some video && .sleep 3000 && .image some picture
```

### Replacements

These tokens are replaced with random values when the bot sends a message
or changes the media:

```
{{ user }}  {{ noun }}  {{ a_noun }}  {{ nouns }}  {{ adjective }}
```

Capitalizing the token capitalizes the word (`{{ Noun }}`, `{{ NOUN }}`).
For instance `.tv blue {{ noun }}` could search for "blue bird".

### Whispers

Commands can be whispered to the bot to avoid spamming the chat, with the
same permissions as in public. Responses come back as whispers.

## Development

```sh
npm run lint -- src/*.js
./utils/check.sh   # lint all tracked .js files
./utils/fix.sh     # autofix src
```

## License

Huebot is free software: you can redistribute it and/or modify it under the
terms of the GNU General Public License as published by the Free Software
Foundation, either version 3 of the License, or (at your option) any later
version. See [LICENSE](LICENSE).
