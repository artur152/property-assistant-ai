import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { LLMInput, LLMProvider } from "@/domain/llm-provider";

const MAX_TOKENS = 1024;
const TIMEOUT_MS = 30_000;
const MAX_RETRIES = 1;

export class AnthropicProvider implements LLMProvider {
  private readonly client: Anthropic;
  private readonly model: string;

  constructor(config: { apiKey: string; model: string }) {
    this.client = new Anthropic({
      apiKey: config.apiKey,
      timeout: TIMEOUT_MS,
      maxRetries: MAX_RETRIES,
    });
    this.model = config.model;
  }

  async generate({ system, user }: LLMInput): Promise<string> {
    const res = await this.client.messages.create({
      model: this.model,
      max_tokens: MAX_TOKENS,
      system,
      messages: [{ role: "user", content: user }],
    });
    const text = res.content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join("");
    if (!text) throw new Error("Anthropic response contained no text");
    return text;
  }
}
