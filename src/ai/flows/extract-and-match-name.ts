'use server';

/**
 * @fileOverview Extracts the name from an image of a badge and matches it against a list of expected guests.
 *
 * - extractAndMatchName - A function that handles the name extraction and matching process.
 * - ExtractAndMatchNameInput - The input type for the extractAndMatchName function.
 * - ExtractAndMatchNameOutput - The return type for the extractAndMatchName function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractAndMatchNameInputSchema = z.object({
  badgeImageDataUri: z
    .string()
    .describe(
      'A photo of the ID badge, as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' 
    ),
  expectedGuests: z
    .array(z.string())
    .describe('A list of expected guest names.'),
});
export type ExtractAndMatchNameInput = z.infer<typeof ExtractAndMatchNameInputSchema>;

const ExtractAndMatchNameOutputSchema = z.object({
  extractedName: z.string().describe('The name extracted from the ID badge.'),
  matchedGuest: z
    .string()
    .nullable()
    .describe('The closest matching guest name from the list of expected guests, or null if no match is found.'),
  confidence: z
    .number()
    .nullable()
    .describe('The confidence level of the match (0-1), or null if no match is found.'),
});
export type ExtractAndMatchNameOutput = z.infer<typeof ExtractAndMatchNameOutputSchema>;

export async function extractAndMatchName(input: ExtractAndMatchNameInput): Promise<ExtractAndMatchNameOutput> {
  return extractAndMatchNameFlow(input);
}

const extractNamePrompt = ai.definePrompt({
  name: 'extractNamePrompt',
  input: {schema: ExtractAndMatchNameInputSchema},
  output: {schema: z.object({extractedName: z.string()})},
  prompt: `You are an expert at extracting names from images of ID badges using OCR.

  Extract the name from the following image. Return ONLY the extracted name.

  Image: {{media url=badgeImageDataUri}}
  `,
});

const matchNameTool = ai.defineTool({
  name: 'matchName',
  description: 'Matches a name against a list of expected guests and returns the closest match.',
  inputSchema: z.object({
    extractedName: z.string().describe('The name extracted from the ID badge.'),
    expectedGuests: z.array(z.string()).describe('A list of expected guest names.'),
  }),
  outputSchema: z.object({
    matchedGuest: z.string().nullable().describe('The closest matching guest name from the list of expected guests, or null if no match is found.'),
    confidence: z.number().nullable().describe('The confidence level of the match (0-1), or null if no match is found.'),
  }),
},
async (input) => {
    const { extractedName, expectedGuests } = input;

    if (!extractedName || expectedGuests.length === 0) {
      return {
        matchedGuest: null,
        confidence: null,
      };
    }

    let bestMatch = null;
    let bestConfidence = 0;

    for (const guest of expectedGuests) {
      const confidence = similarity(extractedName, guest);
      if (confidence > bestConfidence) {
        bestConfidence = confidence;
        bestMatch = guest;
      }
    }

    return {
      matchedGuest: bestMatch,
      confidence: bestConfidence,
    };
  }
);

// Simple similarity function (can be replaced with a more sophisticated one)
function similarity(s1: string, s2: string): number {
  s1 = s1.toLowerCase();
  s2 = s2.toLowerCase();

  let matches = 0;
  for (let i = 0; i < Math.min(s1.length, s2.length); i++) {
    if (s1[i] === s2[i]) {
      matches++;
    }
  }
  return matches / Math.max(s1.length, s2.length);
}

const extractAndMatchNameFlow = ai.defineFlow(
  {
    name: 'extractAndMatchNameFlow',
    inputSchema: ExtractAndMatchNameInputSchema,
    outputSchema: ExtractAndMatchNameOutputSchema,
  },
  async input => {
    const {output: {extractedName}} = await extractNamePrompt(input);
    const {matchedGuest, confidence} = await matchNameTool({
      extractedName: extractedName!,
      expectedGuests: input.expectedGuests,
    });

    return {
      extractedName: extractedName!,
      matchedGuest,
      confidence,
    };
  }
);
