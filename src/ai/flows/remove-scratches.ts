"use server";

import { ai, photo, generateImage } from "@/ai/genkit";
import { z } from "genkit";

const schema = z.object({ photoDataUri: photo });
export type RemoveScratchesInput = z.infer<typeof schema>;
export type RemoveScratchesOutput = { enhancedPhotoDataUri: string };

const flow = ai.defineFlow(
  {
    name: "removeScratchesFlow",
    inputSchema: schema,
    outputSchema: z.object({ enhancedPhotoDataUri: z.string() }),
  },
  async (input) => ({
    enhancedPhotoDataUri: await generateImage(
      input.photoDataUri,
      "Repair scratches, dust and cracks without changing the original details.",
    ),
  }),
);

export async function removeScratches(
  input: RemoveScratchesInput,
): Promise<RemoveScratchesOutput> {
  return flow(input);
}
