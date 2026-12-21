import { requireUser } from "@/lib/session";
import { ROLE_LABELS } from "@/lib/permissions";
import { AdminShell } from "@/components/admin/admin-shell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <AdminShell
      user={{
        name: user.name,
        email: user.email,
        roleLabel: ROLE_LABELS[user.role],
        isAdmin: user.role === "SUPER_ADMIN" || user.role === "ADMIN",
      }}
    >
      {children}
    </AdminShell>
  );
}
