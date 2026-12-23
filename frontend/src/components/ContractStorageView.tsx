import EmptyState from "./EmptyState";
import ExpandableValue from "./ExpandableValue";
import FullStorageTable from "./FullStorageTable";
import SectionHeader from "./SectionHeader";
import StorageLookup from "./StorageLookup";
import type { ContractTypeDef, StorageEntry } from "@/types";

interface Props {
  contractId: string;
  instanceStorage: StorageEntry[];
  /** The first page of full indexed storage, present when an indexer is configured. */
  fullStorage?: { entries: StorageEntry[]; nextCursor: string | null };
  types?: ContractTypeDef[];
}

export default function ContractStorageView({
  contractId,
  instanceStorage,
  fullStorage,
  types,
}: Props) {
  const hasFullStorage = fullStorage !== undefined && fullStorage.entries.length > 0;

  return (
    <div>
      {hasFullStorage ? (
        <FullStorageTable
          contractId={contractId}
          initialEntries={fullStorage.entries}
          initialNextCursor={fullStorage.nextCursor}
        />
      ) : (
        <>
          <SectionHeader title="Storage" count={instanceStorage.length} />
          {instanceStorage.length === 0 ? (
            <EmptyState>
              No instance storage entries found for this contract.
            </EmptyState>
          ) : (
            <div className="rounded-xl border border-prism-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-prism-surface border-b border-prism-border">
                  <tr>
                    <th className="text-left px-4 py-3 text-prism-muted font-medium">
                      Key
                    </th>
                    <th className="text-left px-4 py-3 text-prism-muted font-medium">
                      Value
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {instanceStorage.map((e, i) => (
                    <tr key={i} className="border-b border-prism-border last:border-0">
                      <td className="px-4 py-3 font-mono text-xs">{e.key}</td>
                      <td className="px-4 py-3 font-mono text-xs text-prism-muted">
                        <ExpandableValue value={e.value} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      <StorageLookup contractId={contractId} types={types} />
    </div>
  );
}
