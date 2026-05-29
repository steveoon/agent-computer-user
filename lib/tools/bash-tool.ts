import { tool } from "ai";
import { z } from "zod";

/**
 * Local bash tool for HITL execution.
 *
 * No execute function is provided here. The model emits a tool call, the UI asks
 * the user for confirmation, and the confirmed command is run by
 * executeBashCommandLocally() in the chat route.
 */
export const bashTool = () =>
  tool({
    description:
      "Execute bash commands on the local system. Requires user confirmation before execution.",
    inputSchema: z.object({
      command: z.string().describe("The bash command to execute"),
      description: z
        .string()
        .max(50)
        .describe(
          "Brief description of what this command does (max 50 chars, e.g. '启动Chrome远程调试')"
        ),
    }),
    outputSchema: z.string().describe("The command output or error message"),
  });
