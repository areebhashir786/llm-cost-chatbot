import { ChatApp } from "@/components/chat/ChatApp";
import { MODELS, PROVIDERS } from "@/lib/catalog/models";
import type { ModelOption } from "@/lib/chat/types";
import type { ProviderId } from "@/lib/cost/types";
import { sampleConversation } from "@/lib/fixtures/chat";
import { getSnapshotPricing, SNAPSHOT_VERIFIED_ON } from "@/lib/pricing/get-pricing";

// Picker prices come from the bundled snapshot. Each reply is billed with the
// current price on the server (database when configured), shown in its breakdown.
const models: ModelOption[] = MODELS.flatMap((m) => {
  const pricing = getSnapshotPricing(m.id);
  return pricing
    ? [{ id: m.id, provider: m.provider, providerName: PROVIDERS[m.provider].name, displayName: m.displayName, contextWindow: m.contextWindow, pricing }]
    : [];
});

const providers = (Object.keys(PROVIDERS) as ProviderId[]).map((id) => ({ id, ...PROVIDERS[id] }));

const demoConversation = {
  id: "00000000-0000-4000-8000-000000000000",
  title: "Demo: processes vs threads",
  modelId: "gpt-5.4-mini",
  messages: sampleConversation,
  updatedAt: 0,
};

export default function Home() {
  return (
    <ChatApp
      models={models}
      providers={providers}
      pricesVerifiedOn={SNAPSHOT_VERIFIED_ON}
      demoConversation={demoConversation}
    />
  );
}
