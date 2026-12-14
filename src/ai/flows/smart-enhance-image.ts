"use server";

import { ai, photo, generateImage } from "@/ai/genkit";
import { z } from "genkit";

const schema = z.object({ photoDataUri: photo });
export type SmartEnhanceImageInput = z.infer<typeof schema>;
export type SmartEnhanceImageOutput = { enhancedPhotoDataUri: string };

const flow = ai.defineFlow(
  {
    name: "smartEnhanceImageFlow",
    inputSchema: schema,
    outputSchema: z.object({ enhancedPhotoDataUri: z.string() }),
  },
  async (input) => ({
    enhancedPhotoDataUri: await generateImage(
      input.photoDataUri,
      "Restore this photo, reduce noise and improve fine detail and contrast.",
    ),
  }),
);

export async function smartEnhanceImage(
  input: SmartEnhanceImageInput,
): Promise<SmartEnhanceImageOutput> {
  return flow(input);
}
