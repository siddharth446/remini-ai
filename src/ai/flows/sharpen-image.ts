"use server";

import { ai, photo, generateImage } from "@/ai/genkit";
import { z } from "genkit";

const schema = z.object({ photoDataUri: photo });
export type SharpenImageInput = z.infer<typeof schema>;
export type SharpenImageOutput = { enhancedPhotoDataUri: string };

const flow = ai.defineFlow(
  {
    name: "sharpenImageFlow",
    inputSchema: schema,
    outputSchema: z.object({ enhancedPhotoDataUri: z.string() }),
  },
  async (input) => ({
    enhancedPhotoDataUri: await generateImage(
      input.photoDataUri,
      "Sharpen existing edges and restore clarity without halos.",
    ),
  }),
);

export async function sharpenImage(
  input: SharpenImageInput,
): Promise<SharpenImageOutput> {
  return flow(input);
}
