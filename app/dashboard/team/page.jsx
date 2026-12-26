"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2, Users, X } from "lucide-react";
import DashboardSidebar from "@/components/DashboardSidebar";

export default function TeamPage() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [eventId, setEventId] = useState("");
  const [events, setEvents] = useState([]);
  const [message, setMessage] = useState("");
  const [members, setMembers] = useState([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("tixora-team") || "null");
      if (saved) setMembers(saved);
    } catch {}
    async function loadTeam() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const { data: organization } = await supabase
          .from("organizations")
          .select("id")
          .eq("owner_id", user.id)
          .maybeSingle();
        if (!organization) return;
        const { data: eventRows } = await supabase
          .from("events")
          .select("id,title")
          .eq("organization_id", organization.id)
          .order("created_at", { ascending: false });
        setEvents(eventRows || []);
        if (eventRows?.[0]) {
          setEventId(eventRows[0].id);
          const { data: team } = await supabase.rpc("get_event_team", {
            p_event_id: eventRows[0].id,
          });
          if (team)
            setMembers(
              team.map((member) => ({
                id: member.profile_id,
                name: member.full_name || member.email,
                email: member.email,
                role: `Scanner · ${eventRows[0].title}`,
                avatar: (member.full_name || member.email)
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase(),
              })),
            );
        }
      } catch {}
    }
    loadTeam();
  }, []);

  async function invite(event) {
    event.preventDefault();
    const normalized = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) {
      setMessage("Enter a valid email address.");
      return;
    }
    if (members.some((member) => member.email.toLowerCase() === normalized)) {
      setMessage("This person is already on the team.");
      return;
    }
    if (!eventId) {
      setMessage("Create an event before inviting a scanner.");
      return;
    }
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error } = await supabase.rpc("invite_event_scanner", {
        p_event_id: eventId,
        p_email: normalized,
      });
      if (error) throw error;
      const selectedEvent = events.find((item) => item.id === eventId);
      const member = {
        id: data,
        name: normalized.split("@")[0],
        email: normalized,
        role: `Scanner · ${selectedEvent?.title || "Assigned event"}`,
        avatar: normalized.slice(0, 2).toUpperCase(),
      };
      const next = [...members, member];
      setMembers(next);
      localStorage.setItem("tixora-team", JSON.stringify(next));
      setEmail("");
      setOpen(false);
      setMessage(`Scanner assigned to ${selectedEvent?.title || "event"}.`);
      return;
    } catch (error) {
      setMessage(error.message || "Could not assign scanner.");
      return;
    }
  }

  async function remove(index) {
    if (index === 0) return;
    const member = members[index];
    if (eventId && member?.id) {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        await supabase.rpc("remove_event_scanner", {
          p_event_id: eventId,
          p_profile_id: member.id,
        });
      } catch {}
    }
    const next = members.filter((_, memberIndex) => memberIndex !== index);
    setMembers(next);
    localStorage.setItem("tixora-team", JSON.stringify(next));
  }

  return (
    <div className="dashboard-shell">
      <DashboardSidebar active="team" />
      <main className="dashboard-main">
        <Link className="back-link" href="/dashboard">
          <ArrowLeft size={17} /> Dashboard
        </Link>
        <header className="dashboard-header">
          <div>
            <span>Event staff</span>
            <h1>Team</h1>
          </div>
          <button
            className="create-button"
            onClick={() => {
              setMessage("");
              setOpen(true);
            }}
          >
            <Plus size={17} /> Invite scanner
          </button>
        </header>
        {message && <div className="action-toast">{message}</div>}
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Team members</h2>
              <p>People with access to your events</p>
            </div>
          </div>
          {members.map((member, index) => (
            <div className="dashboard-event" key={`${member.email}-${index}`}>
              <div className="avatar">{member.avatar}</div>
              <div>
                <strong>
                  {member.name
                    .split(/\s+/)
                    .map(
                      (name) =>
                        name.charAt(0).toLocaleUpperCase() + name.slice(1),
                    )
                    .join(" ")}
                </strong>
                <span>{member.email}</span>
              </div>
              <span className="status">{member.role}</span>
              {index > 0 && (
                <button
                  className="remove-member"
                  onClick={() => remove(index)}
                  aria-label={`Remove ${member.name}`}
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </section>
      </main>
      {open && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <form className="modal-card" onSubmit={invite}>
            <div className="modal-heading">
              <h2>Invite gate scanner</h2>
              <button type="button" onClick={() => setOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="scanner@example.com"
              />
            </label>
            <label>
              Assigned event
              <select
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
              >
                <option value="">Select event</option>
                {events.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            <button className="pay-button" type="submit">
              Assign scanner
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
