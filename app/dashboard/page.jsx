"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Plus,
  QrCode,
  Settings,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { CardSkeleton } from "@/components/Skeletons";
import DashboardSidebar from "@/components/DashboardSidebar";

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState({ full_name: "", email: "" });
  const [metrics, setMetrics] = useState({
    eventCount: 0,
    ticketCount: 0,
    gross: 0,
  });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    async function loadProfile() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase
          .from("profiles")
          .select("full_name,email,phone")
          .eq("id", user.id)
          .maybeSingle();
        if (data) setProfile(data);
        else
          setProfile({
            full_name:
              user.user_metadata?.full_name || user.email?.split("@")[0] || "",
            email: user.email || "",
          });
        const { data: organization } = await supabase
          .from("organizations")
          .select("id")
          .eq("owner_id", user.id)
          .maybeSingle();
        if (organization) {
          const [eventsResult, ordersResult] = await Promise.all([
            supabase
              .from("events")
              .select("id", { count: "exact", head: true })
              .eq("organization_id", organization.id),
            supabase
              .from("orders")
              .select("id,total,status,event_id", { count: "exact" })
              .eq("status", "paid"),
          ]);
          const ownEventIds = await supabase
            .from("events")
            .select("id")
            .eq("organization_id", organization.id);
          const ids = (ownEventIds.data || []).map((event) => event.id);
          const ownOrders = (ordersResult.data || []).filter((order) =>
            ids.includes(order.event_id),
          );
          setMetrics({
            eventCount: eventsResult.count || 0,
            ticketCount: ownOrders.length,
            gross: ownOrders.reduce(
              (sum, order) => sum + Number(order.total || 0),
              0,
            ),
          });
        }
      } catch {
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);
  async function logout() {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      await fetch("/auth/logout", { method: "POST", cache: "no-store" });
      const { createClient } = await import("@/lib/supabase/client");
      await createClient().auth.signOut();
    }
    localStorage.removeItem("sb-plnwicdhuizhjklfywnl-auth-token");
    localStorage.removeItem("tixora-team");
    localStorage.removeItem("tixora-settings");
    localStorage.removeItem("tixora-bank-account");
    router.replace("/login");
  }
  const displayName =
    profile.full_name?.trim() || profile.email?.split("@")[0] || "Organizer";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const titleCase = displayName
    .split(/\s+/)
    .map((name) => name.charAt(0).toLocaleUpperCase() + name.slice(1))
    .join(" ");

  return (
    <div className="dashboard-shell">
      <DashboardSidebar active="overview" />
      <main className="dashboard-main">
        <header className="dashboard-header dashboard-topbar">
          <div>
            <span>Good morning,</span>
            <h1>{titleCase}</h1>
          </div>
          <div>
            <button className="icon-button">
              <Bell size={19} />
            </button>
            <Link className="create-button" href="/dashboard/events/new">
              <Plus size={17} /> Create event
            </Link>
          </div>
        </header>
        {loading ? (
          <CardSkeleton count={3} />
        ) : (
          <section className="kpi-grid">
            <div className="kpi-card">
              <span>Available balance</span>
              <strong>₦0</strong>
              <small>
                <TrendingUp size={13} /> No payout activity
              </small>
            </div>
            <div className="kpi-card">
              <span>Tickets sold</span>
              <strong>{metrics.ticketCount}</strong>
              <small>
                <Users size={13} /> Across {metrics.eventCount} events
              </small>
            </div>
            <div className="kpi-card">
              <span>Gross revenue</span>
              <strong>₦{metrics.gross.toLocaleString()}</strong>
              <small>
                {metrics.gross ? "Real Supabase sales" : "No sales yet"}
              </small>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
