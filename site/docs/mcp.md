---
id: mcp
title: Use ACT 3 from your AI app
description: Connect ChatGPT, Claude, Cursor, Claude Code or any MCP app to your ACT 3 films. The address, the sign-in, what it can do, credits, privacy and how to disconnect.
---

# Use ACT 3 from your AI app

Talk to the AI you already use, and it works in your ACT 3 films: it finds scenes and shots, changes script lines,
seats characters, makes first frames and follows your renders.

You need an ACT 3 account. [Sign up](https://app.act3ai.com/signup/) first if you don't have one.

## Connect by address

Nothing to install. Give your app this address:

```text
https://api.act3ai.com/mcp
```

Your browser opens ACT 3. Sign in, check the name of the app, and press **Allow**.

| App | Where to put the address |
|---|---|
| ChatGPT | Settings, Apps & Connectors, turn on Developer mode, then Create |
| Claude | Settings, Connectors, Add custom connector |
| Cursor | Settings, MCP, add a server with this address as its `url` |
| Another MCP app | Wherever it asks for a remote or HTTP server address |

Menus in these apps change, and some plans don't include custom connectors. Look for "connector" or "MCP".

### A shorter list of tools

Your app can also use one of these addresses. It is the same ACT 3 with fewer tools.

| Address | What it can do |
|---|---|
| `https://api.act3ai.com/mcp/store` | Read and change your film, and make pictures, voices and video |
| `https://api.act3ai.com/mcp/edit` | Read and change your film. It can't make anything that uses credits |

## Claude Code and other apps on your computer

These use a small program. It can also upload files from your computer.

```bash
git clone --depth 1 https://github.com/ACT3ai/mcp.git && cd mcp && ./install.sh
```

[All downloads](https://act3ai.com/mcp/)

## Try this first

- Which of my films did I work on last, and what is next in it?
- List the shots of scene 3 with who is in them.
- Find the shots that have no first frame yet.
- For scenes 3 to 20, seat Alex in every exterior shot where he doesn't speak.
- Change Maria's line in scene 12 to "I was never here."

## Credits

Reading and changing your film is free. Making pictures, voices and video uses the credits of your ACT 3 plan, the same
as in ACT 3. Ask your AI app for the price before it starts, or use the `/mcp/edit` address, which can't spend credits.

## What the app can see

The app acts as you. It reaches the films you can open in ACT 3 and no others, with the permissions you have there.
What it reads, such as your script, names and pictures, goes to the company that makes the app and is handled under that
company's terms. Connect only apps you trust.

## Disconnect

In ACT 3, open **Settings**, then **API Keys**. Under **Connected apps and computers**, press **Disconnect**. The app loses
access at once.

## If it doesn't work

- **The app asks you to sign in again.** Press Allow again. Changing your ACT 3 password disconnects every app.
- **You see no tools.** Close the chat and start a new one, and check that ACT 3 is turned on in it.
- **"Not one of the tools of this connection."** You are using a shorter list. Use `https://api.act3ai.com/mcp`, or do it in ACT 3.
