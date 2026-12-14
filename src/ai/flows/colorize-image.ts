"use server";

import { ai, photo, generateImage } from "@/ai/genkit";
import { z } from "genkit";

const schema = z.object({ photoDataUri: photo });
export type ColorizeImageInput = z.infer<typeof schema>;
export type ColorizeImageOutput = { enhancedPhotoDataUri: string };

const flow = ai.defineFlow(
  {
    name: "colorizeImageFlow",
    inputSchema: schema,
    outputSchema: z.object({ enhancedPhotoDataUri: z.string() }),
  },
  async (input) => ({
    enhancedPhotoDataUri: await generateImage(
      input.photoDataUri,
      "Colorize this photo with realistic, contextually plausible colors.",
    ),
  }),
);

export async function colorizeImage(
  input: ColorizeImageInput,
): Promise<ColorizeImageOutput> {
  return flow(input);
}
