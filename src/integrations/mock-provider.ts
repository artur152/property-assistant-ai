import type { LLMInput, LLMProvider } from "@/domain/llm-provider";

const MOCK_DESCRIPTION =
  "Bright and well-kept apartment in a quiet, central location, with a spacious living area and a modern kitchen. " +
  "Large windows fill the rooms with natural light, and the layout makes good use of every square metre. " +
  "Shops, public transport and green spaces are all within walking distance.";

/** Deterministic, no network. Ignores input. */
export class MockProvider implements LLMProvider {
  async generate(_input: LLMInput): Promise<string> {
    return MOCK_DESCRIPTION;
  }
}
