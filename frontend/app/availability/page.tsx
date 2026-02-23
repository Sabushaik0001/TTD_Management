"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { getAvailability, adminAvailabilitySummary } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Search, Infinity } from "lucide-react";

// ─── Types ───────────────────────────────────────────────
interface SimpleDay { date: string; protocol: string; vip: string; supadhama: string; }
interface DetailDay {
  date: string;
  protocol: { status: string; capacity: string };
  vip: { status: string; booked: number; capacity: number; remaining: number };
  supadhama: { status: string; booked: number; capacity: number; remaining: number };
}

// ─── Color helpers ────────────────────────────────────────
function vipColor(remaining: number) {
  if (remaining >= 6) return { bg: "bg-green-100 dark:bg-green-900/30", text: "text-green-800 dark:text-green-300", dot: "bg-green-500" };
  if (remaining >= 3) return { bg: "bg-orange-100 dark:bg-orange-900/30", text: "text-orange-800 dark:text-orange-300", dot: "bg-orange-500" };
  if (remaining >= 1) return { bg: "bg-red-100 dark:bg-red-900/30", text: "text-red-800 dark:text-red-400", dot: "bg-red-500" };
  return { bg: "bg-red-200 dark:bg-red-900/50", text: "text-red-900 dark:text-red-300 font-bold", dot: "bg-red-700" };
}
function supColor(remaining: number) {
  if (remaining >= 3) return { bg: "bg-green-100 dark:bg-green-900/30", text: "text-green-800 dark:text-green-300", dot: "bg-green-500" };
  if (remaining === 2) return { bg: "bg-orange-100 dark:bg-orange-900/30", text: "text-orange-800 dark:text-orange-300", dot: "bg-orange-500" };
  if (remaining === 1) return { bg: "bg-red-100 dark:bg-red-900/30", text: "text-red-800 dark:text-red-400", dot: "bg-red-500" };
  return { bg: "bg-red-200 dark:bg-red-900/50", text: "text-red-900 dark:text-red-300 font-bold", dot: "bg-red-700" };
}
function simpleColor(status: string) {
  return status === "Available"
    ? { bg: "bg-green-100 dark:bg-green-900/30", text: "text-green-800 dark:text-green-300", dot: "bg-green-500" }
    : { bg: "bg-red-200 dark:bg-red-900/50", text: "text-red-900 dark:text-red-300 font-bold", dot: "bg-red-700" };
}

function SlotBadge({ label, remaining, total, color }: { label: string; remaining?: number; total?: number; color: ReturnType<typeof vipColor> }) {
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${color.bg}`}>
      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${color.dot}`} />
      <div>
        <span className={`text-xs font-semibold ${color.text}`}>{label}</span>
        {remaining !== undefined && total !== undefined && (
          <span className="text-xs text-gray-500 dark:text-gray-400 ml-1.5">
            {remaining === 0 ? "FULL" : `${remaining}/${total} avail.`}
          </span>
        )}
        {remaining === undefined && <span className={`text-xs ml-1.5 ${color.text}`}>{label === "Available" || label === "Full" ? "" : label}</span>}
      </div>
    </div>
  );
}

function addDays(base: string, n: number) {
  const d = new Date(base + "T00:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0];
}

export default function AvailabilityPage() {
  const { username, role } = useAuth();
  const router = useRouter();
  const today = new Date().toISOString().split("T")[0];
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(addDays(today, 6));
  const [simpleData, setSimpleData] = useState<SimpleDay[]>([]);
  const [detailData, setDetailData] = useState<DetailDay[]>([]);
  const [loading, setLoading] = useState(false);
  const isAdmin = role === "admin";

  useEffect(() => {
    if (!username) router.replace("/login");
  }, [username, router]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        const res = await adminAvailabilitySummary(username!, startDate, endDate);
        setDetailData(res.data);
        setSimpleData([]);
      } else {
        const res = await getAvailability(startDate, endDate);
        setSimpleData(res.data);
        setDetailData([]);
      }
    } finally { setLoading(false); }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (username) loadData(); }, [username]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <Button variant="ghost" className="mb-4 gap-1 dark:text-gray-300" onClick={() => router.push("/dashboard")}>
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Button>
      <h2 className="text-2xl font-bold text-[#003366] dark:text-gray-100 mb-6">
        Darshan Availability {isAdmin && <span className="text-sm font-normal text-[#C5A100] ml-2">(Admin — Full Counts)</span>}
      </h2>

      {/* Controls */}
      <Card className="mb-6">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="space-y-1.5 flex-1">
              <Label>From Date</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-1.5 flex-1">
              <Label>To Date</Label>
              <Input type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
            <Button onClick={loadData} disabled={loading} className="gap-2">
              <Search className="w-4 h-4" /> {loading ? "Loading..." : "Check Availability"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Legend for admin */}
      {isAdmin && (
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400"><span className="w-3 h-3 rounded-full bg-green-500" /> Plenty available</div>
          <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400"><span className="w-3 h-3 rounded-full bg-orange-500" /> Limited slots</div>
          <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400"><span className="w-3 h-3 rounded-full bg-red-500" /> Very few slots</div>
          <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400"><span className="w-3 h-3 rounded-full bg-red-700" /> FULL</div>
        </div>
      )}

      {/* ── Admin detail view ── */}
      {isAdmin && detailData.length > 0 && (
        <>
          {/* Calendar-style cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mb-8">
            {detailData.map((day) => {
              const vc = vipColor(day.vip.remaining);
              const sc = supColor(day.supadhama.remaining);
              return (
                <Card key={day.date}>
                  <CardContent className="p-4">
                    <p className="text-xs font-bold text-[#003366] dark:text-blue-300 mb-3">
                      {new Date(day.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}
                    </p>
                    <div className="space-y-2">
                      {/* Protocol */}
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30">
                        <Infinity className="w-3 h-3 text-blue-600 dark:text-blue-300 flex-shrink-0" />
                        <span className="text-xs font-semibold text-blue-800 dark:text-blue-300">Protocol — Unlimited</span>
                      </div>
                      {/* VIP */}
                      <div className={`px-3 py-1.5 rounded-lg ${vc.bg}`}>
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${vc.dot}`} />
                          <span className={`text-xs font-semibold ${vc.text}`}>VIP</span>
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 ml-4">
                          {day.vip.remaining === 0 ? "FULL" : `${day.vip.remaining} left`} · {day.vip.booked}/{day.vip.capacity} booked
                        </div>
                      </div>
                      {/* Supadhama */}
                      <div className={`px-3 py-1.5 rounded-lg ${sc.bg}`}>
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${sc.dot}`} />
                          <span className={`text-xs font-semibold ${sc.text}`}>Supadhama</span>
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 ml-4">
                          {day.supadhama.remaining === 0 ? "FULL" : `${day.supadhama.remaining} left`} · {day.supadhama.booked}/{day.supadhama.capacity} booked
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Admin detail table */}
          <Card>
            <CardHeader><CardTitle className="text-[#003366] dark:text-gray-100 text-base">Capacity Table</CardTitle></CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="gov-table-header">
                      {["Date", "Protocol", "VIP (Cap: 12)", "Supadhama (Cap: 6)"].map((h) => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {detailData.map((day, i) => {
                      const vc = vipColor(day.vip.remaining);
                      const sc = supColor(day.supadhama.remaining);
                      return (
                        <tr key={day.date} className={i % 2 === 0 ? "gov-table-row-even" : "gov-table-row-odd"}>
                          <td className="px-4 py-3 font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                            {new Date(day.date + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                          </td>
                          <td className="px-4 py-3">
                            <span className="flex items-center gap-1.5 text-xs text-blue-700 dark:text-blue-300 font-medium">
                              <Infinity className="w-3 h-3" /> Unlimited
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${vc.bg} ${vc.text}`}>
                              {day.vip.remaining === 0 ? "FULL" : `${day.vip.remaining} avail.`}
                            </span>
                            <span className="text-xs text-gray-400 dark:text-gray-500 ml-2">{day.vip.booked}/{day.vip.capacity} booked</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${sc.bg} ${sc.text}`}>
                              {day.supadhama.remaining === 0 ? "FULL" : `${day.supadhama.remaining} avail.`}
                            </span>
                            <span className="text-xs text-gray-400 dark:text-gray-500 ml-2">{day.supadhama.booked}/{day.supadhama.capacity} booked</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* ── Simple user view ── */}
      {!isAdmin && simpleData.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mb-8">
            {simpleData.map((day) => {
              const vc = simpleColor(day.vip);
              const sc = simpleColor(day.supadhama);
              return (
                <Card key={day.date}>
                  <CardContent className="p-4">
                    <p className="text-xs font-bold text-[#003366] dark:text-blue-300 mb-3">
                      {new Date(day.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}
                    </p>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30">
                        <Infinity className="w-3 h-3 text-blue-600 dark:text-blue-300" />
                        <span className="text-xs font-semibold text-blue-800 dark:text-blue-300">Protocol — Unlimited</span>
                      </div>
                      <SlotBadge label={`VIP · ${day.vip}`} color={vc} />
                      <SlotBadge label={`Supadhama · ${day.supadhama}`} color={sc} />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader><CardTitle className="text-[#003366] dark:text-gray-100 text-base">Availability Table</CardTitle></CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="gov-table-header">
                      {["Date", "Protocol", "VIP (06:00)", "Supadhama (15:00)"].map((h) => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {simpleData.map((day, i) => {
                      const vc = simpleColor(day.vip);
                      const sc = simpleColor(day.supadhama);
                      return (
                        <tr key={day.date} className={i % 2 === 0 ? "gov-table-row-even" : "gov-table-row-odd"}>
                          <td className="px-4 py-3 font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                            {new Date(day.date + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                          </td>
                          <td className="px-4 py-3"><span className="text-xs text-blue-700 dark:text-blue-300 font-medium flex items-center gap-1"><Infinity className="w-3 h-3" /> Unlimited</span></td>
                          <td className="px-4 py-3"><span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${vc.bg} ${vc.text}`}>{day.vip}</span></td>
                          <td className="px-4 py-3"><span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${sc.bg} ${sc.text}`}>{day.supadhama}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {(simpleData.length === 0 && detailData.length === 0 && !loading) && (
        <div className="text-center py-12 text-gray-400 dark:text-gray-600">
          Select a date range and click &ldquo;Check Availability&rdquo;
        </div>
      )}
    </div>
  );
}
