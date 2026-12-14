"use server";

import { ai, photo, generateImage } from "@/ai/genkit";
import { z } from "genkit";

const schema = z.object({
  photoDataUri: photo,
  enhancementStyle: z.string().max(60),
});
export type FocusEnhanceFaceInput = z.infer<typeof schema>;
export type FocusEnhanceFaceOutput = { enhancedPhotoDataUri: string };

const flow = ai.defineFlow(
  {
    name: "focusEnhanceFaceFlow",
    inputSchema: schema,
    outputSchema: z.object({ enhancedPhotoDataUri: z.string() }),
  },
  async (input) => ({
    enhancedPhotoDataUri: await generateImage(
      input.photoDataUri,
      "Focus on improving the clarity of faces and natural skin texture." +
        " " +
        input.enhancementStyle,
    ),
  }),
);

export async function focusEnhanceFace(
  input: FocusEnhanceFaceInput,
): Promise<FocusEnhanceFaceOutput> {
  return flow(input);
}
