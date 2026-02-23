"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent } from "@/components/ui/card";
import { CalendarDays, BookOpen, Search, Users, BarChart2, Settings } from "lucide-react";

const userCards = [
  {
    title: "Book Darshan",
    description: "Schedule a new darshan appointment",
    icon: CalendarDays,
    href: "/book",
    iconBg: "bg-blue-100 dark:bg-blue-900/40 text-[#003366] dark:text-blue-300",
  },
  {
    title: "My Bookings",
    description: "View, cancel or reschedule your bookings",
    icon: BookOpen,
    href: "/my-bookings",
    iconBg: "bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300",
  },
  {
    title: "Check Availability",
    description: "View darshan slot availability by date",
    icon: Search,
    href: "/availability",
    iconBg: "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300",
  },
];

const adminCards = [
  {
    title: "All Bookings",
    description: "View and manage all darshan bookings",
    icon: Users,
    href: "/admin",
    iconBg: "bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300",
  },
  {
    title: "Availability Summary",
    description: "Detailed capacity and booking overview",
    icon: BarChart2,
    href: "/admin?tab=summary",
    iconBg: "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300",
  },
  {
    title: "Admin Controls",
    description: "Cancel or modify any booking",
    icon: Settings,
    href: "/admin?tab=controls",
    iconBg: "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300",
  },
];

export default function DashboardPage() {
  const { username, role } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!username) router.replace("/login");
  }, [username, router]);

  if (!username) return null;

  const cards = role === "admin" ? [...userCards, ...adminCards] : userCards;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Welcome banner */}
      <div className="rounded-xl bg-gradient-to-r from-[#003366] to-[#005599] text-white p-5 sm:p-6 mb-8 shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-xs text-[#C5A100] font-semibold tracking-widest uppercase mb-1">
              {role === "admin" ? "Administrator Dashboard" : "Pilgrim Portal"}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold">Welcome, {username}</h2>
            <p className="text-sm text-blue-200 mt-1">
              {role === "admin"
                ? "Full administrative access to TTD booking management"
                : "Manage your Tirumala Tirupati Devasthanams darshan bookings"}
            </p>
          </div>
          <div className="bg-white/10 rounded-full px-4 py-1.5 text-xs font-bold tracking-widest uppercase text-[#C5A100] border border-[#C5A100]/30">
            {role === "admin" ? "Admin" : "User"}
          </div>
        </div>
      </div>

      {/* Cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.title} href={card.href}>
              <Card className="h-full cursor-pointer group">
                <CardContent className="p-5 sm:p-6 flex flex-col gap-3">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.iconBg} transition-transform group-hover:scale-105`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-[#003366] dark:text-gray-100 text-base group-hover:text-[#C5A100] transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{card.description}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
