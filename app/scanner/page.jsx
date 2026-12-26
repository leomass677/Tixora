import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function ScannerIndexPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/scanner");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role === "organizer") {
    const { data: organization } = await supabase
      .from("organizations")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();
    if (organization) {
      const { data: event } = await supabase
        .from("events")
        .select("id")
        .eq("organization_id", organization.id)
        .neq("status", "cancelled")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (event?.id) redirect(`/scanner/${event.id}`);
    }
  }

  if (profile?.role === "scanner") {
    const { data: assignment } = await supabase
      .from("event_staff")
      .select("event_id")
      .eq("profile_id", user.id)
      .limit(1)
      .maybeSingle();
    if (assignment?.event_id) redirect(`/scanner/${assignment.event_id}`);
  }

  if (profile?.role === "admin") redirect("/admin");
  return (
    <main className="scanner-page">
      <section className="scanner-content">
        <div className="scan-result">
          <span>SCANNER UNAVAILABLE</span>
          <h1>No event assigned</h1>
          <p>
            Ask an organizer to assign this account to an event before using the
            scanner.
          </p>
          <Link className="pay-button mt-6" href="/dashboard">
            Back to dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}
