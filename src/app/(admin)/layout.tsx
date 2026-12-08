
"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { canSee, homeFor, itemFor } from "@/lib/roles";
import { Loading } from "@/components/ui";
import { Shell } from "@/components/Shell";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const current = itemFor(pathname);
  const allowed = !current || canSee(user?.adminRole, current.roles);

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (!allowed) router.replace(homeFor(user.adminRole));
  }, [user, loading, allowed, router]);

  if (loading || !user || !allowed) return <Loading />;
  return <Shell>{children}</Shell>;
}