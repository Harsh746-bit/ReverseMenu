import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Loader2, RefreshCw, Sparkles, UtensilsCrossed } from "lucide-react";
import { profileService } from "@/services/profileService";
import { authService } from "@/services/authService";
import { apiClient, extractApiErrorMessage } from "@/services/apiClient";
import { useAuth } from "@/hooks/useAuth";
import type { StudentProfileData } from "@/types/api";
import "./student.css";

const DIETS = ["Vegetarian", "Non-Vegetarian", "Vegan", "Jain", "Eggetarian"] as const;
const HOSTELS = ["Hostel A", "Hostel B", "Day scholar", "Off campus"] as const;

export function Preferences({ p }: { p?: StudentProfileData }) {
  const [campus, setCampus] = useState<number | undefined>(p?.campus_id);
  const [diet, setDiet] = useState<string>(p?.dietary_preference || "Vegetarian");
  const [hostel, setHostel] = useState<string>(p?.hostel || "Hostel A");

  const campuses = useQuery({
    queryKey: ["campuses"],
    queryFn: () => profileService.getCampuses(),
    retry: 2,
  });
  const id = campus || campuses.data?.[0]?.id;
  const points = useQuery({
    queryKey: ["points", id],
    enabled: !!id,
    queryFn: () => profileService.getCollectionPoints(id),
    retry: 2,
  });

  const [note, setNote] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);
  const { login, logout } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();

  const loadingCampus = campuses.isLoading || (!!id && points.isLoading);
  const campusFailed = campuses.isError || points.isError;

  return (
    <section className="s-panel s-pref-card">
      <div className="s-pref-head">
        <div>
          <span className="s-pill-tag">
            <Sparkles size={13} /> {p ? "Account & Diet" : "Student Onboarding"}
          </span>
          <h2>{p ? "Your preferences" : "Join ReverseMenu"}</h2>
          <p>
            {p
              ? "Update your pickup gate, dietary filters, and monthly budget."
              : "Set your campus, pickup gate, and meal budget to unlock group prices."}
          </p>
        </div>
      </div>

      {campusFailed && (
        <div className="s-alert-box" role="alert">
          <span>Could not load campus pickup points. The server may be waking up.</span>
          <button
            type="button"
            className="s-chip-btn"
            onClick={() => {
              void campuses.refetch();
              void points.refetch();
            }}
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      <form
        className="s-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!id) {
            setIsError(true);
            setNote("Please wait for campus details to load.");
            return;
          }
          setBusy(true);
          setNote("");
          setIsError(false);
          const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          const pointId = Number(f.preferred_collection_point_id || points.data?.[0]?.id || 0);
          if (!pointId) {
            setBusy(false);
            setIsError(true);
            setNote("Select an active campus pickup point.");
            return;
          }
          const body = {
            full_name: (f.full_name || "").trim(),
            ...(p ? {} : { email: (f.email || "").trim(), password: f.password }),
            campus_id: id,
            preferred_collection_point_id: pointId,
            hostel: hostel.trim() || "Hostel A",
            restrictions: (f.restrictions || "").trim(),
            dietary_preference: diet,
            preferred_meal_budget_paise: Math.round(+f.preferred_meal_budget_paise * 100),
            monthly_budget_paise: Math.round(+f.monthly_budget_paise * 100),
          };
          try {
            await authService.ensureCsrf();
            if (!p) {
              await apiClient.post("/students/register", body);
              await login({ email: body.email!, password: f.password });
              nav("/student", { replace: true });
            } else {
              await apiClient.patch("/students/me", body);
              await qc.invalidateQueries({ queryKey: ["student"] });
              setIsError(false);
              setNote("Preferences saved successfully.");
            }
          } catch (err) {
            setIsError(true);
            setNote(extractApiErrorMessage(err, "Unable to save. Please check your details."));
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="s-pair">
          <label>
            Full name
            <input
              required
              name="full_name"
              placeholder="Asha Sharma"
              defaultValue={p?.full_name}
              minLength={2}
            />
          </label>
          {!p && (
            <label>
              College email
              <input type="email" required name="email" placeholder="asha@college.edu" />
            </label>
          )}
        </div>

        {!p && (
          <label>
            Password
            <input
              type="password"
              required
              name="password"
              placeholder="At least 8 characters"
              minLength={8}
              autoComplete="new-password"
            />
          </label>
        )}

        <div className="s-pair">
          <label>
            College / campus
            <select
              required
              value={id || ""}
              onChange={(e) => setCampus(+e.target.value)}
            >
              {!campuses.data?.length && <option value="">Loading campuses…</option>}
              {campuses.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Pickup point
            <select
              key={id + "-" + (points.data?.length || 0)}
              required
              name="preferred_collection_point_id"
              defaultValue={p?.preferred_collection_point_id || points.data?.[0]?.id || ""}
            >
              {!points.data?.length && <option value="">Loading pickup gates…</option>}
              {points.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="s-field-block">
          <label>
            Hostel or residence
            <input
              required
              name="hostel"
              value={hostel}
              onChange={(e) => setHostel(e.target.value)}
              placeholder="Hostel A"
            />
          </label>
          <div className="s-chip-row">
            {HOSTELS.map((h) => (
              <button
                key={h}
                type="button"
                className={hostel === h ? "s-chip active" : "s-chip"}
                onClick={() => setHostel(h)}
              >
                {h}
              </button>
            ))}
          </div>
        </div>

        <div className="s-field-block">
          <span className="s-field-label">Dietary preference</span>
          <div className="s-chip-row">
            {DIETS.map((d) => (
              <button
                key={d}
                type="button"
                className={diet === d ? "s-chip active" : "s-chip"}
                onClick={() => setDiet(d)}
              >
                {diet === d && <Check size={14} />} {d}
              </button>
            ))}
          </div>
        </div>

        <label>
          Exclude ingredients (optional)
          <input
            name="restrictions"
            placeholder="onion, garlic, peanut"
            defaultValue={p?.restrictions}
          />
          <small>
            Matches listed ingredients only. Confirm severe allergies with the kitchen.
          </small>
        </label>

        <div className="s-pair">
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
        </div>

        {note && (
          <div className={isError ? "s-alert-box" : "s-success-box"} role="status">
            {note}
          </div>
        )}

        <button disabled={busy || loadingCampus || !points.data?.length} className="s-main s-full">
          {busy || loadingCampus ? (
            <>
              <Loader2 size={16} className="s-spin" />
              {loadingCampus ? "Loading campus…" : p ? "Saving…" : "Creating account…"}
            </>
          ) : p ? (
            "Save preferences"
          ) : (
            "Create student account"
          )}
        </button>
      </form>

      <div className="s-pref-foot">
        {p ? (
          <button type="button" className="s-ghost-danger" onClick={() => void logout()}>
            Sign out of account
          </button>
        ) : (
          <Link className="s-link-btn" to="/login">
            Already registered? Sign in
          </Link>
        )}
      </div>
    </section>
  );
}

export function Register() {
  return (
    <main className="student s-register">
      <div className="s-reg-shell">
        <div className="s-reg-top">
          <Link to="/" className="s-logo-link">
            <span className="s-brand-badge">
              <UtensilsCrossed size={18} />
            </span>
            <span className="s-logo">
              Reverse<span>Menu</span>
            </span>
          </Link>
          <Link to="/login" className="s-back-link">
            <ArrowLeft size={15} /> Sign in
          </Link>
        </div>
        <Preferences />
      </div>
    </main>
  );
}
