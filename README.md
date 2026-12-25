<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/leap-ai/draw-it/main/artwork/mobile-dark.webp">
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/leap-ai/draw-it/main/artwork/mobile.webp">
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/leap-ai/draw-it/main/artwork/desktop-dark.webp">
  <img src="https://raw.githubusercontent.com/leap-ai/draw-it/main/artwork/desktop.webp" width="100%" alt="Sketch to image. Watercolor and 3D interpretations of the same house drawing.">
</picture>

# Draw It · Sketch to image with JavaScript

Draw on a canvas with a pen, mouse or finger. Turn the lines into a photo, illustration, watercolor or 3D render. [Make your own](#connect-to-leap).

[Use this template](https://github.com/leap-ai/draw-it/generate) · [Sketch inputs](https://www.tryleap.ai/docs/models?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_docs#models-and-presets) · [Sketch renders](https://www.tryleap.ai/recipes/sketch-to-render?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_product) · [Get an API key](https://app.tryleap.ai/go/api?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_readme)

**Try the sample without an API key.** The app returns the same illustration for every sketch. The demo runs on Node.js 22.13 or later with no packages to install.

[Connect a server key](#connect-to-leap) to use your own input. Check the price for free. A successful run uses paid credit.

```sh
git clone https://github.com/leap-ai/draw-it.git
cd draw-it && npm start
```

Open [http://127.0.0.1:4316](http://127.0.0.1:4316). Choose **Clear**, then draw with a pen, mouse or finger. **Undo** removes the last stroke. **Example** restores the lighthouse. Select **Check price**, then **Run demo**. The demo always returns the same local illustration.

## Call the API directly

After uploading a sketch to `POST /v1/files` (getting `file_...`), quote first and render with a fresh UUID `idempotency-key`:

```sh
curl -fsS https://api.tryleap.ai/v1/generations \
  -H "x-api-key: $LEAP_API_KEY" \
  -H "idempotency-key: $(uuidgen)" \
  -H "prefer: wait=60" \
  -H "content-type: application/json" \
  -d '{"model":"leap/sketch-to-render@1","input":{"sketch":"file_FROM_UPLOAD","subject":"Modern house with a garden","render":"watercolor","aspect_ratio":"4:3","n":1}}'
```

Using Claude Code, Codex, or Cursor? Install [Leap Agent Skills](https://github.com/leap-ai/skills) with `npx --yes skills add leap-ai/skills -y --agent claude-code`.

## Examples made on Leap

[![One house sketch rendered as an illustration, a 3D image and a watercolor.](artwork/gallery.webp)](https://www.tryleap.ai/recipes/sketch-to-render?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_gallery)

[See the full gallery on Leap](https://www.tryleap.ai/recipes/sketch-to-render?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_gallery). These are examples from the public catalog. Your results will vary.

Try a simple house with a pitched roof. Use **Watercolor** first, then try a 3D render.

<details>
<summary>See the local demo and run its tests</summary>

![Drawing canvas with a lighthouse sketch and render options](preview.png)

Run `npm test` to check success and error cases offline.

</details>

## Render the same sketch in two styles

Add a short subject to help the model interpret the lines. Compare `watercolor` with `3d` while keeping the drawing and subject fixed.

This is the body for `POST /v1/quotes`. Replace `file_FROM_UPLOAD` with the ID from [POST /v1/files](https://www.tryleap.ai/docs/files?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_docs).

```json
{
  "model": "leap/sketch-to-render@1",
  "input": {
    "sketch": "file_FROM_UPLOAD",
    "subject": "Modern house with a garden and large windows",
    "render": "watercolor",
    "aspect_ratio": "4:3",
    "n": 1
  }
}
```

Check the current `render` options from your terminal with Node.js. This reads the public schema without a key. It sends no prompt or file and starts no run.

```sh
node --input-type=module <<'JS'
const response = await fetch("https://api.tryleap.ai/v1/public/models/leap/sketch-to-render@1")
if (!response.ok) throw Error("Model lookup failed " + response.status)
const model = await response.json()
console.log(model.id, model.status, model.input_schema.properties.render)
JS
```

## Connect to Leap

1. Stop the local server.
2. [Create a workspace key](https://app.tryleap.ai/go/api?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_setup) with `generations:read` and `generations:write`.
3. Copy [`.env.example`](.env.example) to `.env` in this directory.
4. Set `LEAP_API_KEY` in that file. Set `LEAP_LIVE=1` to enable live mode.
5. Run `npm start` again. Reload the page and check for **Live**.

Choose a style and add an optional subject. Use a sketch you have the right to share. Confirm consent. **Check price** uploads the sketch to Leap. **Generate** spends credit on a successful run.

The server requests [source deletion](https://www.tryleap.ai/docs/files?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_docs) after a failed quote, a clear refusal on the first submission, a discard, an unused quote expiry or a final job status.
A disconnect, server restart or API error can leave the upload in your workspace. Check your files in Leap.
Deleting an upload does not delete the result. Leap retains results in your workspace.

## How it works

This version replaces the old Remix API demo.

[client.js](client.js) runs in the browser. [leap.js](leap.js) runs on the server and talks to Leap.
[local.js](local.js) limits requests to the local address, checks the browser origin and serves only the demo files.

The browser draws strokes on an 800 × 600 canvas. It exports a PNG when you request a live quote.
The server uploads the bytes to [POST /v1/files](https://www.tryleap.ai/docs/files?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_docs) and uses the returned ID as `sketch` for [leap/sketch-to-render@1](https://api.tryleap.ai/v1/public/models/leap/sketch-to-render@1).
It sets `render`, the 4:3 shape and one output. It includes `subject` only if you add one.

A quote is free and lasts five minutes in this app. The server checks the price again before [POST /v1/generations](https://www.tryleap.ai/docs/generations?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_docs). A changed price stops the run. A quote does not lock the price.
Retry a lost response with **Resume this run**. The server uses the same idempotency key.
Keep the tab and server open. Closing either does not cancel a paid run. If you lose the page, check Leap before you retry.
Output links expire after 24 hours. Save your result.

If the first submission times out, check your runs in Leap. **Resume this run** sends the same request and key if the server still needs a run ID. If Leap never received the original request, this can start a paid run at the current price.

## Before you publish your own app

Keep this example on a trusted computer. Anyone with local access can use the server.
Keep the key out of browser code, screenshots, logs and Git.
Add sign-in, per-user access checks, rate limits and a budget before you expose the server to other users.
Store each run and its idempotency key with its owner in a database.

For a 401, check the key on the server. For a 403, check its scopes.
For a 402, check your [plan and credit](https://www.tryleap.ai/docs/pricing?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_docs).
For a 429, wait before you retry. See [API errors](https://www.tryleap.ai/docs/errors?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_docs).

The MIT license covers the code. Replace the Leap branding and artwork when you publish your own app.

[More Leap examples](https://github.com/leap-ai) · [MIT license](LICENSE.md)

[All eight GitHub examples](https://www.tryleap.ai/docs/examples/github?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_examples) · [Leap API and MCP](https://www.tryleap.ai/developers?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=draw-it_developers)
