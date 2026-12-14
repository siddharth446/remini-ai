/** Offline contract check for all server flows. Never contacts Google. */
import assert from "node:assert/strict";
import { applyFilter } from "../src/ai/flows/apply-filter";
import { smartEnhanceImage } from "../src/ai/flows/smart-enhance-image";
import { focusEnhanceFace } from "../src/ai/flows/focus-enhance-face";
import { colorizeImage } from "../src/ai/flows/colorize-image";
import { removeBackground } from "../src/ai/flows/remove-background";
import { removeScratches } from "../src/ai/flows/remove-scratches";
import { sharpenImage } from "../src/ai/flows/sharpen-image";

async function test() {
  const input = { photoDataUri: "data:image/png;base64,iVBORw0KGgo=" };
  const prev = globalThis.fetch;
  process.env.GOOGLE_API_KEY = "mock";
  process.env.PICSHINE_IMAGE_MODEL = "mock-model";
  let calls = 0;
  globalThis.fetch = async (url, opts) => {
    calls++;
    assert.equal(
      String(url),
      "https://generativelanguage.googleapis.com/v1beta/models/mock-model:generateContent",
    );
    const body = JSON.parse(String(opts?.body));
    const [image, task] = body.contents[0].parts;
    assert.equal(image.inlineData.mimeType, "image/png");
    assert.ok(task.text);
    return Response.json({
      candidates: [{ content: { parts: [{ text: "test" }, image] } }],
    });
  };
  try {
    for (const action of [
      smartEnhanceImage,
      colorizeImage,
      removeBackground,
      removeScratches,
      sharpenImage,
    ]) {
      assert.equal(
        (await action(input)).enhancedPhotoDataUri,
        input.photoDataUri,
      );
    }
    assert.equal(
      (await focusEnhanceFace({ ...input, enhancementStyle: "natural" }))
        .enhancedPhotoDataUri,
      input.photoDataUri,
    );
    assert.equal(
      (await applyFilter({ ...input, filterName: "Noir" }))
        .filteredPhotoDataUri,
      input.photoDataUri,
    );
    await assert.rejects(smartEnhanceImage({ photoDataUri: "invalid" }));
    assert.equal(calls, 7);
    console.log("Seven mock responses and invalid input passed");
  } finally {
    globalThis.fetch = prev;
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
