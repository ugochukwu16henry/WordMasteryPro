import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const InputSchema = z.object({ word: z.string().min(1).max(40) });

export const enrichWord = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => InputSchema.parse(data))
  .handler(async ({ data }) => {
    const { lookupWord } = await import("./word-dictionary.server");
    return lookupWord(data.word);
  });
