"use strict";
const $ = (id) => document.getElementById(id),
  before = $("before"),
  after = $("after");
const tools = [
  ["✦", "Smart enhance", "Neural detail recovery & light"],
  ["◐", "Colorize", "Warm highlights, cool shadows"],
  ["✧", "Scratch repair", "Soften thin marks and dust"],
  ["◎", "Face focus", "Brighten and sharpen a chosen area"],
  ["△", "Sharpen", "Add definition along edges"],
  ["✂", "Remove background", "Cut out a plain backdrop"],
];
const looks = [
  "Vintage Film",
  "Golden Hour",
  "Noir",
  "Infrared",
  "Cyanotype",
  "Watercolor",
  "Oil Painting",
  "Pencil Sketch",
  "Charcoal Art",
  "Pop Art",
  "Impressionism",
  "Neon Punk",
  "Holographic",
  "Glitch Art",
  "Double Exposure",
  "Origami World",
  "Stained Glass",
  "Cartoonize",
  "Pixel Art",
  "Toy Camera",
  "Fantasy Glow",
  "Dreamy Haze",
];
const adjustments = ["Brightness", "Contrast", "Saturation", "Warmth"];
const tabs = [...document.querySelectorAll("[data-tab]")];
const ctx = (c) => c.getContext("2d", { willReadFrequently: true });
function canvas(w, h) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function copy(c) {
  let n = canvas(c.width, c.height);
  ctx(n).drawImage(c, 0, 0);
  return n;
}
function draw(out, src) {
  out.width = src.width;
  out.height = src.height;
  ctx(out).drawImage(src, 0, 0);
}
let source,
  base,
  effect = 0,
  tab = "tools",
  point = [0.5, 0.42],
  pending = false,
  worker,
  seq = 0,
  delay,
  loadId = 0,
  stream;
let past = [],
  future = [],
  historyItems = [],
  sample = true,
  dirty = false;
const status = (s) => ($("status").textContent = s);
const buttons = ["apply", "download", "share", "rotate", "flip"];
function busy(on, msg = "Updating preview…") {
  pending = on;
  buttons.forEach((b) => ($(b).disabled = on));
  $("loading").hidden = !on;
  $("loading").textContent = msg;
  $("undo").disabled = !past.length || on;
  $("redo").disabled = !future.length || on;
  $("apply").disabled = on || !dirty;
}
function fit() {
  if (!base) return;
  const f = Math.min(
    $("drop").clientWidth / base.width,
    $("drop").clientHeight / base.height,
  );
  $("stage").style.width = base.width * f + "px";
  $("stage").style.height = base.height * f + "px";
}
new ResizeObserver(fit).observe($("drop"));
function compare(n) {
  $("split").value = n;
  $("stage").style.setProperty("--at", n + "%");
}
$("split").oninput = (e) => compare(e.target.value);
function updateBase() {
  draw(before, base);
  draw(after, base);
  fit();
  $("dims").textContent =
    base.width + " × " + base.height + " px" + (sample ? " · Sample" : "");
  thumbnails();
}
function stop() {
  seq++;
  worker?.terminate();
  worker = null;
  clearTimeout(delay);
}
function start(img, name, isSample = false) {
  stop();
  sample = isSample;
  point = [0.5, 0.42];
  $("where").selectedIndex = 0;
  source = copy(img);
  base = copy(img);
  past = [];
  future = [];
  $("name").textContent = name;
  $("strength").value = 85;
  zero();
  updateBase();
  compare(42);
  select(0);
}
function render() {
  if (!base) return;
  if (+$("split").value > 95) compare(50);
  stop();
  dirty = true;
  busy(true);
  const amount = Number($("strength").value) / 100;
  $("power").textContent = Math.round(amount * 100) + "%";
  if (effect === -1) {
    const [b, c, s, w] = adjustments.map((_, i) => Number($("a" + i).value));
    const x = ctx(after);
    x.clearRect(0, 0, after.width, after.height);
    x.filter =
      "brightness(" +
      (100 + b) +
      "%) contrast(" +
      (100 + c) +
      "%) saturate(" +
      (100 + s) +
      "%)";
    x.drawImage(base, 0, 0);
    x.filter = "none";
    if (w) {
      const im = x.getImageData(0, 0, after.width, after.height);
      for (let i = 0; i < im.data.length; i += 4) {
        im.data[i] += w * 0.48;
        im.data[i + 2] -= w * 0.48;
      }
      x.putImageData(im, 0, 0);
    }
    status("Adjust the sliders, then apply to combine edits.");
    busy(false);
    return;
  }
  const token = seq;
  delay = setTimeout(() => {
    worker = new Worker("effects.js");
    worker.onerror = () => {
      if (seq !== token) return;
      draw(after, base);
      dirty = false;
      busy(false);
      status("Effect unavailable. Reload or try a smaller image.");
    };
    worker.onmessage = ({ data }) => {
      if (data.seq !== seq) return;
      ctx(after).putImageData(data.result, 0, 0);
      worker.terminate();
      worker = null;
      busy(false);
      status(
        [
          "Drag the divider to compare. Download saves the full edited image.",
          "Colorize applies a tonal palette. Original colors cannot be inferred.",
          "Best for narrow, high-contrast scratches. Check fine details before saving.",
          "Choose a focus point below. This tool enhances a region without identifying faces.",
          "Reduce strength for a softer edge.",
          "For solid backgrounds. Strength controls tolerance. Use PNG for transparency.",
        ][effect] ||
          looks[effect - 6] + " preview · Apply to combine with another edit.",
      );
    };
    let image = ctx(base).getImageData(0, 0, base.width, base.height);
    worker.postMessage({ image, id: effect, strength: amount, seq, point }, [
      image.data.buffer,
    ]);
  }, 70);
}
function switchTab(id) {
  tab = id;
  tabs.forEach((t) => {
    const active = t.dataset.tab === id;
    t.setAttribute("aria-pressed", active);
    $(t.dataset.tab).hidden = !active;
  });
  $("strengthBox").hidden = id === "adjust";
}
function select(id) {
  if (id === -1 && effect !== -1) zero();
  effect = id;
  switchTab(id < 0 ? "adjust" : id < 6 ? "tools" : "filters");
  document
    .querySelectorAll("[data-id]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", Number(b.dataset.id) === id),
    );
  $("focus").hidden = id !== 3;
  if (id === 5) $("type").value = "PNG";
  render();
}
tabs.forEach((b, i) => (b.onclick = () => select([0, 6, -1][i])));
tools.forEach(([icon, name, desc], i) => {
  const b = document.createElement("button");
  b.dataset.id = i;
  b.innerHTML =
    '<span aria-hidden="true">' +
    icon +
    "</span><div>" +
    name +
    "<small>" +
    desc +
    "</small></div>";
  b.onclick = () => select(i);
  $("tools").append(b);
});
$("tools").insertAdjacentHTML(
  "beforeend",
  '<label hidden id="focus">Focus position<select id="where"><option value=".5,.42">Center</option><option value=".5,.23">Upper center</option><option value=".28,.4">Left</option><option value=".72,.4">Right</option><option value=".5,.7">Lower center</option></select></label>',
);
$("where").onchange = (e) => {
  point = e.target.value.split(",").map(Number);
  render();
};
looks.forEach((name, i) => {
  let b = document.createElement("button");
  b.dataset.id = i + 6;
  b.onclick = () => select(i + 6);
  b.append(canvas(120, 70), name);
  $("looks").append(b);
});
let thumbs;
function thumbnails() {
  thumbs?.terminate();
  thumbs = new Worker("effects.js");
  let c = canvas(120, 70),
    x = ctx(c),
    z = Math.max(120 / base.width, 70 / base.height);
  x.drawImage(
    base,
    (120 - base.width * z) / 2,
    (70 - base.height * z) / 2,
    base.width * z,
    base.height * z,
  );
  const im = x.getImageData(0, 0, 120, 70);
  thumbs.onmessage = ({ data }) => {
    ctx($("looks").children[data.seq].firstChild).putImageData(
      data.result,
      0,
      0,
    );
    if (data.seq === 21) thumbs.terminate();
  };
  looks.forEach((_, i) =>
    thumbs.postMessage({ image: im, id: i + 6, strength: 1, seq: i }),
  );
}
adjustments.forEach((name, i) => {
  $("sliders").insertAdjacentHTML(
    "beforeend",
    "<label>" +
      name +
      '<output id="o' +
      i +
      '">0</output><input type="range" id="a' +
      i +
      '" value="0" min="-100" max="100"></label>',
  );
  $("a" + i).oninput = (e) => {
    $("o" + i).value = e.target.value;
    render();
  };
});
function zero() {
  adjustments.forEach((_, i) => {
    $("a" + i).value = 0;
    $("o" + i).value = 0;
  });
}
$("strength").oninput = render;
function done(msg) {
  stop();
  dirty = false;
  zero();
  updateBase();
  compare(50);
  busy(false);
  status(msg);
  document
    .querySelectorAll("[data-id]")
    .forEach((b) => b.setAttribute("aria-pressed", false));
}
function commit(c) {
  if (!base) return;
  past.push(base);
  if (
    past.length > Math.min(5, Math.floor(12000000 / (base.width * base.height)))
  )
    past.shift();
  future = [];
  base = copy(c);
  done("Edit applied. Choose another tool, undo or download.");
  compare(50);
}
$("apply").onclick = () => commit(after);
$("undo").onclick = () => {
  if (past.length) {
    future.push(base);
    base = past.pop();
    done("Undone.");
  }
};
$("redo").onclick = () => {
  if (future.length) {
    past.push(base);
    base = future.pop();
    done("Restored edit.");
  }
};
$("reset").onclick = () => {
  if (source) {
    past = [];
    future = [];
    base = copy(source);
    done("Original restored.");
    compare(50);
    $("strength").value = 85;
    $("power").textContent = "85%";
  }
};
for (const action of ["rotate", "flip"])
  $(action).onclick = () => {
    if (pending || !base) return;
    const rot = action === "rotate",
      c = rot
        ? canvas(after.height, after.width)
        : canvas(after.width, after.height),
      x = ctx(c);
    x.translate(c.width / 2, c.height / 2);
    if (rot) x.rotate(Math.PI / 2);
    else x.scale(-1, 1);
    x.drawImage(after, -after.width / 2, -after.height / 2);
    commit(c);
  };
function fitImage(img, w, h) {
  const f = Math.min(1, Math.sqrt(4000000 / (w * h)), 4096 / Math.max(w, h));
  let c = canvas(
    Math.max(1, Math.round(w * f)),
    Math.max(1, Math.round(h * f)),
  );
  ctx(c).drawImage(img, 0, 0, c.width, c.height);
  return c;
}
async function openFile(file) {
  if (!file) return;
  if (
    !/^image\/(jpeg|png|webp|gif)$/.test(file.type) ||
    file.size > 25 * 1024 ** 2
  ) {
    status("Choose a JPG, PNG, GIF or WebP file under 25 MB.");
    return;
  }
  const id = ++loadId;
  try {
    const img = await createImageBitmap(file);
    if (id === loadId) {
      const c = fitImage(img, img.width, img.height);
      start(c, file.name);
    }
    img.close();
  } catch {
    status("Could not read this image. Please choose a different file.");
  }
}
$("upload").onclick = () => $("file").click();
$("file").onchange = (e) => {
  openFile(e.target.files[0]);
  e.target.value = "";
};
window.ondragover = (e) => {
  e.preventDefault();
  document.body.classList.add("over");
};
window.ondragleave = () => document.body.classList.remove("over");
window.ondrop = (e) => {
  e.preventDefault();
  window.ondragleave();
  openFile(e.dataTransfer.files[0]);
};
window.onpaste = (e) => openFile(e.clipboardData.files[0]);
function dialog(title, html) {
  $("body").innerHTML = "<h2>" + title + "</h2>" + html;
  $("dialog").showModal();
}
$("close").onclick = () => $("dialog").close();
function release() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}
$("dialog").onclose = release;
window.addEventListener("pagehide", release);
$("camera").onclick = async () => {
  dialog(
    "Camera",
    '<video autoplay muted playsinline></video><button class="primary" id="snap" disabled>Capture photo</button>',
  );
  const video = document.querySelector("video");
  try {
    const live = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false,
    });
    if (!video.isConnected || !$("dialog").open) {
      live.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = live;
    video.srcObject = live;
    video.onloadeddata = () => {
      $("snap").disabled = false;
    };
    $("snap").onclick = () => {
      loadId++;
      start(fitImage(video, video.videoWidth, video.videoHeight), "Camera.jpg");
      $("dialog").close();
    };
  } catch {
    if (video.isConnected)
      $("body").innerHTML =
        "<h2>Camera unavailable</h2><p>Allow camera access in browser settings, or use Open photo instead.</p>";
  }
};
function encode(c, type) {
  return new Promise((ok, no) =>
    c.toBlob((b) => (b ? ok(b) : no(Error("Export failed"))), type, 0.94),
  );
}
async function output(share) {
  if (!base || pending) return;
  const mult = +$("scale").value,
    w = after.width * mult,
    h = after.height * mult;
  if (w * h > 16000000 || Math.max(w, h) > 8192) {
    status("Output exceeds 16 MP or 8192 px per side. Choose a smaller size.");
    return;
  }
  try {
    const c = canvas(w, h),
      x = ctx(c),
      type = "image/" + $("type").value.toLowerCase();
    if (type === "image/jpeg") {
      x.fillStyle = "white";
      x.fillRect(0, 0, w, h);
    }
    x.imageSmoothingQuality = "high";
    x.drawImage(after, 0, 0, w, h);
    const blob = await encode(c, type),
      ext = blob.type.split("/")[1],
      file = new File([blob], "PicShine-" + Date.now() + "." + ext, {
        type: blob.type,
      });
    if (share && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      status("Shared.");
      return;
    }
    let a = document.createElement("a");
    a.download = file.name;
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    status(
      (share
        ? "Sharing unavailable. Downloaded instead. "
        : "Download started · ") +
        w +
        " × " +
        h +
        " · " +
        ext.toUpperCase(),
    );
    historyItems.unshift(file);
    historyItems = historyItems.slice(0, 5);
    $("count").textContent = historyItems.length;
  } catch (e) {
    if (e.name !== "AbortError") status("Could not export. Try a smaller PNG.");
  }
}
$("download").onclick = () => output(false);
$("share").onclick = () => output(true);
$("recent").onclick = () => {
  dialog(
    "Recent downloads",
    "<p>Last five exports in this tab. Select an image to edit again.</p>",
  );
  historyItems.forEach((file) => {
    let b = document.createElement("button"),
      img = new Image();
    img.src = URL.createObjectURL(file);
    img.onload = () => URL.revokeObjectURL(img.src);
    b.className = "row";
    b.append(img, file.name);
    b.onclick = () => {
      openFile(file);
      $("dialog").close();
    };
    $("body").append(b);
  });
  if (historyItems.length) {
    let b = document.createElement("button");
    b.textContent = "Clear history";
    b.onclick = () => {
      historyItems = [];
      $("count").textContent = 0;
      $("body").replaceChildren();
      $("dialog").close();
    };
    $("body").append(b);
  } else $("body").append("No downloads yet.");
};
$("help").onclick = () =>
  dialog(
    "How it works",
    "<p>1. Open a photo or use the camera. Smart enhance runs automatically.</p><p>2. Drag the divider to compare. Each tool previews a new edit on your last applied image. Choose Apply edit to stack effects.</p><p>3. Download saves the full preview, regardless of the divider. PNG preserves transparent backgrounds. JPEG fills them with white.</p><p>Choose 2× or 4× to resize with high-quality interpolation. This cannot recreate missing details.</p>",
  );
$("privacy").onclick = () =>
  dialog(
    "Privacy & limits",
    "<p>This editor processes photos on your device. Files stay in this tab unless you download or share them. The sample photo is fetched from Unsplash. No user image is sent with that request.</p><p>Smart enhance uses a small neural network trained on synthetic edges. Other tools use local image processing. Colorize adds a palette, face focus follows your selection, and background removal works best with simple solid backdrops.</p><p>Photos above 4 MP or 4096 px per side are reduced for editing. GIFs use one frame. Exports are limited to 16 MP and 8192 px per side.</p>",
  );
async function sampleImage() {
  const c = canvas(1200, 900),
    x = ctx(c);
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.src =
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=1200&q=85";
    await Promise.race([
      img.decode(),
      new Promise((_, fail) => setTimeout(fail, 6000)),
    ]);
    const f = Math.max(c.width / img.width, c.height / img.height);
    x.filter = "brightness(84%) saturate(76%) blur(0.8px)";
    x.drawImage(
      img,
      0,
      (c.height - img.height * f) * 0.33,
      img.width * f,
      img.height * f,
    );
  } catch {
    const sky = x.createLinearGradient(0, 0, 0, 900);
    sky.addColorStop(0, "#625295");
    sky.addColorStop(0.53, "#ffa37b");
    sky.addColorStop(1, "#60689d");
    x.fillStyle = sky;
    x.fillRect(0, 0, 1200, 900);
    x.fillStyle = "#fff2bf";
    x.beginPath();
    x.arc(760, 352, 115, 0, 7);
    x.fill();
    for (let j = 0; j < 7; j++) {
      x.fillStyle = "hsl(" + (286 - 9 * j) + " 32% " + (55 - j * 6) + "%)";
      x.beginPath();
      x.moveTo(0, 900);
      for (let i = 0; i <= 1200; i++)
        x.lineTo(
          i,
          405 +
            j * 75 +
            82 * Math.sin(i / 168 + j * 4) +
            25 * Math.sin(i / 54 + j) +
            5 * Math.cos(i / 7),
        );
      x.lineTo(1200, 900);
      x.fill();
    }
  }
  if (!source) start(c, "Studio sample", true);
}
busy(true, "Loading sample…");
sampleImage();
