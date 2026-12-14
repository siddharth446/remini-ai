importScripts("model.js");
// Predict the luminance residual from local contrast, using the small offline MLP.
function correct(x, y, z, w) {
  const [M, b, V, c] = weights;
  let sum = c[0];
  for (let j = 0; j < M.length; j++) {
    const row = M[j];
    sum +=
      Math.max(
        0,
        b[j] + (row[0] * x + row[1] * y + row[2] * z + row[3] * w) / 51,
      ) * V[j];
  }
  return Math.min(39, Math.max(-39, sum * 51));
}
function cutout(d, w, h, tolerance) {
  const n = w * h,
    seen = new Uint8Array(n),
    queue = new Int32Array(n);
  let head = 0,
    tail = 0;
  // Only remove colors connected to a border. Sample local edge swatches.
  const samples = [];
  for (let k = 0; k < 6; k++) {
    const x = Math.floor(((w - 1) * k) / 5),
      y = Math.floor(((h - 1) * k) / 5);
    for (const i of [x, x + (h - 1) * w, y * w, y * w + w - 1])
      if (d[i * 4 + 3] > 200) samples.push(i * 4);
  }
  function add(p) {
    if (seen[p]) return;
    seen[p] = 1;
    const i = p * 4;
    if (d[i + 3] === 0) {
      queue[tail++] = p;
      return;
    }
    for (const j of samples) {
      const r = d[i] - d[j],
        g = d[i + 1] - d[j + 1],
        b = d[i + 2] - d[j + 2];
      if (r * r + g * g + b * b < tolerance * tolerance) {
        queue[tail++] = p;
        return;
      }
    }
  }
  for (let x = 0; x < w; x++) {
    add(x);
    add(n - w + x);
  }
  for (let y = 0; y < h; y++) {
    add(y * w);
    add(y * w + w - 1);
  }
  while (head < tail) {
    const p = queue[head++];
    d[p * 4 + 3] = 0;
    if (p % w) add(p - 1);
    if (p % w < w - 1) add(p + 1);
    if (p >= w) add(p - w);
    if (p < n - w) add(p + w);
  }
}
function processImage(image, id, strength, point) {
  const { data: d, width: w, height: h } = image;
  if (id === 5) {
    if (strength) cutout(d, w, h, 5 + strength * 80);
    return image;
  }
  const src = d.slice(),
    n = w * h,
    lum = new Float32Array(n);
  let avg = 0;
  for (let p = 0; p < n; p++) {
    let k = p * 4;
    avg += lum[p] = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
  }
  avg /= n;

  const pos = (x, y) =>
    Math.max(0, Math.min(w - 1, x)) + Math.max(0, Math.min(h - 1, y)) * w;
  for (let p = 0; p < n; p++) {
    const x = p % w,
      y = Math.floor(p / w),
      i = p * 4,
      L = lum[p],
      u = x / w,
      v = y / h;
    let r = src[i],
      g = src[i + 1],
      b = src[i + 2],
      R = r,
      G = g,
      B = b;
    let near = L,
      wide = L,
      low = L,
      high = L,
      edge = 0;
    const noise =
      ((Math.imul(p, 1597334677) ^ Math.imul(p + 45, 3812015801)) >>> 0) /
        4294967296 -
      0.5;
    if ([0, 2, 3, 4, 11, 12, 13, 14, 16, 17, 23, 26, 27].includes(id)) {
      let s = 0,
        a = 0;
      const rad = id === 0 || id === 2 ? 2 : 1;
      for (let dy = -rad; dy <= rad; dy++)
        for (let dx = -rad; dx <= rad; dx++) {
          let l = lum[pos(x + dx, y + dy)];
          a += l;
          if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
            s += l;
            low = Math.min(low, l);
            high = Math.max(high, l);
          }
        }
      near = s / 9;
      wide = a / 25;
      edge = high - low;
    }
    let k = 0,
      j = 0,
      m = 0;
    switch (id) {
      case 0:
        k =
          correct(L - near, L - wide, high - L, L - low) +
          (L - 122) * 0.11 +
          Math.min(30, Math.max(-14, (130 - avg) * 0.31));
        R = r + k + (r - L) * 0.16;
        G = g + k + (g - L) * 0.16;
        B = b + k + (b - L) * 0.16;
        break;
      case 1: // Gradient map, not a claim of historical color recovery.
        k = Math.sin((Math.PI * L) / 255);
        R = L + 34 * k;
        G = L + 3 * k;
        B = L + (L < 90 ? 26 - L * 0.35 : -28) * k;
        break;
      case 2:
        for (const [dx, dy] of [
          [2, 0],
          [0, 2],
          [2, 2],
          [2, -2],
        ]) {
          j = pos(x + dx, y + dy);
          m = pos(x - dx, y - dy);
          if (
            Math.abs(lum[j] - lum[m]) < 21 &&
            Math.abs(L - (lum[j] + lum[m]) / 2) > 42 &&
            Math.abs(L - wide) > 20
          ) {
            R = (src[j * 4] + src[m * 4]) / 2;
            G = (src[j * 4 + 1] + src[m * 4 + 1]) / 2;
            B = (src[j * 4 + 2] + src[m * 4 + 2]) / 2;
            break;
          }
        }
        break;
      case 3:
        k =
          Math.exp(-((u - point[0]) ** 2 * 19 + (v - point[1]) ** 2 * 12)) *
          (9 + (L - near) * 1.8 + (L - 120) * 0.1);
        R += k;
        G += k;
        B += k;
        break;
      case 4:
        k = (L - near) * 2.1;
        R += k;
        G += k;
        B += k;
        break;
      case 6:
        R = 34 + r * 0.87 + noise * 22;
        G = 24 + g * 0.84 + noise * 22;
        B = 28 + b * 0.69 + noise * 22;
        break;
      case 7:
        k = (1 - v) * 23;
        R = r * 1.15 + k + 6;
        G = g * 1.04 + k * 0.6;
        B = b * 0.83;
        break;
      case 8:
        R = G = B = (L - 128) * 1.48 + 122;
        break;
      case 9:
        R = 1.34 * g;
        G = g * 0.9 + r * 0.24;
        B = r * 0.6 + g * 0.4;
        break;
      case 10:
        R = (L * L) / 255;
        G = 35 + L * 0.87;
        B = 82 + L * 0.68;
        break;
      case 11:
        k = near - L + 22 - edge * 0.24;
        R = r * 0.94 + k;
        G = g * 0.94 + k;
        B = b * 0.94 + k;
        break;
      case 12:
        j = pos(x + Math.round(noise * 6), y + Math.round(noise * 3)) * 4;
        R = Math.round(src[j] / 32) * 32;
        G = Math.round(src[j + 1] / 32) * 32;
        B = Math.round(src[j + 2] / 32) * 32;
        break;
      case 13:
        R = G = B = 252 - edge * 1.72 - (255 - L) * 0.09;
        break;
      case 14:
        R = G = B = L * 0.76 + 40 - edge * 1.45 + noise * 36;
        break;
      case 15:
        [R, G, B] =
          L < 62
            ? [29, 14, 60]
            : L < 120
              ? [227, 36, 101]
              : L < 180
                ? [251, 175, 20]
                : [100, 239, 226];
        break;
      case 16:
        j = pos(x + Math.round(noise * 11), y + Math.round(noise * 9)) * 4;
        R = src[j] * 1.15 + 5;
        G = src[j + 1] * 1.06;
        B = src[j + 2] * 1.12;
        break;
      case 17:
        R = r * 0.82 + edge * 2;
        G = g * 0.56 + edge;
        B = b * 1.18 + edge * 2 + 32;
        break;
      case 18:
        k = (u + v) * 13 + L * 0.02;
        R = L + 65 * Math.sin(k);
        G = L + 62 * Math.sin(k + 2);
        B = L + 70 * Math.sin(k + 4) + 20;
        break;
      case 19:
        k = Math.round(Math.sin(Math.floor(y / 16) * 98) * w * 0.024);
        R = src[pos(x + k, y) * 4];
        B = src[pos(x - k, y) * 4 + 2];
        break;
      case 20:
        j = pos(w - 1 - x, y) * 4;
        R = r * 0.62 + src[j] * 0.49;
        G = g * 0.62 + src[j + 1] * 0.49;
        B = b * 0.62 + src[j + 2] * 0.49;
        break;
      case 21:
      case 22:
      case 24: {
        let s = Math.max(3, Math.round(w / (id === 24 ? 66 : 35))),
          a = x % s,
          c = y % s;
        j =
          pos(
            x - a + Math.floor(s * (id === 21 && a > c ? 0.8 : 0.38)),
            y - c + Math.floor(s * 0.5),
          ) * 4;
        k =
          id === 22
            ? a === 0 || c === 0
              ? 0.14
              : 1.15
            : id === 21
              ? a > c
                ? 1.2
                : 0.88
              : 1;
        R = src[j] * k;
        G = src[j + 1] * k;
        B = src[j + 2] * k;
        break;
      }
      case 23:
        k = edge > 69 ? 0.12 : 1;
        R = Math.round(r / 51) * 51 * k;
        G = Math.round(g / 51) * 51 * k;
        B = Math.round(b / 51) * 51 * k;
        break;
      case 25:
        k = 1.21 - ((u - 0.5) ** 2 + (v - 0.5) ** 2) * 1.8;
        R = r * k + 9;
        G = g * k;
        B = b * k + 25;
        break;
      case 26:
        R = r * 0.75 + near * 0.35 + 32;
        G = g * 0.75 + near * 0.32;
        B = b * 0.75 + near * 0.36 + 30;
        break;
      case 27:
        R = r * 0.54 + near * 0.31 + 47;
        G = g * 0.54 + near * 0.31 + 40;
        B = b * 0.54 + near * 0.31 + 50;
        break;
    }
    d[i] = r + (R - r) * strength;
    d[i + 1] = g + (G - g) * strength;
    d[i + 2] = b + (B - b) * strength;
  }
  return image;
}
onmessage = ({ data: { image, id, strength, point, seq } }) => {
  const result = processImage(image, id, strength, point);
  postMessage({ result, seq }, [result.data.buffer]);
};
