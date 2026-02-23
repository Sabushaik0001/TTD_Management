"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { adminGetAllBookings, adminCancelBooking, adminAvailabilitySummary } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CsvExportButton } from "@/components/csv-export-button";
import { ArrowLeft, RefreshCw, XCircle, Search, BarChart2, Users, Clock, Infinity } from "lucide-react";

interface Person { id: number; name: string; gender: string; age: number; aadhar_number: string; mobile_number: string; }
interface Booking {
  id: number; booking_reference_id: string; darshan_type: string; slot_time: string | null;
  darshan_date: string; number_of_persons: number; status: string; username: string;
  created_at: string; updated_at: string; persons: Person[];
}
interface SummaryDay {
  date: string;
  protocol: { status: string; capacity: string };
  vip: { status: string; booked: number; capacity: number; remaining: number };
  supadhama: { status: string; booked: number; capacity: number; remaining: number };
}

const statusVariant: Record<string, "success" | "destructive" | "warning" | "outline"> = {
  BOOKED: "success", CANCELLED: "destructive", RESCHEDULED: "warning",
};

function addDays(base: string, n: number) {
  const d = new Date(base + "T00:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0];
}

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) +
    " " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
}

function vipColor(remaining: number) {
  if (remaining >= 6) return "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300";
  if (remaining >= 3) return "bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300";
  if (remaining >= 1) return "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400";
  return "bg-red-200 dark:bg-red-900/50 text-red-900 dark:text-red-300 font-bold";
}
function supColor(remaining: number) {
  if (remaining >= 3) return "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300";
  if (remaining === 2) return "bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300";
  if (remaining === 1) return "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400";
  return "bg-red-200 dark:bg-red-900/50 text-red-900 dark:text-red-300 font-bold";
}

export default function AdminPage() {
  const { username, role } = useAuth();
  const router = useRouter();
  const today = new Date().toISOString().split("T")[0];

  const [activeTab, setActiveTab] = useState<"bookings" | "summary">("bookings");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filtered, setFiltered] = useState<Booking[]>([]);
  const [search, setSearch] = useState("");
  const [summary, setSummary] = useState<SummaryDay[]>([]);
  const [summaryStart, setSummaryStart] = useState(today);
  const [summaryEnd, setSummaryEnd] = useState(addDays(today, 6));
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!username) { router.replace("/login"); return; }
    if (role !== "admin") { router.replace("/dashboard"); return; }
    fetchBookings();
  }, [username, role]);

  useEffect(() => {
    const term = search.toLowerCase();
    setFiltered(
      term
        ? bookings.filter(
            (b) =>
              b.booking_reference_id.toLowerCase().includes(term) ||
              b.username.toLowerCase().includes(term) ||
              b.darshan_type.toLowerCase().includes(term) ||
              b.darshan_date.includes(term)
          )
        : bookings
    );
  }, [search, bookings]);

  const fetchBookings = async () => {
    setLoading(true);
    try { const res = await adminGetAllBookings(username!); setBookings(res.data); }
    finally { setLoading(false); }
  };

  const fetchSummary = async () => {
    setLoading(true);
    try { const res = await adminAvailabilitySummary(username!, summaryStart, summaryEnd); setSummary(res.data); }
    finally { setLoading(false); }
  };

  const handleCancel = async (id: number) => {
    if (!confirm("Cancel this booking?")) return;
    setActionLoading(true);
    try {
      await adminCancelBooking(id, username!);
      setMessage({ type: "success", text: "Booking cancelled." });
      fetchBookings();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      setMessage({ type: "error", text: err.response?.data?.detail || "Failed." });
    } finally { setActionLoading(false); }
  };

  // CSV data
  const csvBookings = filtered.map((b) => ({
    "Reference ID": b.booking_reference_id,
    "Username": b.username,
    "Darshan Type": b.darshan_type,
    "Date": b.darshan_date,
    "Slot Time": b.slot_time || "—",
    "Persons": b.number_of_persons,
    "Status": b.status,
    "Contact Phone": b.persons[0] ? "+91" + b.persons[0].mobile_number : "—",
    "Created At": formatDateTime(b.created_at),
  }));

  if (!username || role !== "admin") return null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <Button variant="ghost" className="mb-4 gap-1 dark:text-gray-300" onClick={() => router.push("/dashboard")}>
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Button>

      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[#003366] dark:text-gray-100">Admin Control Panel</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Full administrative access — all bookings & availability</p>
        </div>
        <span className="bg-[#003366] text-[#C5A100] text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-widest">
          Admin
        </span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200 dark:border-slate-700 mb-6">
        {([["bookings", "All Bookings", Users], ["summary", "Availability Summary", BarChart2]] as const).map(([tab, label, Icon]) => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setMessage(null); if (tab === "summary") fetchSummary(); }}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              activeTab === tab
                ? "border-[#003366] dark:border-blue-400 text-[#003366] dark:text-blue-400"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {message && (
        <div className={`mb-4 px-4 py-2 rounded-lg text-sm border ${
          message.type === "success"
            ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-800 dark:text-green-300"
            : "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400"
        }`}>{message.text}</div>
      )}

      {/* ── All Bookings ── */}
      {activeTab === "bookings" && (
        <div>
          <div className="flex gap-3 mb-4 flex-col sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input placeholder="Search by reference, username, type, date..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <CsvExportButton data={csvBookings} filename={`all_bookings_${today}.csv`} label="Export CSV" />
              <Button variant="outline" onClick={fetchBookings} className="gap-2 dark:border-slate-600 dark:text-gray-300 whitespace-nowrap">
                <RefreshCw className="w-4 h-4" /> Refresh
              </Button>
            </div>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
            Showing {filtered.length} of {bookings.length} bookings
          </p>

          {loading ? (
            <p className="text-gray-400 dark:text-gray-500 text-center py-12">Loading...</p>
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="gov-table-header">
                      {["Reference ID", "User", "Darshan Type", "Date", "Persons", "Status", "Contact", "Created At", "Actions"].map((h) => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((b, i) => (
                      <tr key={b.id} className={i % 2 === 0 ? "gov-table-row-even" : "gov-table-row-odd"}>
                        <td className="px-4 py-3 font-mono text-xs font-bold text-[#003366] dark:text-blue-300 whitespace-nowrap">{b.booking_reference_id}</td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{b.username}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-medium dark:text-gray-200">{b.darshan_type}</span>
                          {b.slot_time && <span className="text-gray-400 text-xs ml-1">({b.slot_time})</span>}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300 whitespace-nowrap">
                          {new Date(b.darshan_date + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{b.number_of_persons}</td>
                        <td className="px-4 py-3"><Badge variant={statusVariant[b.status] || "outline"}>{b.status}</Badge></td>
                        <td className="px-4 py-3 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                          {b.persons[0] ? "+91 " + b.persons[0].mobile_number : "—"}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{formatDateTime(b.created_at)}</span>
                        </td>
                        <td className="px-4 py-3">
                          {b.status !== "CANCELLED" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1 text-xs border-red-300 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                              disabled={actionLoading}
                              onClick={() => handleCancel(b.id)}
                            >
                              <XCircle className="w-3 h-3" /> Cancel
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filtered.length === 0 && <p className="text-center text-gray-400 dark:text-gray-600 py-8">No bookings found.</p>}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ── Availability Summary ── */}
      {activeTab === "summary" && (
        <div>
          <Card className="mb-5">
            <CardContent className="p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row gap-3 items-end">
                <div className="space-y-1.5 flex-1"><Label>From</Label><Input type="date" value={summaryStart} onChange={(e) => setSummaryStart(e.target.value)} /></div>
                <div className="space-y-1.5 flex-1"><Label>To</Label><Input type="date" value={summaryEnd} min={summaryStart} onChange={(e) => setSummaryEnd(e.target.value)} /></div>
                <Button onClick={fetchSummary} disabled={loading} className="gap-2"><Search className="w-4 h-4" />{loading ? "Loading..." : "Generate"}</Button>
              </div>
            </CardContent>
          </Card>

          {/* Summary legend */}
          {summary.length > 0 && (
            <div className="flex flex-wrap gap-3 mb-4">
              {[["bg-green-500", "Plenty"], ["bg-orange-500", "Limited"], ["bg-red-500", "Critical"], ["bg-red-700", "FULL"]].map(([c, l]) => (
                <div key={l} className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400"><span className={`w-3 h-3 rounded-full ${c}`} /> {l}</div>
              ))}
            </div>
          )}

          {summary.length > 0 && (
            <Card className="overflow-hidden">
              <CardHeader><CardTitle className="text-[#003366] dark:text-gray-100 text-base">Capacity Summary</CardTitle></CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="gov-table-header">
                      <th className="text-left px-4 py-3 text-xs font-semibold uppercase">Date</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold uppercase">Protocol</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold uppercase">VIP (Cap: 12)</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold uppercase">Supadhama (Cap: 6)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.map((day, i) => (
                      <tr key={day.date} className={i % 2 === 0 ? "gov-table-row-even" : "gov-table-row-odd"}>
                        <td className="px-4 py-3 font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                          {new Date(day.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" })}
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-xs text-blue-700 dark:text-blue-300 font-medium flex items-center gap-1">
                            <Infinity className="w-3 h-3" /> Unlimited
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${vipColor(day.vip.remaining)}`}>
                            {day.vip.remaining === 0 ? "FULL" : `${day.vip.remaining} left`}
                          </span>
                          <span className="text-xs text-gray-400 dark:text-gray-500 ml-2">{day.vip.booked}/{day.vip.capacity}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${supColor(day.supadhama.remaining)}`}>
                            {day.supadhama.remaining === 0 ? "FULL" : `${day.supadhama.remaining} left`}
                          </span>
                          <span className="text-xs text-gray-400 dark:text-gray-500 ml-2">{day.supadhama.booked}/{day.supadhama.capacity}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {summary.length === 0 && !loading && (
            <div className="text-center py-12 text-gray-400 dark:text-gray-600">
              Select a date range and click &ldquo;Generate&rdquo;
            </div>
          )}
        </div>
      )}
    </div>
  );
}
