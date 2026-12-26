import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/LogoutButton";

export default async function DashboardLayout({ children }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role === "admin") redirect("/admin");
  if (profile?.role === "scanner") {
    const { data: assignment } = await supabase
      .from("event_staff")
      .select("event_id")
      .eq("profile_id", user.id)
      .limit(1)
      .maybeSingle();
    redirect(
      assignment?.event_id ? `/scanner/${assignment.event_id}` : "/login",
    );
  }
  return <>{children}</>;
}
