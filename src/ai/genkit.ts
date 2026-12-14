import { genkit, z } from "genkit";

export const ai = genkit({ plugins: [] });
export const photo = z
  .string()
  .max(8_400_000)
  .regex(/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+={0,2}$/);

// Cloud editing is opt-in. Never forward user-supplied URLs or log image data.
export async function generateImage(uri: string, instruction: string) {
  const key = process.env.GOOGLE_API_KEY;
  const model = process.env.PICSHINE_IMAGE_MODEL;
  if (!key || !model || !/^[\w.-]+$/.test(model))
    throw new Error("Cloud mode is unavailable.");
  const [header, data] = photo.parse(uri).split(",");
  const mimeType = header.slice(5, -7);
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" +
      model +
      ":generateContent",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      cache: "no-store",
      signal: AbortSignal.timeout(90000),
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { mimeType, data } },
              {
                text:
                  instruction +
                  " Preserve identities and framing. Return the edited image without captions.",
              },
            ],
          },
        ],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
      }),
    },
  );
  if (!response.ok)
    throw new Error("Image processing unavailable. Try local editing.");
  const result = await response.json();
  for (const part of result.candidates?.[0]?.content?.parts ?? []) {
    const image = part.inlineData;
    if (image?.data && /^image\/(png|jpeg|webp)$/.test(image.mimeType))
      return "data:" + image.mimeType + ";base64," + image.data;
  }
  throw new Error("No image returned. Try a different photo.");
}
