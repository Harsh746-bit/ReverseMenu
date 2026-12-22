import { Link } from "react-router-dom";
import { Bookmark } from "lucide-react";
import { Button, EmptyState } from "@/components";
import { DemandCard } from "@/restaurant/components/DemandCard";
import type { AnonymizedDemandCluster } from "@/restaurant/types";

export function SavedDemandsPage({
  demands,
  maxCapacity,
  isSaved,
  onToggleSave,
  onViewDetails,
  onCreateOffer,
}: {
  demands: AnonymizedDemandCluster[];
  maxCapacity: number;
  isSaved: (id: number) => boolean;
  onToggleSave: (id: number) => void;
  onViewDetails: (demand: AnonymizedDemandCluster) => void;
  onCreateOffer: (demand: AnonymizedDemandCluster) => void;
}) {
  const savedDemands = demands.filter((d) => isSaved(d.demand_cluster_id));

  if (savedDemands.length === 0) {
    return (
      <EmptyState
        icon={<Bookmark className="h-5 w-5" />}
        title="No saved campus opportunities"
        description="Bookmark promising meal clusters from the Campus Demand Marketplace to track them here."
        action={
          <Link to="/restaurant/demands">
            <Button variant="primary" size="sm">
              Browse Campus Demands
            </Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-[#667085]">
        Showing <strong className="text-[#101828]">{savedDemands.length}</strong> saved opportunities
        (persisted per restaurant account).
      </p>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {savedDemands.map((d) => (
          <DemandCard
            key={d.demand_cluster_id}
            demand={d}
            maxCapacity={maxCapacity}
            isSaved={true}
            onToggleSave={onToggleSave}
            onViewDetails={onViewDetails}
            onCreateOffer={onCreateOffer}
          />
        ))}
      </div>
    </div>
  );
}
