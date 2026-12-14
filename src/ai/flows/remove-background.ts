"use server";

import { ai, photo, generateImage } from "@/ai/genkit";
import { z } from "genkit";

const schema = z.object({ photoDataUri: photo });
export type RemoveBackgroundInput = z.infer<typeof schema>;
export type RemoveBackgroundOutput = { enhancedPhotoDataUri: string };

const flow = ai.defineFlow(
  {
    name: "removeBackgroundFlow",
    inputSchema: schema,
    outputSchema: z.object({ enhancedPhotoDataUri: z.string() }),
  },
  async (input) => ({
    enhancedPhotoDataUri: await generateImage(
      input.photoDataUri,
      "Isolate the foreground, remove the background and return a transparent PNG if possible.",
    ),
  }),
);

export async function removeBackground(
  input: RemoveBackgroundInput,
): Promise<RemoveBackgroundOutput> {
  return flow(input);
}
