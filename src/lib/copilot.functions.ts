import { createServerFn } from "@tanstack/react-start";

import { copilotInputSchema } from "./copilot";
import { answerQuestion } from "./copilot.server";

/** The app's single server function (owner-approved exception): stateless, no storage, no logging of questions. */
export const askCopilot = createServerFn({ method: "POST" })
  .inputValidator((data) => copilotInputSchema.parse(data))
  .handler(({ data }) => answerQuestion(data));
