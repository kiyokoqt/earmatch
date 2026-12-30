import { target, rank } from "./model.mjs";
const items = await fetch("data/iems.json").then((r) => r.json()),
  ears = [null, null];
let base = -1,
  budget = "",
  owned = 0;
import { hz, round } from "./model.mjs";
import * as sound from "./audio.mjs";
const $ = (s) => document.querySelector(s),
  main = $("main");
const pages = {
  test: "Sound test",
  match: "Match",
  tune: "Tune",
  scan: "Ear scan",
  space: "Spatial",
  library: "Reviews",
};
let gains = [],
  trial = round(),
  step = 0,
  vol = 0.035,
  fileName = "";
const heading = (tag, title, copy) =>
  '<span class="tag">' +
  tag +
  "</span><h1>" +
  title +
  "</h1><p>" +
  copy +
  "</p>";
function chart(y) {
  const line = y.map((v, i) => [42 + i * 105, 78 - v * 6].join(",")).join(" ");
  return (
    '<svg viewBox="0 0 505 175" role="img" aria-label="Relative gain in dB"><path d="M20 78H485" stroke="#bcc9c4" stroke-dasharray="4"/><polyline points="' +
    line +
    '" fill="none" stroke="#107464" stroke-width="4"/>' +
    y
      .map(
        (v, i) =>
          '<g transform="translate(' +
          (42 + i * 105) +
          ',0)" fill="#103f39" text-anchor="middle"><circle cy="' +
          (78 - v * 6) +
          '" r="5"/><text y="' +
          (63 - v * 6) +
          '">' +
          v.toFixed(1) +
          '</text><text y="161">' +
          hz[i] +
          " Hz</text></g>",
      )
      .join("") +
    "</svg>"
  );
}
function controls() {
  return (
    '<label>Playback level<input type="range" min="0" max=".20" step=".005" value="' +
    vol +
    '" id="volume"></label><button id="stop">Stop audio</button><output role="status"></output>'
  );
}
function bind() {
  $("#volume").oninput = (e) => sound.volume((vol = +e.target.value));
  $("#stop").onclick = halt;
}
function halt() {
  sound.cancel();
  document
    .querySelectorAll(".playing")
    .forEach((b) => b.classList.remove("playing"));
}
function test() {
  main.innerHTML = heading(
    "Listening lab",
    "Find your sound.",
    "Turn your device volume down first. Use the same headphones throughout. Compare the same short passage and pick the version you enjoy more.",
  );
  if (gains.length === 5) {
    main.innerHTML +=
      '<section class="card"><h2>Your preference</h2><p>Relative changes in dB on your current setup. This is a listening preference, not a hearing test.</p>' +
      chart(gains) +
      '<div class="row"><a class="btn primary" href="#match">See matches →</a><button id="again">Start over</button></div></section>';
    $("#again").onclick = () => {
      gains = [];
      step = 0;
      trial = round();
      test();
    };
    return;
  }
  const n = gains.length * 2 + step;
  main.innerHTML +=
    '<div class="grid"><section class="card"><small>Comparison ' +
    (n + 1) +
    ' / 10</small><progress max="10" value="' +
    n +
    '"></progress><div class="pair">' +
    ["A", "B"]
      .map(
        (a) =>
          '<div><button class="listen">▷ ' +
          a +
          '</button><button disabled class="pick">Prefer ' +
          a +
          "</button></div>",
      )
      .join("") +
    '</div><button disabled class="pick">No preference</button></section><section class="card"><h3>Listening source</h3><p id="now"></p><label>Local audio · up to 40 MB<input id="file" type="file" accept="audio/*"></label><button id="reset">Use pink noise</button>' +
    controls() +
    "</section></div>";
  $("#now").textContent = fileName || "Built-in pink noise";
  bind();
  $("#reset").onclick = () => {
    halt();
    sound.load(null);
    fileName = "";
    test();
  };
  $("#file").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    halt();
    fileName = "";
    const label = $("#now");
    label.textContent = "Loading…";
    document
      .querySelectorAll(".listen,.pick")
      .forEach((b) => (b.disabled = true));
    heard.clear();
    try {
      if (!(await sound.load(f))) return;
      fileName = f.name;
    } catch {
      if (label.isConnected) {
        test();
        $("#now").textContent = "Unsupported file. Using pink noise.";
      }
      return;
    }
    if ($("#now")) test();
  };
  const heard = new Set();
  document.querySelectorAll(".listen").forEach(
    (b, i) =>
      (b.onclick = async () => {
        halt();
        const eq = hz.map((_, k) => (k === gains.length ? trial.pair[i] : 0));
        await sound.play(eq, vol);
        b.classList.add("playing");
        heard.add(i);
        if (heard.size === 2)
          document
            .querySelectorAll(".pick")
            .forEach((p) => (p.disabled = false));
      }),
  );
  document.querySelectorAll(".pick").forEach(
    (b, i) =>
      (b.onclick = () => {
        halt();
        const [a, z] = trial.choose(i);
        if (step) {
          gains.push((a + z) / 2);
          trial = round();
          step = 0;
        } else {
          trial = round(a, z);
          step = 1;
        }
        test();
      }),
  );
}
function render() {
  halt();
  const page = location.hash.slice(1) || "home";
  $("nav").innerHTML = Object.entries(pages)
    .map(
      ([key, title]) =>
        '<a class="' +
        (key === page ? "active" : "") +
        '" href="#' +
        key +
        '">' +
        title +
        "</a>",
    )
    .join("");
  const routes = { home, privacy, test, match, tune, scan, space, library };
  if (Object.hasOwn(routes, page)) routes[page]();
  else home();
  window.scrollTo(0, 0);
}
window.onhashchange = render;

const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const names = () =>
  items
    .map((m, i) => '<option value="' + i + '">' + esc(m.name) + "</option>")
    .join("");
const goal = () => target(items, base, gains.length === 5 ? gains : []);
function baseline() {
  return (
    '<label>Headphones used for test<select id="base"><option value="-1">Unknown · use catalogue median</option>' +
    names() +
    "</select></label>"
  );
}
function match() {
  main.innerHTML =
    heading(
      "Catalogue",
      "Find a closer match.",
      gains.length === 5
        ? "Ranked against your five listening choices, refined over ten comparisons."
        : "Preview using the catalogue median or selected reference. Finish the sound test to personalize.",
    ) +
    '<div class="grid">' +
    baseline() +
    '<label>Budget in USD · optional<input id="budget" type="number" min="0" placeholder="Any budget" value="' +
    budget +
    '"></label></div><p>Prices are historical review figures or your own entries. Within budget comes first, then unknown, then over. Lower sound error is closer. Fit uses the smaller measured ear on each axis.</p><div class="row"><a href="#test">Sound test →</a><a href="#scan">Measure ears →</a></div><div class="grid" id="results"></div>';
  $("#base").value = base;
  $("#base").onchange = (e) => {
    base = +e.target.value;
    results();
  };
  $("#budget").oninput = (e) => {
    budget = e.target.value;
    results();
  };
  results();
}
function results() {
  $("#results").innerHTML = rank(items, goal(), ears.filter(Boolean), +budget)
    .map(
      ({ item: m, id, error, gap, tier }, i) =>
        '<article class="card"><div class="row"><small>#' +
        (i + 1) +
        " / " +
        error.toFixed(2) +
        " dB RMS error</small><b>" +
        (m.usd == null ? "Price unknown" : "$" + m.usd) +
        "</b></div><h3>" +
        esc(m.name) +
        "</h3><p>" +
        (tier === 2
          ? "Above budget. "
          : tier === 1
            ? "Budget uncertain. "
            : budget > 0
              ? "Within budget. "
              : "") +
        (gap == null
          ? "Comfort unknown · " +
            (!m.shellMm ? "missing shell dimensions" : "scan needed")
          : (gap < 0 ? "Possible pressure" : "May fit") +
            " · " +
            gap.toFixed(1) +
            " mm minimum clearance") +
        "</p><p>Confidence · " +
        (base >= 0 &&
        gains.length === 5 &&
        ears.filter(Boolean).length === 2 &&
        gap != null &&
        (!budget || m.usd != null)
          ? "moderate"
          : "low") +
        " · " +
        (gains.length !== 5
          ? "no completed test"
          : base < 0
            ? "assumed reference"
            : "five sample points") +
        '</p><button data-tune="' +
        id +
        '">Tune this IEM ↗</button><details><summary>Price & shell details</summary><p>' +
        (m.source
          ? '<a href="' +
            m.source +
            '" target="_blank" rel="noreferrer">Review price source</a>'
          : "Published price unknown") +
        '. Enter your own figures for this session.</p><form data-id="' +
        id +
        '">' +
        ["Price USD", "Shell width mm", "Shell height mm"]
          .map(
            (l, k) =>
              "<label>" +
              l +
              '<input type="number" step="any" min=".01" placeholder="Unknown" value="' +
              ([m.usd, ...(m.shellMm || [])][k] ?? "") +
              '"></label>',
          )
          .join("") +
        "<button>Update ranking</button></form></details>" +
        reviews(m) +
        "</article>",
    )
    .join("");
  document.querySelectorAll("form[data-id]").forEach(
    (f) =>
      (f.onsubmit = (e) => {
        e.preventDefault();
        const [price, w, h] = Array.from(
          f.querySelectorAll("input"),
          (x) => +x.value,
        );
        if (!!w !== !!h)
          return alert("Enter both shell dimensions or leave both blank.");
        const m = items[f.dataset.id];
        m.usd = price || null;
        m.shellMm = w ? [w, h] : null;
        results();
      }),
  );
  document.querySelectorAll("[data-tune]").forEach(
    (b) =>
      (b.onclick = () => {
        owned = +b.dataset.tune;
        location.hash = "tune";
      }),
  );
}
import { eq } from "./model.mjs";
function tune() {
  const m = items[owned],
    preset = eq(m, goal());
  main.innerHTML =
    heading(
      "Parametric EQ",
      "Tune your pair.",
      gains.length === 5
        ? "Your listening preference is applied to the selected test reference."
        : "Preview only. Complete the blind test for a personal target.",
    ) +
    '<div class="grid"><section class="card"><label>Owned IEM<select id="owned">' +
    names() +
    "</select></label>" +
    baseline() +
    chart(preset.gains) +
    '<p>Approximate gain in dB. Five peaks limited to ±6 dB each. Conservative preamp accounts for overlapping boosts.</p></section><section class="card"><h3>Equalizer APO</h3><pre>' +
    preset.text +
    '</pre><a class="btn primary" download="EarMatch-' +
    esc(m.name) +
    '.txt" href="data:text/plain;charset=utf-8,' +
    encodeURIComponent(preset.text) +
    '">Export EQ ↓</a></section></div>';
  $("#base").value = base;
  $("#owned").value = owned;
  $("#base").onchange = (e) => {
    base = +e.target.value;
    tune();
  };
  $("#owned").onchange = (e) => {
    owned = +e.target.value;
    tune();
  };
}
import { measure } from "./model.mjs";
const fresh = () => ({ points: [], diameter: "", image: null });
const photos = [fresh(), fresh()];
function erase(i) {
  photos[i].image?.close();
  photos[i] = fresh();
  ears[i] = null;
}
const prompts = [
  "Coin · first edge",
  "Coin · opposite edge through centre",
  "Lower ear bowl · left edge",
  "Lower ear bowl · right edge",
  "Lower ear bowl · top",
  "Lower ear bowl · bottom",
  "Canal entrance · centre",
];
function scan() {
  main.innerHTML =
    heading(
      "Local only",
      "Measure each ear.",
      "Take each photo square-on with a coin beside the ear in the same plane. Enter its measured diameter. Mark the lower bowl around the canal (cavum concha). Tap the requested edges in order.",
    ) +
    '<div class="grid" id="scans"></div><div class="row"><a class="btn primary" href="#space">Compare spatial audio →</a><a href="#match">Check fit →</a></div>';
  photos.forEach((photo, i) => {
    const card = document.createElement("section");
    card.className = "card";
    card.innerHTML =
      "<h2>" +
      (i ? "Right" : "Left") +
      ' ear</h2><label>Choose a photo<input type="file" accept="image/*"></label><label>Use camera<input type="file" accept="image/*" capture="environment"></label><label>Coin diameter in mm<input type="number" min="0.1" step="any" value="' +
      photo.diameter +
      '"></label><strong></strong><canvas hidden></canvas><output></output><div class="row"><button>Undo mark</button><button>Delete photo</button></div>';
    $("#scans").append(card);
    const canvas = card.querySelector("canvas"),
      ctx = canvas.getContext("2d"),
      msg = card.querySelector("output"),
      buttons = card.querySelectorAll("button");
    function update() {
      const pts = photo.points,
        img = photo.image;
      ears[i] = measure(pts, photo.diameter);
      buttons[0].disabled = !pts.length;
      buttons[1].disabled = !img;
      if (!img) return;
      canvas.hidden = false;
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const r = canvas.width / 80;
      pts.forEach(([x, y], k) => {
        ctx.fillStyle = ctx.strokeStyle = [
          "#ccff5d",
          "#5beeff",
          "#ffbd60",
          "#ff72db",
        ][k >> 1];
        ctx.lineWidth = r * 0.5;
        if (k % 2) {
          ctx.beginPath();
          ctx.moveTo(...pts[k - 1]);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#102e2d";
        ctx.lineWidth = r * 0.25;
        ctx.stroke();
      });
      card.querySelector("strong").textContent =
        pts.length < 7
          ? pts.length + 1 + "/7 · " + prompts[pts.length]
          : "Marks complete";
      msg.textContent = ears[i]
        ? "Approx. " +
          ears[i]
            .slice(0, 2)
            .map((n) => n.toFixed(1))
            .join(" × ") +
          " mm (width × height). Canal offset from left mark (right, down) " +
          ears[i]
            .slice(2)
            .map((n) => n.toFixed(1))
            .join(", ") +
          " mm."
        : pts.length === 7
          ? "Check coin diameter and distinct endpoints."
          : "";
    }
    card.querySelectorAll("[type=file]").forEach(
      (input) =>
        (input.onchange = async () => {
          const f = input.files[0];
          if (!f) return;
          input.value = "";
          try {
            const img = await createImageBitmap(f);
            if (photos[i] !== photo || !card.isConnected) {
              img.close();
              return;
            }
            photo.image?.close();
            photo.image = img;
            photo.points = [];
            update();
          } catch {
            msg.textContent = "Cannot read this image. Try JPEG or PNG.";
          }
        }),
    );
    card.querySelector("[type=number]").oninput = (e) => {
      photo.diameter = e.target.value;
      update();
    };
    canvas.onclick = (e) => {
      if (photo.points.length === 7) return;
      const b = canvas.getBoundingClientRect();
      photo.points.push([
        ((e.clientX - b.left) * canvas.width) / b.width,
        ((e.clientY - b.top) * canvas.height) / b.height,
      ]);
      update();
    };
    buttons[0].onclick = () => {
      photo.points.pop();
      update();
    };
    buttons[1].onclick = () => {
      erase(i);
      scan();
    };
    update();
  });
}
import { nearest } from "./model.mjs";
let dataset;
async function space() {
  main.innerHTML = heading(
    "Spatial audio",
    "Compare three listeners.",
    "CIPIC measured how sound reaches each ear. Listen on stereo headphones with other spatial effects off. Choose a direction and compare the same noise across subjects.",
  );
  if (!ears.every(Boolean)) {
    main.innerHTML +=
      '<a class="btn primary" href="#scan">Measure both ears first →</a>';
    return;
  }
  main.innerHTML +=
    '<section class="card" id="demo">Loading all subjects locally…</section>';
  const box = $("#demo");
  try {
    dataset ??= fetch("data/subjects.json")
      .then((r) => r.json())
      .then((rows) =>
        Promise.all(
          rows.map(async (s) => {
            const bytes = await fetch("data/" + s.id + ".wav").then((r) =>
              r.arrayBuffer(),
            );
            if (bytes.byteLength !== 2444) throw Error();
            return { ...s, bytes };
          }),
        ),
      );
    const best = nearest(await dataset, ears);
    if (!box.isConnected) return;
    box.innerHTML =
      "<p>Closest first by RMS difference across four concha dimensions. A proxy for anatomy, not a personal HRTF. Head shape and canal position are excluded.</p>" +
      controls() +
      best
        .map(
          (s, i) =>
            '<div class="row subject"><div><small>0' +
            (i + 1) +
            " · " +
            s.distance.toFixed(1) +
            " mm RMS</small><h3>CIPIC subject " +
            s.id +
            '</h3></div><div class="row">' +
            ["Left", "Front", "Right"]
              .map(
                (d, k) =>
                  '<button data-s="' +
                  i +
                  '" data-d="' +
                  k +
                  '">▷ ' +
                  d +
                  "</button>",
              )
              .join("") +
            "</div></div>",
        )
        .join("");
    bind();
    box.querySelectorAll("[data-s]").forEach(
      (b) =>
        (b.onclick = async () => {
          halt();
          b.classList.add("playing");
          try {
            await sound.demo(best[b.dataset.s].bytes, +b.dataset.d, vol);
          } catch {
            halt();
            box.querySelector("output").textContent =
              "Audio unavailable in this browser.";
          }
        }),
    );
  } catch {
    dataset = null;
    box.textContent = "Spatial data unavailable. Reload and try again.";
  }
}
function reviews(m) {
  const note =
    m.review && m.source
      ? "<p>" +
        esc(m.review) +
        '</p><a href="' +
        esc(m.source) +
        '" rel="noreferrer" target="_blank">Headphones.com review ↗</a>'
      : "<p>Review summary unknown.</p>";
  return (
    '<div class="reviews">' +
    note +
    ' <a href="https://www.google.com/search?q=' +
    encodeURIComponent('"' + m.name + '" IEM review') +
    '" rel="noreferrer" target="_blank">Search reviews ↗</a></div>'
  );
}
function library() {
  main.innerHTML =
    heading(
      "Reading room",
      "Reviews.",
      "Short notes from linked reviews. Search links open a separate site and contain the model name only.",
    ) +
    '<div class="grid">' +
    items
      .map(
        (m) =>
          '<article class="card"><h3>' +
          esc(m.name) +
          "</h3>" +
          reviews(m) +
          "</article>",
      )
      .join("") +
    "</div>";
}
function illustration() {
  const shape =
    "M210 50 C320 26 396 96 378 199 C365 269 307 270 293 343 C278 425 198 442 160 389 C128 345 168 308 135 267 C71 189 92 78 210 50Z";
  return (
    '<svg aria-hidden="true" viewBox="0 0 470 470"><defs><pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#9ccabd" opacity=".36"/></pattern><radialGradient id="haze"><stop stop-color="#218378"/><stop offset="1" stop-color="#103b38" stop-opacity="0"/></radialGradient></defs><circle cx="235" cy="235" r="235" fill="url(#haze)"/><circle cx="235" cy="235" r="224" fill="url(#dots)"/><g fill="none" stroke="#97e7c2">' +
    Array.from(
      { length: 18 },
      (_, i) =>
        '<path d="' +
        shape +
        '" transform="translate(224 236) scale(' +
        (1.31 - i * 0.033) +
        ') translate(-224 -236)" opacity="' +
        (0.09 + i * 0.044) +
        '"/>',
    ).join("") +
    '<g stroke="#d4ff81" stroke-width="2.3" stroke-linecap="round"><path d="M166 215 Q128 116 230 93 Q342 76 332 185 C324 238 269 243 261 290 S239 378 206 357 Q185 344 200 317"/><path d="M196 189 C236 171 231 125 292 130 M245 148 Q292 208 244 224 C190 230 204 265 189 278 M236 252 Q218 253 222 280 Q230 315 201 317"/></g><path d="M223 270 H410 M161 174 H54 V146 M293 130 H390 V85" stroke-dasharray="4 5"/><circle cx="223" cy="270" r="19"/><circle cx="223" cy="270" r="33" opacity=".4"/></g><g fill="#d6ff78"><circle cx="223" cy="270" r="7"/><circle cx="161" cy="174" r="5"/><circle cx="293" cy="130" r="5"/></g></svg>'
  );
}
function home() {
  const cards = [
    [
      "test",
      "Listen blind",
      "Compare A and B ten times to learn which frequencies you prefer.",
    ],
    [
      "scan",
      "Measure your ears",
      "Use side photos and a coin to estimate the size of each ear bowl.",
    ],
    [
      "space",
      "Hear in space",
      "Audition the three closest ear profiles over stereo headphones.",
    ],
    [
      "match",
      "Find a match",
      "Compare measured sound, known prices and any shell dimensions you add.",
    ],
    [
      "tune",
      "Tune your pair",
      "Download a five-band EQ for an earphone you already own.",
    ],
    [
      "library",
      "Read reviews",
      "Check sourced listening impressions before you decide.",
    ],
  ];
  main.innerHTML =
    '<section class="hero"><div><small>● &nbsp; In-ear monitor finder</small><h1>Sound that<br>fits <em>your ears.</em></h1><p>Discover what you like in a blind listening test. Find in-ear monitors that come close, or tune the pair you already love.</p><div class="row"><a class="btn" href="#test">Start sound test &nbsp; →</a><a href="#match">Browse ' +
    items.length +
    " IEMs</a></div></div>" +
    illustration() +
    '</section><div class="row intro"><h2>How EarMatch works</h2><small>No login &nbsp; / &nbsp; Photos stay on device</small></div><div class="grid">' +
    cards
      .map(
        ([id, title, text], i) =>
          '<a class="card step" href="#' +
          id +
          '"><div class="row"><small>0' +
          (i + 1) +
          "</small><b>↗</b></div><h3>" +
          title +
          "</h3><p>" +
          text +
          "</p></a>",
      )
      .join("") +
    "</div>";
}
function privacy() {
  main.innerHTML =
    heading(
      "Privacy & data",
      "Your session is local.",
      "No account, tracking scripts, advertising or cloud processing. The app does not save your session.",
    ) +
    '<div class="grid"><section class="card"><h3>Photos and recordings</h3><p>Photos, marks, audio files, choices and price edits stay in tab memory. Delete a photo in Ear scan to clear its marks and measurements. Reload to clear everything. Original files and camera copies on your device are unaffected.</p><button id="clear">Clear session</button></section><section class="card"><h3>Network requests</h3><p>The web host receives ordinary requests for public files, including your IP address. Spatial demos load all profiles as one set of requests. Review and search links leave the site when you click them.</p><a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" rel="noreferrer">GitHub privacy statement ↗</a></section><section class="card"><h3>Measurement credits</h3><p>Frequency samples derived from <a href="https://github.com/paulwasabii/measurements">Paul Wasabii</a> · <a href="data/GPL.txt">GPL-3.0</a>.</p><p>Spatial data from <a href="https://github.com/amini-allight/cipic-hrtf-database">CIPIC</a>. Copyright (c) 2001 The Regents of the University of California. All Rights Reserved. <a href="data/CIPIC.txt">Reuse terms</a>.</p><p>Estimates only. Photographs cannot predict comfort or seal. Audio gain is unrelated to a calibrated ear-level reading.</p></section></div>';
  $("#clear").onclick = () => {
    erase(0);
    erase(1);
    location.reload();
  };
}
render();
