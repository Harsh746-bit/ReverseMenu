import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { profileService } from "@/services/profileService";
import { authService } from "@/services/authService";
import { apiClient, extractApiErrorMessage } from "@/services/apiClient";
import { useAuth } from "@/hooks/useAuth";
import type { StudentProfileData } from "@/types/api";
import "./student.css";
export function Preferences({ p }: { p?: StudentProfileData }) {
  const [campus, setCampus] = useState(p?.campus_id);
  const campuses = useQuery({
    queryKey: ["campuses"],
    queryFn: () => profileService.getCampuses(),
  });
  const id = campus || campuses.data?.[0]?.id;
  const points = useQuery({
    queryKey: ["points", id],
    enabled: !!id,
    queryFn: () => profileService.getCollectionPoints(id),
  });
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const { login, logout } = useAuth(),
    nav = useNavigate(),
    qc = useQueryClient();
  return (
    <section className="s-panel">
      <h2>{p ? "Your preferences" : "Join ReverseMenu"}</h2>
      <form
        className="s-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setNote("");
          const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<
            string,
            string
          >;
          const body = {
            ...f,
            campus_id: id,
            preferred_collection_point_id: +f.preferred_collection_point_id,
            preferred_meal_budget_paise: Math.round(
              +f.preferred_meal_budget_paise * 100,
            ),
            monthly_budget_paise: Math.round(+f.monthly_budget_paise * 100),
          };
          try {
            await authService.ensureCsrf();
            if (!p) {
              await apiClient.post("/students/register", body);
              await login({ email: f.email, password: f.password });
              nav("/student", { replace: true });
            } else {
              await apiClient.patch("/students/me", body);
              await qc.invalidateQueries({ queryKey: ["student"] });
              setNote("Preferences saved");
            }
          } catch (err) {
            setNote(extractApiErrorMessage(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Full name
          <input
            required
            name="full_name"
            defaultValue={p?.full_name}
            minLength={2}
          />
        </label>
        {!p && (
          <>
            <label>
              College email
              <input type="email" required name="email" />
            </label>
            <label>
              Password
              <input
                type="password"
                required
                name="password"
                minLength={8}
                autoComplete="new-password"
              />
            </label>
          </>
        )}
        <label>
          College / campus
          <select
            required
            value={id || ""}
            onChange={(e) => setCampus(+e.target.value)}
          >
            {campuses.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Hostel or residence
          <input
            list="hostels"
            required
            name="hostel"
            defaultValue={p?.hostel}
          />
          <datalist id="hostels">
            {["Hostel A", "Hostel B", "Day scholar", "Off campus"].map((h) => (
              <option key={h}>{h}</option>
            ))}
          </datalist>
        </label>
        <label>
          Pickup point
          <select
            key={id + "-" + points.data?.length}
            required
            name="preferred_collection_point_id"
            defaultValue={p?.preferred_collection_point_id || undefined}
          >
            {points.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Diet
          <select
            name="dietary_preference"
            defaultValue={p?.dietary_preference}
          >
            {[
              "Vegetarian",
              "Non-Vegetarian",
              "Vegan",
              "Jain",
              "Eggetarian",
            ].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label>
          Exclude words from meals
          <input
            name="restrictions"
            placeholder="onion, garlic"
            defaultValue={p?.restrictions}
          />
          <small>
            Matches listed ingredients only. Confirm allergies with the kitchen.
          </small>
        </label>
        <label>
          Monthly budget (₹)
          <input
            type="number"
            min="0"
            required
            name="monthly_budget_paise"
            defaultValue={(p?.monthly_budget_paise ?? 350000) / 100}
            step=".01"
          />
        </label>
        <label>
          Preferred meal budget (₹)
          <input
            type="number"
            required
            min="1"
            name="preferred_meal_budget_paise"
            defaultValue={(p?.preferred_meal_budget_paise ?? 11000) / 100}
            step=".01"
          />
        </label>
        <button disabled={busy || !points.data?.length} className="s-main">
          {p ? "Save preferences" : "Create student account"}
        </button>
        {(note || points.error || campuses.error) && (
          <p role="status">{note || "Campus information unavailable"}</p>
        )}
      </form>
      {p ? (
        <button onClick={() => void logout()}>Sign out</button>
      ) : (
        <Link to="/login">Already registered? Sign in</Link>
      )}
    </section>
  );
}
export function Register() {
  return (
    <main className="student s-register">
      <Preferences />
    </main>
  );
}
