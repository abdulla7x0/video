import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import {
  produceVideoWorkflow,
  regenerateSceneWorkflow,
} from "@/lib/inngest/functions/produce-video";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [produceVideoWorkflow, regenerateSceneWorkflow],
});
