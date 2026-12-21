import { useEffect, useMemo, useState } from "react";
import { profileService } from "@/services/profileService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Card, Input, Select, Textarea, useToast } from "@/components";
import { extractApiErrorMessage } from "@/services/apiClient";
import { restaurantService } from "@/restaurant/restaurantService";
import type { AnonymizedDemandCluster, OfferItemInput, PriceTierInput } from "@/restaurant/types";
import { validatePriceTiers } from "@/restaurant/utils/demandHelpers";
import type { CampusItem, RestaurantProfileData } from "@/types/api";
import { formatInrFromPaise } from "@/utils/format";

const DEFAULT_TIERS: PriceTierInput[] = [
  { minimum_quantity: 10, unit_price_paise: 10900 },
  { minimum_quantity: 20, unit_price_paise: 9900 },
  { minimum_quantity: 30, unit_price_paise: 8900 },
  { minimum_quantity: 40, unit_price_paise: 8400 },
  { minimum_quantity: 50, unit_price_paise: 7900 },
];

const STEPS = [
  "1. Select Demand",
  "2. Meal Config",
  "3. Pricing Tiers",
  "4. Profitability",
  "5. Review & Publish",
];

export function CreateOfferPage({
  profile,
  campuses,
  demands,
  selectedDemand,
  onSelectDemand,
}: {
  profile: RestaurantProfileData;
  campuses: CampusItem[];
  demands: AnonymizedDemandCluster[];
  selectedDemand: AnonymizedDemandCluster | null;
  onSelectDemand: (d: AnonymizedDemandCluster | null) => void;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  const campus = campuses.find(c=>c.name===selectedDemand?.campus_name) ?? campuses[0]
  const points = useQuery({queryKey:["restaurant","points",campus?.id],enabled:!!campus,queryFn:()=>profileService.getCollectionPoints(campus.id)})
  const [point,setPoint]=useState("")
  const [windowMinutes,setWindow]=useState("60")
  const collection=points.data?.find(c=>String(c.id)===point)??points.data?.find(c=>c.name===selectedDemand?.collection_point_name)??points.data?.[0]
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState(selectedDemand?.meal_title ?? "Maharaja Veg Thali");
  const [description, setDescription] = useState(
    "Freshly prepared campus bulk meal batch with quality packaging."
  );
  const [dietaryTag, setDietaryTag] = useState(selectedDemand?.dietary_tag ?? "Vegetarian");
  const [referenceRupees, setReferenceRupees] = useState("129");
  const [maxCapacity, setMaxCapacity] = useState(String(Math.min(60, profile.maximum_capacity)));
  const [prepTimeMinutes, setPrepTimeMinutes] = useState("35");
  const [closesInHours, setClosesInHours] = useState("120");

  const [items, setItems] = useState<OfferItemInput[]>(() =>
    selectedDemand?.required_items.length
      ? selectedDemand.required_items.map((name) => ({
          item_name: name,
          quantity_per_meal: name.includes("3 ") ? 3 : 1,
          unit: name.toLowerCase().includes("roti") ? "pcs" : "portion",
        }))
      : [
          { item_name: "Roti", quantity_per_meal: 3, unit: "pcs" },
          { item_name: "Paneer Masala", quantity_per_meal: 1, unit: "portion" },
          { item_name: "Dal Tadka", quantity_per_meal: 1, unit: "portion" },
          { item_name: "Jeera Rice", quantity_per_meal: 1, unit: "portion" },
        ]
  );

  const [tiers, setTiers] = useState<PriceTierInput[]>(DEFAULT_TIERS);

  // Step 4 profitability assumptions
  const [ingredientCostRupees, setIngredientCostRupees] = useState("34");
  const [packagingCostRupees, setPackagingCostRupees] = useState("8");
  const [otherCostRupees, setOtherCostRupees] = useState("6");
  const [assumedPayoutPercent, setAssumedPayoutPercent] = useState("78");

  useEffect(() => {
    if (selectedDemand) {
      setTitle(selectedDemand.meal_title);
      setDietaryTag(selectedDemand.dietary_tag);
      setPoint("")
      if(selectedDemand.components?.length){setItems(selectedDemand.components);setClosesInHours("15")}
      else if (selectedDemand.required_items.length > 0) {
        setItems(
          selectedDemand.required_items.map((name) => ({
            item_name: name,
            quantity_per_meal: name.includes("3 ") ? 3 : 1,
            unit: name.toLowerCase().includes("roti") ? "pcs" : "portion",
          }))
        );
      }
    }
  }, [selectedDemand]);

  const capacityNum = Number(maxCapacity) || 0;
  const capacityExceeded = capacityNum > profile.maximum_capacity || capacityNum <= 0;
  const demandShortfall =
    selectedDemand && selectedDemand.requested_quantity > profile.maximum_capacity
      ? selectedDemand.requested_quantity - profile.maximum_capacity
      : 0;
  const referencePaise = Math.round((Number(referenceRupees) || 0) * 100);
  const tierError = useMemo(() => validatePriceTiers(tiers, capacityNum), [tiers, capacityNum]);

  const totalVarCostPaise = Math.round(
    ((Number(ingredientCostRupees) || 0) +
      (Number(packagingCostRupees) || 0) +
      (Number(otherCostRupees) || 0)) *
      100
  );
  const payoutPct = Math.min(100, Math.max(1, Number(assumedPayoutPercent) || 78)) / 100;

  const createOfferMutation = useMutation({
    mutationFn: restaurantService.createOffer,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["restaurant", "offers"] });
      void queryClient.invalidateQueries({ queryKey: ["restaurant", "kitchen"] });
      pushToast({
        type: "success",
        title: "Offer published successfully",
        description: "Students can now view your tiered pricing offer.",
      });
      navigate("/restaurant/offers");
    },
    onError: (err) => {
      pushToast({
        type: "error",
        title: "Offer submission failed",
        description: extractApiErrorMessage(err),
      });
    },
  });

  const handleAddTier = () => {
    const sorted = [...tiers].sort((a, b) => a.minimum_quantity - b.minimum_quantity);
    const last = sorted[sorted.length - 1];
    const nextQty = last ? Math.min(capacityNum, last.minimum_quantity + 10) : 10;
    const nextPrice = last ? Math.max(1000, last.unit_price_paise - 500) : 9900;
    setTiers([...tiers, { minimum_quantity: nextQty, unit_price_paise: nextPrice }]);
  };

  const handleRemoveTier = (index: number) => {
    if (tiers.length <= 1) return;
    setTiers(tiers.filter((_, i) => i !== index));
  };

  const handlePublish = () => {
    if (tierError || capacityExceeded || createOfferMutation.isPending) return;
    if(!campus||!collection||Number(windowMinutes)<5||Number(windowMinutes)>240){
      pushToast({type:"error",title:"Select a collection point and a 5–240 minute delivery window."})
      return
    }
    const campusId = campus.id;
    const sortedTiers = [...tiers].sort((a, b) => a.minimum_quantity - b.minimum_quantity);
    const closesAt = new Date(
      Date.now() + Math.max(0.5, Number(closesInHours) || 15) * 60 * 1000
    ).toISOString();

    createOfferMutation.mutate({
      campus_id: campusId,
      demand_cluster_id: selectedDemand?.demand_cluster_id ?? null,
      title: title.trim(),
      description: description.trim(),
      dietary_tag: dietaryTag,
      reference_price_paise: referencePaise,
      maximum_capacity: capacityNum,
      minimum_quantity: sortedTiers[0].minimum_quantity,
      prep_time_minutes: Number(prepTimeMinutes) || 35,
      closes_at: closesAt,
      collection_point_id: collection.id,
      delivery_start:selectedDemand?.delivery_start??new Date(Date.parse(closesAt)+(Number(prepTimeMinutes)||35)*60000).toISOString(),
      delivery_end:selectedDemand?.delivery_end??new Date(Date.parse(closesAt)+((Number(prepTimeMinutes)||35)+Number(windowMinutes))*60000).toISOString(),
      items: items.filter((i) => i.item_name.trim().length > 0),
      tiers: sortedTiers,
    });
  };

  return (
    <div className="space-y-6">
      {/* Stepper */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {STEPS.map((label, idx) => {
            const stepNum = idx + 1;
            const active = step === stepNum;
            const done = step > stepNum;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStep(stepNum)}
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                  active
                    ? "bg-[#FC8019] text-white"
                    : done
                    ? "bg-emerald-50 text-[#047857]"
                    : "bg-[#F6F7FB] text-[#667085]"
                }`}
              >
                {done && <CheckCircle2 className="h-3.5 w-3.5" />}
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Step 1: Select Demand */}
      {step === 1 && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#101828]">Step 1 — Select Campus Demand</h2>
              <p className="text-xs text-[#667085]">
                Link your offer to an anonymized campus demand cluster or create a standalone offer.
              </p>
            </div>
            {selectedDemand && (
              <Button variant="ghost" size="sm" onClick={() => onSelectDemand(null)}>
                Clear Selection
              </Button>
            )}
          </div>

          <Select
            label="Campus Demand Opportunity"
            value={selectedDemand ? String(selectedDemand.demand_cluster_id) : ""}
            onChange={(e) => {
              const id = Number(e.target.value);
              const found = demands.find((d) => d.demand_cluster_id === id) ?? null;
              onSelectDemand(found);
            }}
            options={[
              { label: "Standalone Offer (No specific demand cluster)", value: "" },
              ...demands.map((d) => ({
                label: `#${d.demand_cluster_id} — ${d.meal_title} (${d.participant_count} students, ${d.collection_point_name})`,
                value: String(d.demand_cluster_id),
              })),
            ]}
          />

          {selectedDemand && (
            <div className="grid gap-3 rounded-xl border border-[#E4E7EC] bg-[#F6F7FB] p-4 sm:grid-cols-4 text-xs">
              <div>
                <p className="text-[#667085]">Participants</p>
                <p className="font-bold text-[#101828]">{selectedDemand.participant_count} students</p>
              </div>
              <div>
                <p className="text-[#667085]">Budget Band</p>
                <p className="font-bold text-[#101828]">
                  {selectedDemand.is_demo?<>{formatInrFromPaise(selectedDemand.min_budget_paise)}–
                  {formatInrFromPaise(selectedDemand.max_budget_paise)}</>:"Private"}
                </p>
              </div>
              <div>
                <p className="text-[#667085]">Delivery Window</p>
                <p className="font-bold text-[#101828]">{selectedDemand.delivery_slot_label}</p>
              </div>
              <div>
                <p className="text-[#667085]">Required Items</p>
                <p className="font-bold text-[#101828]">{selectedDemand.required_items.join(", ")}</p>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button onClick={() => setStep(2)}>Continue to Meal Config</Button>
          </div>
        </Card>
      )}

      {/* Step 2: Meal Configuration */}
      {step === 2 && (
        <Card className="space-y-4">
          <h2 className="text-base font-bold text-[#101828]">Step 2 — Meal Configuration</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Offer Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            <Select
              label="Dietary Classification"
              value={dietaryTag}
              onChange={(e) => setDietaryTag(e.target.value)}
              options={[
                { label: "Vegetarian", value: "Vegetarian" },
                { label: "Non-Vegetarian", value: "Non-Vegetarian" },
                { label: "Jain", value: "Jain" },
                { label: "Vegan", value: "Vegan" },
              ]}
            />
          </div>
          <Textarea
            label="Offer Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="grid gap-4 sm:grid-cols-4">
            <Input
              label="Reference Price (₹)"
              type="number"
              value={referenceRupees}
              onChange={(e) => setReferenceRupees(e.target.value)}
            />
            <Input
              label={`Max Capacity (≤ ${profile.maximum_capacity})`}
              type="number"
              min={1}
              max={profile.maximum_capacity}
              value={maxCapacity}
              error={
                capacityExceeded
                  ? `Cannot exceed your kitchen capacity of ${profile.maximum_capacity} meals.`
                  : undefined
              }
              onChange={(e) => setMaxCapacity(e.target.value)}
            />
            <Input
              label="Prep Time (mins)"
              type="number"
              value={prepTimeMinutes}
              onChange={(e) => setPrepTimeMinutes(e.target.value)}
            />
            <Input
              label="Closes in minutes (min 0.5)"
              type="number"
              value={closesInHours}
              onChange={(e) => setClosesInHours(e.target.value)}
            />
            <label className="text-sm">Collection point<select disabled={!!selectedDemand?.delivery_start} className="block rounded-xl border p-2" value={collection?.id??""} onChange={e=>setPoint(e.target.value)}>{points.data?.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label>
            {selectedDemand?.delivery_start?<span>{selectedDemand.delivery_slot_label}</span>:<Input label="Delivery window after prep (mins)" type="number" value={windowMinutes} onChange={e=>setWindow(e.target.value)}/>}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-[#101828]">Per-Meal Food Components</p>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() =>
                  setItems([...items, { item_name: "", quantity_per_meal: 1, unit: "portion" }])
                }
              >
                Add Component
              </Button>
            </div>
            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-6">
                    <Input
                      placeholder="Item name"
                      value={item.item_name}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], item_name: e.target.value };
                        setItems(next);
                      }}
                    />
                  </div>
                  <div className="col-span-3">
                    <Input
                      type="number"
                      min={1}
                      value={item.quantity_per_meal}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = {
                          ...next[idx],
                          quantity_per_meal: Math.max(1, Number(e.target.value) || 1),
                        };
                        setItems(next);
                      }}
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      value={item.unit}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], unit: e.target.value };
                        setItems(next);
                      }}
                    />
                  </div>
                  <div className="col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() => items.length > 1 && setItems(items.filter((_, i) => i !== idx))}
                      aria-label="Remove component"
                      className="rounded-lg p-2 text-[#667085] hover:bg-red-50 hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {demandShortfall > 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-[#B45309]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                <strong>Partial Capacity Disclosure:</strong> Demand requests{" "}
                {selectedDemand?.requested_quantity} meals, which exceeds your{" "}
                {profile.maximum_capacity}-meal kitchen limit by {demandShortfall} meals. Your offer
                is capped at {profile.maximum_capacity} meals (no duplicate allocations).
              </span>
            </div>
          )}

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button disabled={capacityExceeded} onClick={() => setStep(3)}>
              Continue to Pricing Tiers
            </Button>
          </div>
        </Card>
      )}

      {/* Step 3: Dynamic Pricing Builder */}
      {step === 3 && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#101828]">
                Step 3 — Dynamic Pricing Tier Builder
              </h2>
              <p className="text-xs text-[#667085]">
                Configure volume thresholds. Unit prices must strictly decrease as quantity rises.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setTiers(DEFAULT_TIERS)}>
                Load 10–50 Template
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={handleAddTier}
              >
                Add Tier
              </Button>
            </div>
          </div>

          {tierError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-[#DC2626]"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{tierError}</span>
            </div>
          )}

          <div className="space-y-2.5">
            {tiers.map((tier, idx) => {
              const savingsPaise = Math.max(0, referencePaise - tier.unit_price_paise);
              const batchValuePaise = tier.minimum_quantity * tier.unit_price_paise;
              return (
                <div
                  key={idx}
                  className="grid gap-3 rounded-xl border border-[#E4E7EC] bg-[#F6F7FB] p-3 sm:grid-cols-12 sm:items-end"
                >
                  <div className="sm:col-span-3">
                    <Input
                      label={`Tier ${idx + 1} Min Meals`}
                      type="number"
                      min={1}
                      value={tier.minimum_quantity}
                      onChange={(e) => {
                        const next = [...tiers];
                        next[idx] = {
                          ...next[idx],
                          minimum_quantity: Number(e.target.value) || 0,
                        };
                        setTiers(next);
                      }}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Input
                      label="Unit Price (₹)"
                      type="number"
                      min={1}
                      value={Math.round(tier.unit_price_paise / 100)}
                      onChange={(e) => {
                        const next = [...tiers];
                        next[idx] = {
                          ...next[idx],
                          unit_price_paise: Math.round((Number(e.target.value) || 0) * 100),
                        };
                        setTiers(next);
                      }}
                    />
                  </div>
                  <div className="sm:col-span-5 text-xs text-[#667085] space-y-0.5 pb-1">
                    <p>
                      Student savings:{" "}
                      <strong className="text-[#047857]">{formatInrFromPaise(savingsPaise)}/meal</strong>
                    </p>
                    <p>
                      Min batch value:{" "}
                      <strong className="text-[#101828]">{formatInrFromPaise(batchValuePaise)}</strong>
                    </p>
                  </div>
                  <div className="sm:col-span-1 text-right">
                    <button
                      type="button"
                      disabled={tiers.length <= 1}
                      onClick={() => handleRemoveTier(idx)}
                      aria-label={`Remove tier ${idx + 1}`}
                      className="rounded-lg p-2 text-[#667085] hover:bg-red-50 hover:text-[#DC2626] disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button disabled={Boolean(tierError)} onClick={() => setStep(4)}>
              Continue to Profitability
            </Button>
          </div>
        </Card>
      )}

      {/* Step 4: Profitability Preview */}
      {step === 4 && (
        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#101828]">Step 4 — Tier-Wise Profitability Preview</h2>
            <p className="text-xs text-[#667085]">
              Uses your explicit variable cost inputs and assumed payout percentage (before fixed overheads).
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <Input
              label="Ingredient Cost (₹)"
              type="number"
              value={ingredientCostRupees}
              onChange={(e) => setIngredientCostRupees(e.target.value)}
            />
            <Input
              label="Packaging Cost (₹)"
              type="number"
              value={packagingCostRupees}
              onChange={(e) => setPackagingCostRupees(e.target.value)}
            />
            <Input
              label="Other Var Cost (₹)"
              type="number"
              value={otherCostRupees}
              onChange={(e) => setOtherCostRupees(e.target.value)}
            />
            <Input
              label="Assumed Payout (%)"
              type="number"
              value={assumedPayoutPercent}
              onChange={(e) => setAssumedPayoutPercent(e.target.value)}
            />
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E4E7EC]">
            <table className="min-w-full divide-y divide-[#E4E7EC] text-left text-xs">
              <thead className="bg-[#F6F7FB]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold text-[#667085]">Threshold</th>
                  <th className="px-4 py-2.5 font-semibold text-[#667085]">Student Price</th>
                  <th className="px-4 py-2.5 font-semibold text-[#667085]">Est. Payout</th>
                  <th className="px-4 py-2.5 font-semibold text-[#667085]">Var Cost</th>
                  <th className="px-4 py-2.5 font-semibold text-[#667085]">Contribution / Meal</th>
                  <th className="px-4 py-2.5 font-semibold text-[#667085]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC] bg-white">
                {[...tiers]
                  .sort((a, b) => a.minimum_quantity - b.minimum_quantity)
                  .map((t) => {
                    const estPayout = Math.round(t.unit_price_paise * payoutPct);
                    const contrib = estPayout - totalVarCostPaise;
                    return (
                      <tr key={t.minimum_quantity}>
                        <td className="px-4 py-2.5 font-bold">{t.minimum_quantity}+ meals</td>
                        <td className="px-4 py-2.5">{formatInrFromPaise(t.unit_price_paise)}</td>
                        <td className="px-4 py-2.5">{formatInrFromPaise(estPayout)}</td>
                        <td className="px-4 py-2.5">{formatInrFromPaise(totalVarCostPaise)}</td>
                        <td className="px-4 py-2.5 font-bold">
                          {formatInrFromPaise(contrib)}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge variant={contrib > 0 ? "success" : "error"}>
                            {contrib > 0 ? "Profitable" : "Loss Risk"}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(3)}>
              Back
            </Button>
            <Button onClick={() => setStep(5)}>Review &amp; Publish</Button>
          </div>
        </Card>
      )}

      {/* Step 5: Review & Publish */}
      {step === 5 && (
        <Card className="space-y-4">
          <h2 className="text-base font-bold text-[#101828]">Step 5 — Review &amp; Publish Offer</h2>
          <div className="rounded-xl border border-[#E4E7EC] bg-[#F6F7FB] p-4 space-y-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#101828]">{title}</h3>
              <Badge variant="orange">{dietaryTag}</Badge>
            </div>
            <p className="text-xs text-[#667085]">{description}</p>
            <div className="grid gap-2 sm:grid-cols-3 text-xs">
              <p>
                <strong>Campus:</strong> {campuses[0]?.name ?? "MIT Academy of Engineering"}
              </p>
              <p>
                <strong>Max Capacity:</strong> {capacityNum} meals
              </p>
              <p>
                <strong>Prep Time:</strong> {prepTimeMinutes} mins · {collection?.name} · {selectedDemand?.delivery_slot_label||windowMinutes+" min delivery window"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {[...tiers]
                .sort((a, b) => a.minimum_quantity - b.minimum_quantity)
                .map((t) => (
                  <Badge key={t.minimum_quantity} variant="success">
                    {t.minimum_quantity}+ meals → {formatInrFromPaise(t.unit_price_paise)}
                  </Badge>
                ))}
            </div>
          </div>

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(4)}>
              Back
            </Button>
            <Button
              variant="primary"
              isLoading={createOfferMutation.isPending}
              disabled={Boolean(tierError) || capacityExceeded}
              onClick={handlePublish}
            >
              Publish Offer
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
