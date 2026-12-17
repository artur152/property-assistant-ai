import "server-only";
import type { LLMProvider } from "@/domain/llm-provider";
import { AnthropicProvider } from "@/integrations/anthropic-provider";
import { MockProvider } from "@/integrations/mock-provider";
import { ListingService } from "@/services/listing-service";

let provider: LLMProvider | undefined;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required when LLM_PROVIDER=anthropic`);
  }
  return value;
}

function createProvider(): LLMProvider {
  const name = process.env.LLM_PROVIDER || "mock";
  switch (name) {
    case "mock":
      return new MockProvider();
    case "anthropic":
      return new AnthropicProvider({
        apiKey: requireEnv("ANTHROPIC_API_KEY"),
        model: requireEnv("ANTHROPIC_MODEL"),
      });
    default:
      throw new Error(`Unknown LLM_PROVIDER "${name}" (expected "anthropic" or "mock")`);
  }
}

export function getLLMProvider(): LLMProvider {
  provider ??= createProvider();
  return provider;
}

let listingService: ListingService | undefined;

export function getListingService(): ListingService {
  listingService ??= new ListingService(getLLMProvider());
  return listingService;
}
