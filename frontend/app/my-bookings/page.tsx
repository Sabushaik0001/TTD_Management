"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { getMyBookings, cancelBooking, rescheduleBooking } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CsvExportButton } from "@/components/csv-export-button";
import { ArrowLeft, RefreshCw, XCircle, Calendar, Phone, Clock } from "lucide-react";

interface Person {
  id: number; name: string; gender: string; age: number; aadhar_number: string; mobile_number: string;
}
interface Booking {
  id: number;
  booking_reference_id: string;
  darshan_type: string;
  slot_time: string | null;
  darshan_date: string;
  number_of_persons: number;
  status: string;
  username: string;
  created_at: string;
  updated_at: string;
  persons: Person[];
}

const statusVariant: Record<string, "success" | "destructive" | "warning" | "outline"> = {
  BOOKED: "success",
  CANCELLED: "destructive",
  RESCHEDULED: "warning",
};

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) +
    " " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
}

function formatDateDisplay(date: string) {
  return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
}

export default function MyBookingsPage() {
  const { username } = useAuth();
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [rescheduleId, setRescheduleId] = useState<number | null>(null);
  const [newDate, setNewDate] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchBookings = async () => {
    if (!username) return;
    setLoading(true);
    try { const res = await getMyBookings(username); setBookings(res.data); }
    finally { setLoading(false); }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!username) { router.replace("/login"); return; }
    fetchBookings();
  }, [username]);

  const handleCancel = async (id: number) => {
    if (!confirm("Are you sure you want to cancel this booking?")) return;
    setActionLoading(true);
    try {
      await cancelBooking(id, username!);
      setMessage({ type: "success", text: "Booking cancelled successfully." });
      fetchBookings();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      setMessage({ type: "error", text: err.response?.data?.detail || "Failed to cancel." });
    } finally { setActionLoading(false); }
  };

  const handleReschedule = async () => {
    if (!rescheduleId || !newDate) return;
    setActionLoading(true);
    try {
      await rescheduleBooking(rescheduleId, username!, newDate);
      setMessage({ type: "success", text: "Booking rescheduled successfully." });
      setRescheduleId(null); setNewDate("");
      fetchBookings();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      setMessage({ type: "error", text: err.response?.data?.detail || "Failed to reschedule." });
    } finally { setActionLoading(false); }
  };

  // Build CSV data
  const csvData = bookings.map((b) => ({
    "Booking Reference ID": b.booking_reference_id,
    "Darshan Type": b.darshan_type,
    "Date": b.darshan_date,
    "Slot Time": b.slot_time || "—",
    "Number of Persons": b.number_of_persons,
    "Status": b.status,
    "Contact Phone": b.persons[0] ? "+91" + b.persons[0].mobile_number : "—",
    "Created At": formatDateTime(b.created_at),
  }));

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Button variant="ghost" className="mb-4 gap-1 dark:text-gray-300" onClick={() => router.push("/dashboard")}>
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Button>

      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h2 className="text-2xl font-bold text-[#003366] dark:text-gray-100">My Bookings</h2>
        <div className="flex gap-2">
          <CsvExportButton
            data={csvData}
            filename={`my_bookings_${username}_${today}.csv`}
            label="Download CSV"
          />
          <Button variant="outline" size="sm" onClick={fetchBookings} className="gap-2 dark:border-slate-600 dark:text-gray-300">
            <RefreshCw className="w-4 h-4" /> Refresh
          </Button>
        </div>
      </div>

      {message && (
        <div className={`mb-4 px-4 py-2 rounded-lg text-sm border ${
          message.type === "success"
            ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-800 dark:text-green-300"
            : "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400"
        }`}>
          {message.text}
        </div>
      )}

      {loading ? (
        <p className="text-gray-500 dark:text-gray-400 text-center py-12">Loading bookings...</p>
      ) : bookings.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <p className="text-gray-500 dark:text-gray-400">No bookings found.</p>
            <Button className="mt-4" onClick={() => router.push("/book")}>Book a Darshan</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <Card key={b.id}>
              <CardContent className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    {/* Reference + status */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-bold text-[#003366] dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded">
                        {b.booking_reference_id}
                      </span>
                      <Badge variant={statusVariant[b.status] || "outline"}>{b.status}</Badge>
                    </div>

                    {/* Darshan type */}
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      <strong>{b.darshan_type}</strong> Darshan
                      {b.slot_time && <span className="text-gray-400 dark:text-gray-500 ml-1"> · {b.slot_time}</span>}
                    </p>

                    {/* Date */}
                    <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                      {formatDateDisplay(b.darshan_date)}
                    </p>

                    {/* Contact phone */}
                    {b.persons[0] && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 flex-shrink-0" />
                        Contact: +91 {b.persons[0].mobile_number}
                      </p>
                    )}

                    {/* Created at */}
                    <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
                      <Clock className="w-3 h-3 flex-shrink-0" />
                      Booked: {formatDateTime(b.created_at)}
                    </p>

                    <p className="text-xs text-gray-500 dark:text-gray-400">{b.number_of_persons} Pilgrim(s)</p>

                    {/* Persons list */}
                    <div className="mt-1 space-y-0.5 border-t dark:border-slate-700 pt-2">
                      {b.persons.map((p) => (
                        <p key={p.id} className="text-xs text-gray-500 dark:text-gray-400">
                          {p.name} ({p.gender}, {p.age}) · Aadhar: {p.aadhar_number}
                        </p>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  {b.status !== "CANCELLED" && (
                    <div className="flex gap-2 sm:flex-col flex-shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 text-xs border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-400 dark:hover:bg-amber-900/20"
                        onClick={() => { setRescheduleId(b.id); setMessage(null); }}
                      >
                        <RefreshCw className="w-3 h-3" /> Reschedule
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 text-xs border-red-300 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                        disabled={actionLoading}
                        onClick={() => { setMessage(null); handleCancel(b.id); }}
                      >
                        <XCircle className="w-3 h-3" /> Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Reschedule Dialog */}
      <Dialog open={!!rescheduleId} onOpenChange={() => setRescheduleId(null)}>
        <DialogContent className="dark:bg-slate-800">
          <DialogHeader>
            <DialogTitle className="dark:text-gray-100">Reschedule Booking</DialogTitle>
            <DialogDescription className="dark:text-gray-400">Select a new date for this darshan appointment.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 mt-2">
            <Label>New Date</Label>
            <Input type="date" min={new Date().toISOString().split("T")[0]} value={newDate} onChange={(e) => setNewDate(e.target.value)} />
          </div>
          <div className="flex gap-3 mt-4">
            <Button variant="outline" className="flex-1 dark:border-slate-600" onClick={() => setRescheduleId(null)}>Cancel</Button>
            <Button className="flex-1" onClick={handleReschedule} disabled={!newDate || actionLoading}>
              {actionLoading ? "Rescheduling..." : "Confirm Reschedule"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
