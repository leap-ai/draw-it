const $ = (id) => document.getElementById(id);
const form = document.querySelector("form");
const controls = document.querySelector("fieldset");
async function post(path, body = {}) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok)
    throw Object.assign(Error(data.error || "Use the local server address."), {
      rejected: data.rejected,
      beforeSubmission: data.beforeSubmission,
    });
  return data;
}
const message = (text) => ($("status").textContent = text);
const go = $("go"),
  reset = $("reset");
let live = false,
  quote,
  action;
const lock = (value) => {
  for (const el of controls.querySelectorAll("input,select,textarea,button"))
    if (el !== go) el.disabled = value;
};
const caption = (text) => ($("caption").textContent = text);
const pad = $("board"),
  pen = pad.getContext("2d");
const example = [
  [
    [0, 508],
    [101, 469],
    [218, 472],
    [330, 404],
    [411, 417],
    [529, 407],
    [630, 471],
    [800, 493],
  ],
  [
    [335, 403],
    [368, 217],
    [457, 215],
    [492, 410],
  ],
  [
    [354, 215],
    [353, 201],
    [472, 199],
    [473, 216],
    [354, 215],
  ],
  [
    [368, 198],
    [368, 142],
    [456, 143],
    [456, 198],
  ],
  [
    [346, 142],
    [414, 93],
    [479, 141],
    [346, 142],
  ],
  [
    [412, 92],
    [412, 69],
  ],
  [
    [403, 409],
    [403, 366],
    [422, 365],
    [423, 414],
  ],
  [
    [358, 285],
    [466, 285],
  ],
  [
    [350, 324],
    [474, 324],
  ],
  [
    [368, 167],
    [70, 110],
  ],
  [
    [367, 187],
    [74, 244],
  ],
  [
    [602, 161],
    [617, 170],
    [635, 159],
  ],
  [
    [640, 130],
    [661, 140],
    [676, 128],
  ],
  [
    [20, 548],
    [183, 544],
  ],
  [
    [512, 544],
    [642, 543],
  ],
  [
    [186, 182],
    [236, 182],
  ],
];
let strokes = [...example],
  pointer = null;
function redraw() {
  pen.fillStyle = "white";
  pen.fillRect(0, 0, pad.width, pad.height);
  pen.lineWidth = 5;
  pen.lineCap = "round";
  pen.lineJoin = "round";
  pen.strokeStyle = "#272644";
  for (const stroke of strokes) {
    pen.beginPath();
    for (const [x, y] of stroke) pen.lineTo(x, y);
    pen.stroke();
  }
}
function point(event) {
  const box = pad.getBoundingClientRect();
  return [
    ((event.clientX - box.left) * pad.width) / box.width,
    ((event.clientY - box.top) * pad.height) / box.height,
  ];
}
pad.onpointerdown = (event) => {
  if (controls.disabled || quote || pointer !== null || !event.isPrimary)
    return;
  pointer = event.pointerId;
  pad.setPointerCapture(pointer);
  const [x, y] = point(event);
  strokes.push([
    [x, y],
    [x + 0.1, y + 0.1],
  ]);
  $("consent").checked = false;
  redraw();
};
pad.onpointermove = (event) => {
  if (event.pointerId !== pointer || quote || controls.disabled) return;
  strokes.at(-1).push(point(event));
  redraw();
};
pad.onlostpointercapture = () => {
  pointer = null;
};
$("clear").onclick = () => {
  strokes = [];
  $("subject").value = "";
  $("consent").checked = false;
  redraw();
};
$("example").onclick = () => {
  strokes = [...example];
  $("subject").value = "Lighthouse at dusk";
  $("consent").checked = false;
  redraw();
};
$("undo").onclick = () => {
  if (pointer !== null) return;
  strokes.pop();
  $("consent").checked = false;
  redraw();
};
redraw();
reset.onclick = async () => {
  reset.disabled = true;
  try {
    if (quote && !action) await post("/discard", quote);
    location.reload();
  } catch (error) {
    message(error.message + " Reload to reset locally.");
    reset.disabled = false;
  }
};
async function poll() {
  for (let i = 0; i < 180; i++) {
    const run = await post(action, quote);
    action = "/status";
    const extra = run.sourcePending ? " Check the original file in Leap." : "";
    if (run.status === "succeeded") {
      $("media").src = run.url;
      $("media").alt = live ? "Your result" : "Local sample";
      $("open").href = run.url;
      $("open").hidden = false;
      caption(live ? "Result · $" + run.cost : "Demo result · $0.00");
      go.hidden = true;
      message(
        (live
          ? "Complete. Save the image within 24 hours."
          : "Demo complete. This is a fixed sample.") + extra,
      );
      return;
    }
    if (["failed", "canceled"].includes(run.status)) {
      go.hidden = true;
      message("Run " + run.status + ". No charge." + extra);
      return;
    }
    message(
      (run.status === "queued" ? "Queued" : "In progress") +
        (run.id ? " · " + run.id : ""),
    );
    await new Promise((r) => setTimeout(r, run.wait * 1000));
  }
  throw Error("Checks paused. Resume this run to see the result.");
}
form.onsubmit = async (event) => {
  event.preventDefault();
  controls.disabled = true;
  reset.disabled = true;
  try {
    if (!quote) {
      message("Requesting a quote…");
      if (!strokes.length)
        throw Error("Draw something first or choose Example.");
      const data = {
        subject: $("subject").value,
        render: $("render").value,
        consent: $("consent").checked,
      };
      if (live) data.image = pad.toDataURL("image/png").split(",")[1];
      quote = await post("/quote", data);
      lock(true);
      reset.hidden = false;
      reset.textContent = "Discard quote and upload";
      go.textContent = (live ? "Generate" : "Run demo") + " · $" + quote.cost;
      message(
        live
          ? "Review the quote. Confirm within five minutes."
          : "No charge. The demo returns the same sample for every selection.",
      );
      return;
    }
    action ??= "/start";
    go.textContent = "Resume this run";
    reset.textContent = "Start over";
    message("Request sent…");
    await poll();
  } catch (error) {
    if (error.rejected) {
      go.hidden = true;
      reset.hidden = false;
      message(error.message);
      return;
    }
    message(
      error.message +
        (action ? " Check your runs in Leap before you start over." : ""),
    );
    if (action === "/start" && error.beforeSubmission) {
      action = null;
      go.hidden = true;
      reset.textContent = "Discard quote";
      message(error.message + " No run started.");
    }
  } finally {
    controls.disabled = false;
    reset.disabled = false;
  }
};
try {
  live = (await post("/mode")).live;
  $("mode").textContent = live ? "Live" : "Local demo";
  $("notice").textContent = live
    ? "Check price uploads your sketch. Generate uses paid credit. The app requests source deletion after a result or discard. Leap keeps results."
    : "Draw on the canvas or try the example. Demo mode always returns the lighthouse illustration. No upload.";
  $("permission").hidden = !live;
  $("consent").required = live;
  controls.disabled = false;
} catch {
  message("Check your local server and reload.");
}
