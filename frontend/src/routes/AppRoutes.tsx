import { Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/authentication/ProtectedRoute";
import { LoginPage } from "@/authentication/LoginPage";
import { LandingPage } from "@/shared/LandingPage";
import { UnauthorizedPage } from "@/shared/UnauthorizedPage";
import { NotFoundPage } from "@/shared/NotFoundPage";
import { Register } from "@/student/Preferences"
import { StudentDashboard } from "@/student/StudentDashboard";
import { RestaurantDashboard } from "@/restaurant/RestaurantDashboard";
import { AdminDashboard } from "@/admin/AdminDashboard";
import { DeliveryDashboard } from "@/delivery/DeliveryDashboard";

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/register" element={<Register/>}/>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      <Route element={<ProtectedRoute allowedRoles={["STUDENT"]} />}>
        <Route path="/student" element={<StudentDashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["RESTAURANT"]} />}>
        <Route path="/restaurant/*" element={<RestaurantDashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
        <Route path="/admin" element={<AdminDashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["DELIVERY"]} />}>
        <Route path="/delivery" element={<DeliveryDashboard />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
