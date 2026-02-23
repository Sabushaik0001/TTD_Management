"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";
import { LogOut, Menu, X, BookOpen, CalendarDays, Search, Users, BarChart2, Home } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { MinisterProfile } from "./minister-profile";
import { ThemeToggle } from "./theme-toggle";

const userLinks = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/book", label: "Book Darshan", icon: CalendarDays },
  { href: "/my-bookings", label: "My Bookings", icon: BookOpen },
  { href: "/availability", label: "Availability", icon: Search },
];
const adminLinks = [
  { href: "/admin", label: "Admin Panel", icon: Users },
  { href: "/admin?tab=summary", label: "Summary", icon: BarChart2 },
];

export function GovernmentHeader() {
  const { username, role, clearAuth } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = () => {
    clearAuth();
    setMobileOpen(false);
    router.push("/login");
  };

  const links = role === "admin" ? [...userLinks, ...adminLinks] : userLinks;
  const isActive = (href: string) => pathname === href.split("?")[0];

  return (
    <header className="bg-[#003366] text-white shadow-lg sticky top-0 z-50">
      {/* Gold top stripe */}
      <div className="h-1 bg-[#C5A100] w-full" />

      {/* Main header row */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">

        {/* Left: Emblem + Title */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex-shrink-0 w-14 h-14 sm:w-16 sm:h-16">
            <Image
              src="/assets/ap_emblem.png"
              alt="AP Emblem"
              fill
              className="object-contain"
              priority
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-medium text-[#C5A100] tracking-wider uppercase leading-tight">
              Government of Andhra Pradesh
            </p>
            <Link href="/dashboard">
              <h1 className="text-sm sm:text-base lg:text-lg font-bold text-white hover:text-[#C5A100] transition-colors leading-tight">
                Tirumala Tirupati Devasthanams (TTD)
              </h1>
            </Link>
            <p className="text-[10px] sm:text-xs text-gray-300 leading-tight hidden sm:block">
              Darshan Booking Management System
            </p>
          </div>
        </div>

        {/* Right: Minister + controls */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Minister profile — hidden on small mobile */}
          {username && (
            <div className="hidden md:flex">
              <MinisterProfile />
            </div>
          )}

          {/* Theme toggle */}
          <ThemeToggle />

          {/* Sign out — desktop */}
          {username && (
            <button
              onClick={handleSignOut}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-white bg-white/10 hover:bg-white/20 border border-white/20 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          )}

          {/* Hamburger — mobile */}
          <button
            className="sm:hidden w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Desktop nav bar */}
      {username && (
        <nav className="hidden sm:block bg-[#002244] border-t border-[#C5A100]/20">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto">
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors border-b-2 ${
                  isActive(href)
                    ? "border-[#C5A100] text-[#C5A100]"
                    : "border-transparent text-gray-300 hover:text-white hover:border-white/30"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </Link>
            ))}
          </div>
        </nav>
      )}

      {/* Mobile menu */}
      {mobileOpen && username && (
        <div className="sm:hidden bg-[#002244] border-t border-[#C5A100]/20 px-4 py-3 space-y-1">
          {/* Minister info on mobile */}
          <div className="flex items-center gap-3 pb-3 mb-2 border-b border-white/10">
            <MinisterProfile compact />
          </div>

          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-md text-sm transition-colors ${
                isActive(href)
                  ? "bg-[#C5A100]/20 text-[#C5A100] font-medium"
                  : "text-gray-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}

          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-md text-sm text-red-300 hover:bg-red-500/10 hover:text-red-200 transition-colors mt-2"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      )}
    </header>
  );
}
