# Squad — Pin Problem (browser extension)

Reads the LeetCode / Codeforces / GeeksforGeeks problem you're currently
viewing and pins it straight into a Squad group chat.

## Install
1. Go to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select this `extension/` folder.

## Connect
1. In the Squad web app, sidebar → **Browser extension** → generate a token.
2. Click the extension icon, paste in the site address and token, **Connect**.

## Use
Open a problem page, click the extension icon. Two tabs at the top switch
what the button below does:
- **Pin** — pins the problem to a group's chat, same as before.
- **Challenge** — posts it as a timed Challenge to a group: give it a name
  (optional, defaults to the problem title) and a time limit, then **Start
  challenge**. Everyone in that group can join and race to solve it — see
  the main project README for how the timing/complexity judging works.

## Known limitations
Detection is best-effort for LeetCode/GfG (no official API/stable markup);
Codeforces is the most reliable of the three. This extension currently does
not auto-grab code for the Challenge feature — that still requires pasting
your solution into the app after a solve is detected.
