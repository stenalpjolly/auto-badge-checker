'use server';

/**
 * @fileOverview Suggests the most likely matching name from a guest list based on real-time name extraction.
 *
 * - suggestLikelyMatch - A function that suggests the most likely matching name.
 * - SuggestLikelyMatchInput - The input type for the suggestLikelyMatch function.
 * - SuggestLikelyMatchOutput - The return type for the suggestLikelyMatch function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestLikelyMatchInputSchema = z.object({
  extractedName: z.string().describe('The name extracted from the ID badge.'),
  guestList: z.array(z.string()).describe('A list of expected guest names.'),
});
export type SuggestLikelyMatchInput = z.infer<typeof SuggestLikelyMatchInputSchema>;

const SuggestLikelyMatchOutputSchema = z.object({
  likelyMatch: z
    .string()
    .nullable()
    .describe('The most likely matching name from the guest list, or null if no good match is found.'),
  confidence: z
    .number()
    .nullable()
    .describe('The confidence level of the likely match (0-1), or null if no match is found.'),
});
export type SuggestLikelyMatchOutput = z.infer<typeof SuggestLikelyMatchOutputSchema>;

export async function suggestLikelyMatch(input: SuggestLikelyMatchInput): Promise<SuggestLikelyMatchOutput> {
  return suggestLikelyMatchFlow(input);
}

const suggestLikelyMatchPrompt = ai.definePrompt({
  name: 'suggestLikelyMatchPrompt',
  input: {schema: SuggestLikelyMatchInputSchema},
  output: {schema: SuggestLikelyMatchOutputSchema},
  prompt: `You are an AI assistant helping a registration desk volunteer quickly identify attendees.

The volunteer provides you with a name extracted from an ID badge and a list of expected guests.

Your task is to find the most likely matching name from the guest list. If no name is a strong match, return null for the likelyMatch.

Consider names to be a match even if the extracted name is partial, or contains slight misspellings.

Extracted Name: {{{extractedName}}}
Guest List: {{#each guestList}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}

Return a JSON object containing the likelyMatch and a confidence score between 0 and 1. Return null for the likelyMatch if no good match is found.
`,
});

const suggestLikelyMatchFlow = ai.defineFlow(
  {
    name: 'suggestLikelyMatchFlow',
    inputSchema: SuggestLikelyMatchInputSchema,
    outputSchema: SuggestLikelyMatchOutputSchema,
  },
  async input => {
    const {output} = await suggestLikelyMatchPrompt(input);
    return output!;
  }
);
