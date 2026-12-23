import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getContractInfo,
  getContractWasmInfo,
  getContractEventsPage,
  getInvocationHistoryPage,
  getFullStorageEntriesPage,
} from "@/lib/soroban";
import {
  getIndexedContractsByWasmHash,
  getIndexedGaps,
  getIndexedWasmUpgrades,
  getIndexerCursor,
  isIndexerConfigured,
} from "@/lib/indexed-db";
import ContractOverview from "@/components/ContractOverview";
import ContractStorageView from "@/components/ContractStorageView";
import LiveInvocationHistory from "@/components/LiveInvocationHistory";
import InvokeTool from "@/components/InvokeTool";
import LiveEventLog from "@/components/LiveEventLog";
import CopyButton from "@/components/CopyButton";
import IndexerStatus from "@/components/IndexerStatus";
import IndexerGapsNotice from "@/components/IndexerGapsNotice";
import ContractsSharingWasm from "@/components/ContractsSharingWasm";
import {
  EVENT_PAGE_SIZE,
  INVOCATION_PAGE_SIZE,
  STORAGE_PAGE_SIZE,
  WASM_SHARE_LIST_LIMIT,
} from "@/lib/contract-lists";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const result = await getContractInfo(id);
  const info = result.status === "found" ? result.info : null;
  const title = `Contract ${id}`;
  const description = info
    ? `Contract ${id} on Stellar Soroban — executable: ${info.executable}.`
    : `Contract ${id} on Stellar Soroban.`;
  return {
    title,
    description,
    openGraph: { title, description },
    twitter: { title, description },
  };
}

export default async function ContractPage({ params }: Props) {
  const { id } = await params;
  const contractId = id;
  const contractResult = await getContractInfo(contractId);
  if (contractResult.status === "missing") notFound();
  const info = contractResult.status === "found" ? contractResult.info : null;
  const lookupUnavailable = contractResult.status === "unavailable";
  const [
    wasm,
    eventsPage,
    invocationsPage,
    fullStorage,
    historyGaps,
    indexerCursor,
    wasmUpgrades,
    wasmSiblings,
  ] = await Promise.all([
    info?.executable === "wasm"
      ? getContractWasmInfo(contractId, info)
      : Promise.resolve(null),
    getContractEventsPage(contractId, { limit: EVENT_PAGE_SIZE }),
    getInvocationHistoryPage(contractId, { limit: INVOCATION_PAGE_SIZE }),
    getFullStorageEntriesPage(contractId, { limit: STORAGE_PAGE_SIZE }),
    getIndexedGaps(),
    getIndexerCursor(),
    getIndexedWasmUpgrades(contractId),
    info?.wasmHash
      ? getIndexedContractsByWasmHash(info.wasmHash, contractId, WASM_SHARE_LIST_LIMIT)
      : Promise.resolve({ contracts: [], total: 0 }),
  ]);

  const rpcFallback = !isIndexerConfigured();

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Contract</h1>
      <div className="flex items-start gap-2 mb-8">
        <p className="text-prism-muted font-mono text-sm break-all">
          {contractId}
        </p>
        <CopyButton value={contractId} what="contract ID" />
      </div>

      <div className="grid grid-cols-1 gap-8">
        <section>
          <h2 className="text-lg font-semibold mb-3">Overview</h2>
          <ContractOverview
            info={info}
            wasm={wasm}
            lookupUnavailable={lookupUnavailable}
            contractId={contractId}
            wasmUpgrades={wasmUpgrades}
          />
        </section>

        <ContractsSharingWasm
          contracts={wasmSiblings.contracts}
          total={wasmSiblings.total}
        />

        {wasm && wasm.functions.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold mb-3">Invoke (simulate)</h2>
            <InvokeTool
              contractId={contractId}
              functions={wasm.functions}
              types={wasm.types}
              eventSpecs={wasm.events}
            />
          </section>
        )}

        <IndexerStatus cursor={indexerCursor} />

        <section>
          <ContractStorageView
            contractId={contractId}
            instanceStorage={info?.instanceStorage ?? []}
            fullStorage={fullStorage}
            types={wasm?.types}
          />
        </section>

        <IndexerGapsNotice gaps={historyGaps} />

        <section>
          <LiveInvocationHistory
            contractId={contractId}
            initialItems={invocationsPage.items}
            initialNextCursor={invocationsPage.nextCursor}
            initialError={invocationsPage.error}
            limit={INVOCATION_PAGE_SIZE}
            derivedFromEvents={rpcFallback}
            title="Recent Invocations"
          />
        </section>

        <section>
          <LiveEventLog
            contractId={contractId}
            initialEvents={eventsPage.items}
            initialNextCursor={eventsPage.nextCursor}
            initialError={eventsPage.error}
            limit={EVENT_PAGE_SIZE}
            rpcFallback={rpcFallback}
            specs={wasm?.events}
            title="Events"
          />
        </section>
      </div>
    </div>
  );
}
