import { Link } from "react-router-dom";
import { ShieldX } from "lucide-react";
import { Button, Card } from "@/components";
import { getRoleDashboardPath } from "@/authentication/AuthContext";
import { useAuth } from "@/hooks/useAuth";

export function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB] px-4">
      <Card className="w-full max-w-md p-8 text-center shadow-elevated">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#DC2626]">
          <ShieldX className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-[#18181B]">Access Denied</h1>
        <p className="mt-2 text-sm text-[#71717A]">
          Your account role does not have permission to view this page.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          {user ? (
            <Link to={getRoleDashboardPath(user.role)}>
              <Button variant="primary">Go to My Dashboard</Button>
            </Link>
          ) : (
            <Link to="/login">
              <Button variant="primary">Sign In</Button>
            </Link>
          )}
          <Link to="/">
            <Button variant="outline">Home</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
