"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useAuth } from "@/lib/auth-context";
import { login } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShieldCheck, AlertCircle } from "lucide-react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await login(username, password);
      setAuth(res.data.username, res.data.role);
      router.push("/dashboard");
    } catch {
      setError("Invalid username or password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-160px)] flex items-center justify-center p-4 bg-[#F8FAFC] dark:bg-[#0F172A]">
      <div className="w-full max-w-md">

        {/* Emblem + heading above card */}
        <div className="flex flex-col items-center mb-4 gap-2">
          <div className="relative w-16 h-16">
            <Image
              src="/assets/ap_emblem.png"
              alt="AP Emblem"
              fill
              className="object-contain"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
          </div>
          <div className="text-center">
            <p className="text-xs text-[#003366] dark:text-[#C5A100] font-semibold uppercase tracking-widest">
              Government of Andhra Pradesh
            </p>
            <h1 className="text-base font-bold text-[#003366] dark:text-gray-100 leading-tight">
              Tirumala Tirupati Devasthanams (TTD)
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Darshan Booking Management System
            </p>
          </div>
        </div>

        {/* Card */}
        <div className="rounded-xl border-2 border-[#003366]/20 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl overflow-hidden">
          {/* Blue top band */}
          <div className="bg-[#003366] text-white text-center py-2.5 px-4">
            <p className="text-xs font-semibold tracking-widest uppercase">Authorized Personnel Only</p>
          </div>

          <div className="p-6 sm:p-8">
            <div className="flex justify-center mb-5">
              <div className="w-12 h-12 rounded-full bg-[#003366] flex items-center justify-center shadow">
                <ShieldCheck className="text-[#C5A100] w-6 h-6" />
              </div>
            </div>
            <h2 className="text-center text-lg font-bold text-[#003366] dark:text-gray-100 mb-1">Sign In</h2>
            <p className="text-center text-xs text-gray-500 dark:text-gray-400 mb-6">
              Use your official credentials to access the portal
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-3 py-2 rounded-lg text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full h-11 text-sm font-semibold" disabled={loading}>
                {loading ? "Verifying credentials..." : "Sign In to Portal"}
              </Button>
            </form>

            <div className="mt-5 pt-4 border-t border-gray-200 dark:border-slate-700">
              <p className="text-[11px] text-center text-gray-400 dark:text-gray-500">
                Unauthorized access is strictly prohibited and punishable under applicable law.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
