import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ShieldAlert, UtensilsCrossed } from "lucide-react";
import { Badge, Button, Card, Input, PasswordInput } from "@/components";
import { getRoleDashboardPath } from "@/authentication/AuthContext";
import { useAuth } from "@/hooks/useAuth";
import { extractApiErrorMessage } from "@/services/apiClient";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const DEMO_ACCOUNTS_ENABLED = import.meta.env.DEV && import.meta.env.VITE_DEMO_ACCOUNTS_ENABLED !== "false";

const DEMO_CREDENTIALS = [
  { role: "Student", email: "student@example.test", password: "StudentDemo@123" },
  { role: "Restaurant", email: "restaurant@example.test", password: "RestaurantDemo@123" },
  { role: "Delivery", email: "delivery@example.test", password: "DeliveryDemo@123" },
  { role: "Admin", email: "admin@example.test", password: "AdminDemo@123" },
];

export function LoginPage() {
  const { user, isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getRoleDashboardPath(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const loggedInUser = await login(values);
      navigate(getRoleDashboardPath(loggedInUser.role), { replace: true });
    } catch (err) {
      setServerError(extractApiErrorMessage(err, "Invalid email or password."));
    }
  };

  const fillDemoAccount = (email: string, password: string) => {
    setServerError(null);
    setValue("email", email, { shouldValidate: true });
    setValue("password", password, { shouldValidate: true });
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#F8F9FB] px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#71717A] hover:text-[#18181B]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
          <Badge variant="orange">Phase 01 Auth</Badge>
        </div>

        <Card className="p-6 sm:p-8 shadow-elevated">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FC8019] text-white">
              <UtensilsCrossed className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-[#18181B]">Sign in to ReverseMenu</h1>
              <p className="text-xs text-[#71717A]">Your Demand. Your Budget. Better Prices Together.</p>
            </div>
          </div>

          {serverError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-[#DC2626]"
            >
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <Input
              label="Email address"
              type="email"
              placeholder="student@example.test"
              autoComplete="email"
              error={errors.email?.message}
              {...register("email")}
            />

            <PasswordInput
              label="Password"
              placeholder="Enter your password"
              autoComplete="current-password"
              error={errors.password?.message}
              {...register("password")}
            />

            <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
              Sign In
            </Button>
          </form>

          <div className="mt-5 rounded-2xl border border-[#FFE1C7] bg-[#FFF8F2] p-4 text-center">
            <p className="text-xs font-medium text-[#71717A]">New student on campus?</p>
            <Link
              className="mt-2 inline-flex w-full items-center justify-center rounded-xl border border-[#FC8019] bg-white px-4 py-2.5 text-sm font-bold text-[#DC5C05] transition hover:bg-[#FFF3E8]"
              to="/register"
            >
              Create a student account
            </Link>
          </div>

          {DEMO_ACCOUNTS_ENABLED && (
            <div className="mt-6 border-t border-[#E5E7EB] pt-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                  Development Demo Accounts
                </p>
                <Badge variant="neutral">Dev Only</Badge>
              </div>
              <p className="mt-1 text-xs text-[#71717A]">
                Click a role below to prefill local development credentials.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {DEMO_CREDENTIALS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => fillDemoAccount(acc.email, acc.password)}
                    className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-3 py-2 text-left transition-colors hover:border-[#FC8019] hover:bg-[#FFF3E8]"
                  >
                    <span className="block text-xs font-bold text-[#18181B]">{acc.role}</span>
                    <span className="block truncate text-[11px] text-[#71717A]">{acc.email}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
