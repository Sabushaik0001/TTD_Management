"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { createBooking, getAvailability } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { CheckCircle2, Plus, Trash2, ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Filter } from "lucide-react";

// ─── Types ───────────────────────────────────────────────
type AvailMap = Record<string, { vip: string; supadhama: string }>;

const DARSHAN_TYPES = [
  { name: "Protocol", slot: "—", capacity: "Unlimited", color: "border-blue-400 bg-blue-50 dark:bg-blue-900/30 dark:border-blue-600" },
  { name: "VIP", slot: "06:00 AM", capacity: "Max 12 persons/day", color: "border-[#C5A100] bg-amber-50 dark:bg-amber-900/30 dark:border-amber-600" },
  { name: "Supadhama", slot: "03:00 PM", capacity: "Max 6 persons/day", color: "border-purple-400 bg-purple-50 dark:bg-purple-900/30 dark:border-purple-600" },
];

const BLANK_PERSON = { name: "", aadhar_number: "", mobile_number: "", gender: "Male", age: "" };
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const today = new Date().toISOString().split("T")[0];

function formatDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(base: string, n: number) {
  const d = new Date(base + "T00:00:00");
  d.setDate(d.getDate() + n);
  return formatDate(d);
}

// ─── Calendar Component ───────────────────────────────────
function MonthCalendar({
  year, month, availability, selectedDate, selectedType, onSelect,
}: {
  year: number; month: number; availability: AvailMap; selectedDate: string; selectedType: string | null;
  onSelect: (d: string) => void;
}) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = today;

  function isAvail(date: string) {
    if (!selectedType || selectedType === "Protocol") return true;
    const a = availability[date];
    if (!a) return true; // not fetched → assume available
    if (selectedType === "VIP") return a.vip !== "Full";
    if (selectedType === "Supadhama") return a.supadhama !== "Full";
    return true;
  }

  function isPast(date: string) { return date < todayStr; }

  const cells: (string | null)[] = Array(firstDay).fill(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push(dateStr);
  }

  return (
    <div>
      <div className="grid grid-cols-7 mb-1">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-center text-[10px] font-semibold text-gray-400 dark:text-gray-500 py-1">{w}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((date, i) => {
          if (!date) return <div key={i} />;
          const past = isPast(date);
          const avail = !past && isAvail(date);
          const selected = date === selectedDate;
          const inRange = availability[date] !== undefined;
          const day = new Date(date + "T00:00:00").getDate();

          return (
            <button
              key={date}
              disabled={past || !avail}
              onClick={() => onSelect(date)}
              title={date}
              className={[
                "aspect-square flex items-center justify-center rounded-lg text-xs font-medium transition-all",
                past ? "text-gray-300 dark:text-gray-600 cursor-not-allowed" :
                  !avail ? "bg-red-100 dark:bg-red-900/30 text-red-400 dark:text-red-500 cursor-not-allowed" :
                  selected ? "bg-[#003366] text-white shadow-md scale-110" :
                  inRange ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 hover:bg-[#003366]/20" :
                  "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700",
              ].join(" ")}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────
export default function BookPage() {
  const { username } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [persons, setPersons] = useState([{ ...BLANK_PERSON }]);
  const [availability, setAvailability] = useState<AvailMap>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<{ refId: string } | null>(null);
  const [error, setError] = useState("");

  // Calendar nav
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  // Filter bar
  const [filterStart, setFilterStart] = useState(today);
  const [filterEnd, setFilterEnd] = useState(addDays(today, 29));

  useEffect(() => {
    if (!username) router.replace("/login");
  }, [username, router]);

  const fetchAvailability = (start = filterStart, end = filterEnd) => {
    setLoading(true);
    getAvailability(start, end)
      .then((res) => {
        const map: AvailMap = {};
        res.data.forEach((d: { date: string; vip: string; supadhama: string }) => {
          map[d.date] = { vip: d.vip, supadhama: d.supadhama };
        });
        setAvailability(map);
      })
      .finally(() => setLoading(false));
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (step === 2) fetchAvailability(); }, [step]);

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1); }
    else setViewMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1); }
    else setViewMonth((m) => m + 1);
  };

  const addPerson = () => setPersons((p) => [...p, { ...BLANK_PERSON }]);
  const removePerson = (i: number) => setPersons((p) => p.filter((_, idx) => idx !== i));
  const updatePerson = (i: number, field: string, val: string) =>
    setPersons((p) => p.map((p2, idx) => (idx === i ? { ...p2, [field]: val } : p2)));

  const handleSubmit = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await createBooking(username!, {
        darshan_type: selectedType,
        darshan_date: selectedDate,
        persons: persons.map((p) => ({ ...p, age: Number(p.age) })),
      });
      setSuccess({ refId: res.data.booking_reference_id });
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      setError(err.response?.data?.detail || "Booking failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const STEPS = ["Darshan Type", "Select Date", "Person Details", "Confirm"];

  if (!username) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <Button variant="ghost" className="mb-4 gap-1 dark:text-gray-300" onClick={() => router.push("/dashboard")}>
        <ArrowLeft className="w-4 h-4" /> Back
      </Button>

      <h2 className="text-2xl font-bold text-[#003366] dark:text-gray-100 mb-6">Book Darshan Appointment</h2>

      {/* Step indicator */}
      <div className="flex items-center gap-1.5 mb-8 overflow-x-auto pb-1">
        {STEPS.map((label, i) => (
          <div key={i} className="flex items-center gap-1.5 flex-shrink-0">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
              step > i + 1 ? "bg-green-600 text-white" : step === i + 1 ? "bg-[#003366] text-white" : "bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-gray-400"
            }`}>
              {step > i + 1 ? "✓" : i + 1}
            </div>
            <span className={`text-xs font-medium hidden sm:block ${step === i + 1 ? "text-[#003366] dark:text-blue-300" : "text-gray-400"}`}>{label}</span>
            {i < 3 && <div className="w-5 h-px bg-gray-300 dark:bg-gray-600" />}
          </div>
        ))}
      </div>

      {/* ─── Step 1: Darshan Type ─── */}
      {step === 1 && (
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Select the type of darshan you wish to book.</p>
          {DARSHAN_TYPES.map((dt) => (
            <button
              key={dt.name}
              onClick={() => setSelectedType(dt.name)}
              className={`w-full text-left border-2 rounded-xl p-4 transition-all ${
                selectedType === dt.name ? dt.color + " border-opacity-100" : "border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-[#003366]/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-[#003366] dark:text-gray-100">{dt.name} Darshan</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                    Slot: <strong>{dt.slot}</strong> · {dt.capacity}
                  </p>
                </div>
                {selectedType === dt.name && <CheckCircle2 className="w-5 h-5 text-green-600" />}
              </div>
            </button>
          ))}
          <div className="flex justify-end mt-6">
            <Button onClick={() => setStep(2)} disabled={!selectedType}>
              Continue <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ─── Step 2: Date Picker ─── */}
      {step === 2 && (
        <div>
          {/* Filter bar */}
          <Card className="mb-4">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Filter className="w-4 h-4 text-[#003366] dark:text-blue-300" />
                <span className="text-sm font-semibold text-[#003366] dark:text-gray-200">Load Availability for Range</span>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 items-end">
                <div className="space-y-1 flex-1">
                  <Label className="text-xs">From</Label>
                  <Input type="date" value={filterStart} min={today} onChange={(e) => setFilterStart(e.target.value)} />
                </div>
                <div className="space-y-1 flex-1">
                  <Label className="text-xs">To</Label>
                  <Input type="date" value={filterEnd} min={filterStart} onChange={(e) => setFilterEnd(e.target.value)} />
                </div>
                <Button size="sm" onClick={() => fetchAvailability()} disabled={loading}>
                  {loading ? "Loading..." : "Apply Filter"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Calendar card */}
          <Card>
            <CardHeader className="pb-0 pt-4 px-4">
              {/* Month/Year navigation */}
              <div className="flex items-center justify-between">
                <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors">
                  <ChevronLeft className="w-5 h-5 text-[#003366] dark:text-gray-300" />
                </button>

                <div className="flex items-center gap-2">
                  <select
                    value={viewMonth}
                    onChange={(e) => setViewMonth(Number(e.target.value))}
                    className="text-sm font-semibold text-[#003366] dark:text-gray-100 bg-transparent border-0 cursor-pointer focus:ring-0 focus:outline-none"
                  >
                    {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
                  </select>
                  <select
                    value={viewYear}
                    onChange={(e) => setViewYear(Number(e.target.value))}
                    className="text-sm font-semibold text-[#003366] dark:text-gray-100 bg-transparent border-0 cursor-pointer focus:ring-0 focus:outline-none dark:bg-slate-800"
                  >
                    {Array.from({ length: 5 }, (_, i) => now.getFullYear() + i).map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors">
                  <ChevronRight className="w-5 h-5 text-[#003366] dark:text-gray-300" />
                </button>
              </div>

              {/* Legend */}
              <div className="flex gap-4 mt-3 mb-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400"><div className="w-3 h-3 rounded bg-green-400" /> Available</div>
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400"><div className="w-3 h-3 rounded bg-red-400" /> Full</div>
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400"><div className="w-3 h-3 rounded bg-[#003366]" /> Selected</div>
              </div>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <MonthCalendar
                year={viewYear}
                month={viewMonth}
                availability={availability}
                selectedDate={selectedDate}
                selectedType={selectedType}
                onSelect={setSelectedDate}
              />
            </CardContent>
          </Card>

          {selectedDate && (
            <p className="mt-3 text-sm text-[#003366] dark:text-blue-300 font-medium">
              Selected: {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </p>
          )}

          <div className="flex justify-between mt-4">
            <Button variant="outline" onClick={() => setStep(1)}><ArrowLeft className="mr-2 w-4 h-4" /> Back</Button>
            <Button onClick={() => setStep(3)} disabled={!selectedDate}>Continue <ArrowRight className="ml-2 w-4 h-4" /></Button>
          </div>
        </div>
      )}

      {/* ─── Step 3: Persons ─── */}
      {step === 3 && (
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Enter details for each pilgrim.</p>
          <div className="space-y-4">
            {persons.map((person, i) => (
              <Card key={i}>
                <CardHeader className="pb-2 pt-4 px-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold text-[#003366] dark:text-gray-200">Pilgrim {i + 1}</CardTitle>
                    {persons.length > 1 && (
                      <button onClick={() => removePerson(i)} className="text-red-500 hover:text-red-700 dark:text-red-400">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Full Name</Label>
                    <Input placeholder="As per Aadhar" value={person.name} onChange={(e) => updatePerson(i, "name", e.target.value)} required />
                  </div>
                  <div className="space-y-1">
                    <Label>Aadhar Number</Label>
                    <Input placeholder="12-digit" maxLength={12} value={person.aadhar_number} onChange={(e) => updatePerson(i, "aadhar_number", e.target.value.replace(/\D/g, ""))} required />
                  </div>
                  <div className="space-y-1">
                    <Label>Mobile Number</Label>
                    <Input placeholder="10-digit" maxLength={10} value={person.mobile_number} onChange={(e) => updatePerson(i, "mobile_number", e.target.value.replace(/\D/g, ""))} required />
                  </div>
                  <div className="space-y-1">
                    <Label>Gender</Label>
                    <select
                      className="flex h-10 w-full rounded-md border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#003366]"
                      value={person.gender}
                      onChange={(e) => updatePerson(i, "gender", e.target.value)}
                    >
                      <option>Male</option><option>Female</option><option>Other</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Age</Label>
                    <Input type="number" placeholder="Age" min={1} max={119} value={person.age} onChange={(e) => updatePerson(i, "age", e.target.value)} required />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <Button variant="outline" className="mt-3 gap-2 text-sm dark:border-slate-600" onClick={addPerson}>
            <Plus className="w-4 h-4" /> Add Another Pilgrim
          </Button>
          <div className="flex justify-between mt-6">
            <Button variant="outline" onClick={() => setStep(2)}><ArrowLeft className="mr-2 w-4 h-4" /> Back</Button>
            <Button onClick={() => setStep(4)} disabled={persons.some((p) => !p.name || !p.aadhar_number || !p.mobile_number || !p.age)}>
              Review Booking <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ─── Step 4: Confirm ─── */}
      {step === 4 && (
        <div>
          <Card className="border-2 border-[#003366]/20 dark:border-[#C5A100]/20">
            <CardHeader><CardTitle className="text-[#003366] dark:text-gray-100">Booking Summary</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <span className="text-gray-500 dark:text-gray-400">Darshan Type</span>
                <span className="font-semibold text-[#003366] dark:text-blue-300">{selectedType}</span>
                <span className="text-gray-500 dark:text-gray-400">Date</span>
                <span className="font-semibold dark:text-gray-100">
                  {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                </span>
                <span className="text-gray-500 dark:text-gray-400">Total Pilgrims</span>
                <span className="font-semibold dark:text-gray-100">{persons.length}</span>
                <span className="text-gray-500 dark:text-gray-400">Booked By</span>
                <span className="font-semibold dark:text-gray-100">{username}</span>
              </div>
              <div className="border-t dark:border-slate-600 pt-3">
                <p className="text-sm font-semibold text-[#003366] dark:text-gray-200 mb-2">Pilgrim Details</p>
                {persons.map((p, i) => (
                  <p key={i} className="text-sm text-gray-700 dark:text-gray-300 py-1 border-b dark:border-slate-700 last:border-0">
                    <strong>{i + 1}. {p.name}</strong> — {p.gender}, Age {p.age} · Aadhar: {p.aadhar_number} · +91 {p.mobile_number}
                  </p>
                ))}
              </div>
            </CardContent>
          </Card>

          {error && <div className="mt-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-2 rounded-lg text-sm">{error}</div>}

          <div className="flex justify-between mt-6">
            <Button variant="outline" onClick={() => setStep(3)}><ArrowLeft className="mr-2 w-4 h-4" /> Back</Button>
            <Button onClick={handleSubmit} disabled={loading} variant="gold">
              {loading ? "Submitting..." : "Confirm Booking"}
            </Button>
          </div>
        </div>
      )}

      {/* Success Dialog */}
      <Dialog open={!!success} onOpenChange={() => { setSuccess(null); router.push("/my-bookings"); }}>
        <DialogContent className="text-center dark:bg-slate-800">
          <DialogHeader>
            <div className="flex justify-center mb-3"><CheckCircle2 className="w-16 h-16 text-green-600" /></div>
            <DialogTitle className="text-xl text-green-700 dark:text-green-400">Booking Confirmed!</DialogTitle>
            <DialogDescription className="text-gray-600 dark:text-gray-400 mt-2">
              Your darshan appointment has been successfully registered.
            </DialogDescription>
          </DialogHeader>
          <div className="bg-[#F5F7FA] dark:bg-slate-700 rounded-lg p-4 my-2">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Booking Reference ID</p>
            <p className="text-2xl font-bold text-[#003366] dark:text-blue-300 tracking-widest">{success?.refId}</p>
          </div>
          <p className="text-xs text-gray-400">Please note this reference ID for future use.</p>
          <Button className="w-full mt-2" onClick={() => { setSuccess(null); router.push("/my-bookings"); }}>
            View My Bookings
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
