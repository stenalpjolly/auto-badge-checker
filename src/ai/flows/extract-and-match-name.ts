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

const SuggestedMatchSchema = z.object({
  name: z.string(),
  confidence: z.number(),
});

const ExtractAndMatchNameOutputSchema = z.object({
  extractedName: z.string().describe('The name extracted from the ID badge.'),
  suggestedMatches: z
    .array(SuggestedMatchSchema)
    .describe('A list of suggested matching guest names from the list of expected guests, sorted by confidence.'),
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
    suggestedMatches: z.array(SuggestedMatchSchema).describe('A list of suggested matches sorted by confidence.'),
  }),
},
async (input) => {
    const { extractedName, expectedGuests } = input;

    if (!extractedName || expectedGuests.length === 0) {
      return {
        suggestedMatches: [],
      };
    }

    const matches = expectedGuests.map(guest => ({
        name: guest,
        confidence: similarity(extractedName, guest)
    }));

    // Sort by confidence in descending order
    matches.sort((a, b) => b.confidence - a.confidence);

    return {
      suggestedMatches: matches.filter(m => m.confidence > 0.1), // Return matches with some level of confidence
    };
  }
);

// Simple similarity function (can be replaced with a more sophisticated one)
function similarity(s1: string, s2: string): number {
  let longer = s1;
  let shorter = s2;
  if (s1.length < s2.length) {
    longer = s2;
    shorter = s1;
  }
  const longerLength = longer.length;
  if (longerLength === 0) {
    return 1.0;
  }
  return (longerLength - editDistance(longer, shorter)) / parseFloat(longerLength.toString());
}

function editDistance(s1: string, s2: string): number {
  s1 = s1.toLowerCase();
  s2 = s2.toLowerCase();

  const costs = [];
  for (let i = 0; i <= s1.length; i++) {
    let lastValue = i;
    for (let j = 0; j <= s2.length; j++) {
      if (i === 0) {
        costs[j] = j;
      } else {
        if (j > 0) {
          let newValue = costs[j - 1];
          if (s1.charAt(i - 1) !== s2.charAt(j - 1))
            newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
          costs[j - 1] = lastValue;
          lastValue = newValue;
        }
      }
    }
    if (i > 0) costs[s2.length] = lastValue;
  }
  return costs[s2.length];
}

const extractAndMatchNameFlow = ai.defineFlow(
  {
    name: 'extractAndMatchNameFlow',
    inputSchema: ExtractAndMatchNameInputSchema,
    outputSchema: ExtractAndMatchNameOutputSchema,
  },
  async input => {
    const {output: {extractedName}} = await extractNamePrompt(input);
    const {suggestedMatches} = await matchNameTool({
      extractedName: extractedName!,
      expectedGuests: input.expectedGuests,
    });

    return {
      extractedName: extractedName!,
      suggestedMatches: suggestedMatches || [],
    };
  }
);
