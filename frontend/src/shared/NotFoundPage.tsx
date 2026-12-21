import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { Button, Card } from "@/components";

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB] px-4">
      <Card className="w-full max-w-md p-8 text-center shadow-elevated">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF3E8] text-[#FC8019]">
          <Compass className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-[#18181B]">Page Not Found</h1>
        <p className="mt-2 text-sm text-[#71717A]">
          The route you requested does not exist in ReverseMenu.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/">
            <Button variant="primary">Back to Home</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
