import { createServerFn } from "@tanstack/react-start";
import { generateText, Output } from "ai";
import { z } from "zod";

const InputSchema = z.object({ word: z.string().min(1).max(40) });

const OutputSchema = z.object({
  meaning: z.string(),
  chunks: z.array(z.string()).min(1).max(8),
  sentence: z.string(),
});

export const enrichWord = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => InputSchema.parse(data))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
    const gateway = createLovableAiGatewayProvider(key);

    const { experimental_output } = await generateText({
      model: gateway("google/gemini-3-flash-preview"),
      experimental_output: Output.object({ schema: OutputSchema }),
      prompt: `For the English word "${data.word}", return:
- "meaning": a short, plain-English definition (max 12 words).
- "chunks": the word broken into 2-5 memorable spelling chunks, e.g. ["en","vir","on","ment"]. Use the actual letters of the word in order so concatenating chunks reproduces the word.
- "sentence": one short example sentence (max 14 words) that uses the word naturally.

Word: ${data.word}`,
    });

    return experimental_output;
  });
