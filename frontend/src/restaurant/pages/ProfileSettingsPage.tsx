import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Card, Input, useToast } from "@/components";
import { extractApiErrorMessage } from "@/services/apiClient";
import { restaurantService } from "@/restaurant/restaurantService";
import type { RestaurantProfileData } from "@/types/api";

export function ProfileSettingsPage({
  profile,
  mode,
}: {
  profile: RestaurantProfileData;
  mode: "profile" | "settings";
}) {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  const [restaurantName, setRestaurantName] = useState(profile.restaurant_name);
  const [address, setAddress] = useState(profile.address);
  const [cuisineType, setCuisineType] = useState(profile.cuisine_type);
  const [maximumCapacity, setMaximumCapacity] = useState(String(profile.maximum_capacity));
  const [isAvailable, setIsAvailable] = useState(profile.is_available);

  const updateMutation = useMutation({
    mutationFn: restaurantService.updateProfile,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["restaurant", "profile"] });
      pushToast({ type: "success", title: "Restaurant settings saved" });
    },
    onError: (err) =>
      pushToast({ type: "error", title: "Save failed", description: extractApiErrorMessage(err) }),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateMutation.mutate({
      restaurant_name: restaurantName.trim(),
      address: address.trim(),
      cuisine_type: cuisineType.trim(),
      maximum_capacity: Number(maximumCapacity) || profile.maximum_capacity,
      is_available: isAvailable,
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="space-y-4 lg:col-span-7">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#101828]">
              {mode === "profile" ? "Restaurant Partner Profile" : "Kitchen & Availability Settings"}
            </h2>
            <p className="text-xs text-[#667085]">
              Persisted directly to PostgreSQL via PATCH /api/v1/restaurants/me.
            </p>
          </div>
          <Badge variant="success">{profile.verification_status}</Badge>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Restaurant Name"
            value={restaurantName}
            onChange={(e) => setRestaurantName(e.target.value)}
            required
          />
          <Input
            label="Kitchen Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Primary Cuisine"
              value={cuisineType}
              onChange={(e) => setCuisineType(e.target.value)}
              required
            />
            <Input
              label="Maximum Batch Capacity (Meals)"
              type="number"
              min={1}
              value={maximumCapacity}
              onChange={(e) => setMaximumCapacity(e.target.value)}
              required
            />
          </div>
          <label className="flex items-center gap-2.5 text-sm font-medium text-[#101828] cursor-pointer">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="h-4 w-4 accent-[#FC8019]"
            />
            <span>Kitchen is online and accepting campus demand offers</span>
          </label>
          <Button type="submit" isLoading={updateMutation.isPending}>
            Save Changes
          </Button>
        </form>
      </Card>

      <Card className="space-y-3 lg:col-span-5">
        <h3 className="text-base font-bold text-[#101828]">Account Summary</h3>
        <div className="space-y-2 text-xs text-[#667085]">
          <p>
            <strong className="text-[#101828]">Owner:</strong> {profile.owner_name}
          </p>
          <p>
            <strong className="text-[#101828]">Email:</strong> {profile.email}
          </p>
          <p>
            <strong className="text-[#101828]">Verification:</strong> {profile.verification_status}
          </p>
          <p>
            <strong className="text-[#101828]">Account Mode:</strong>{" "}
            {profile.is_demo ? "Synthetic Demo Partner" : "Live Partner"}
          </p>
        </div>
      </Card>
    </div>
  );
}
