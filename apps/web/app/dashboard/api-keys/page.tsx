import { ApiKeysManager } from "@/components/settings/api-keys-manager";

export const metadata = {
  title: "API Keys — AI Video Studio",
  description: "Connect your own AI provider API keys and start with the most free tier options.",
};

export default function ApiKeysPage() {
  return <ApiKeysManager />;
}
