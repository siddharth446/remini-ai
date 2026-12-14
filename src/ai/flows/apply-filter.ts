"use server";

import { ai, photo, generateImage } from "@/ai/genkit";
import { z } from "genkit";

const schema = z.object({
  photoDataUri: photo,
  filterName: z.string().min(1).max(60),
});
export type ApplyFilterInput = z.infer<typeof schema>;
export type ApplyFilterOutput = { filteredPhotoDataUri: string };

const flow = ai.defineFlow(
  {
    name: "applyFilterFlow",
    inputSchema: schema,
    outputSchema: z.object({ filteredPhotoDataUri: z.string() }),
  },
  async (input) => ({
    filteredPhotoDataUri: await generateImage(
      input.photoDataUri,
      "Apply the following photographic style to the supplied photo. Keep the composition." +
        " " +
        input.filterName,
    ),
  }),
);

export async function applyFilter(
  input: ApplyFilterInput,
): Promise<ApplyFilterOutput> {
  return flow(input);
}
