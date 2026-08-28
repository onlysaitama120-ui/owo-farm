export interface AccountConfig {
  // Define per‑account command list, schedule, cooldowns, etc.
  commands: Array<{ name: string; enabled: boolean; cooldown?: number }>;
  schedule?: {
    intervalMs: number;
    randomDelayMs?: number;
  };
}
