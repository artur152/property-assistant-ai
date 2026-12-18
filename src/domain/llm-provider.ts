export interface LLMInput {
  /** Style guide: static, cacheable. */
  system: string;
  /** Validated unit facts. */
  user: string;
}

export interface LLMProvider {
  generate(input: LLMInput): Promise<string>;
}
