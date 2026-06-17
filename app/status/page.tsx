"use client";

import React, { useState, useEffect } from "react";
import { CheckCircle2, AlertCircle, RefreshCw, Server, Activity, Shield, HardDrive, MessageSquare, Bell, Globe } from "lucide-react";
import { VersionInfo } from "@/components/VersionInfo";

export default function StatusPage() {
  const [dbOperational, setDbOperational] = useState(true);
  const [responseTime, setResponseTime] = useState<number | null>(null);
  const [lastChecked, setLastChecked] = useState<string>("");
  const [isChecking, setIsChecking] = useState(false);
  const [checkingCount, setCheckingCount] = useState(0);

  const fetchStatus = async () => {
    setIsChecking(true);
    try {
      const res = await fetch("/api/status");
      if (res.ok) {
        const data = await res.json();
        setDbOperational(data.dbOperational);
        setResponseTime(data.responseTime);
        setLastChecked(new Date(data.timestamp).toLocaleTimeString());
      } else {
        setDbOperational(false);
        setResponseTime(null);
      }
    } catch (err) {
      console.error("Failed to poll status API:", err);
      setDbOperational(false);
      setResponseTime(null);
    } finally {
      setIsChecking(false);
      setCheckingCount((prev) => prev + 1);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchStatus();

    // Poll every 3 seconds
    const interval = setInterval(() => {
      fetchStatus();
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const systems = [
    {
      name: "Website",
      status: "Operational",
      description: "Front-end layout and static asset delivery networks",
      icon: Globe,
      isOperational: true,
    },
    {
      name: "Authentication",
      status: "Operational",
      description: "NextAuth credential providers, WebAuthn & multi-factor validation",
      icon: Shield,
      isOperational: true,
    },
    {
      name: "Cloud Storage",
      status: dbOperational ? "Operational" : "Degraded Performance",
      description: "File access registry, size quota controls, and object shares",
      icon: HardDrive,
      isOperational: dbOperational,
    },
    {
      name: "Chat Hub",
      status: dbOperational ? "Operational" : "Degraded Performance",
      description: "Direct messaging threads, group channels, and reaction engines",
      icon: MessageSquare,
      isOperational: dbOperational,
    },
    {
      name: "Notifications",
      status: dbOperational ? "Operational" : "Maintenance",
      description: "Real-time socket alerts, mention alerts, and email notifications",
      icon: Bell,
      isOperational: dbOperational,
    },
    {
      name: "Database (SQLite API)",
      status: dbOperational ? "Operational" : "Outage",
      description: `Centralized query execution schema (Lat: ${responseTime !== null ? responseTime + "ms" : "--"})`,
      icon: Server,
      isOperational: dbOperational,
    },
  ];

  const overallOperational = dbOperational && systems.every((s) => s.isOperational);

  return (
    <div className="flex-grow flex flex-col bg-[#f5f5f7] text-black py-16 px-6 sm:px-12 select-none">
      <div className="max-w-2xl mx-auto space-y-8 w-full">
        
        {/* Main Status Header Card */}
        <div className={`p-6 rounded-apple-lg border ${
          overallOperational 
            ? "bg-white border-neutral-200" 
            : "bg-red-50 border-red-200 text-red-900"
        } transition-all duration-300 flex items-center justify-between`}>
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight">
              {overallOperational ? "All Systems Operational" : "Some Systems Experiencing Issues"}
            </h1>
            <p className="text-xs text-neutral-500">
              Last checked: {lastChecked || "Checking..."}
            </p>
          </div>
          {overallOperational ? (
            <CheckCircle2 className="w-10 h-10 text-emerald-500 animate-pulse" />
          ) : (
            <AlertCircle className="w-10 h-10 text-red-500 animate-bounce" />
          )}
        </div>

        {/* Subsystems List */}
        <div className="bg-white rounded-apple-lg border border-neutral-200 divide-y divide-neutral-100 overflow-hidden">
          <div className="px-6 py-4 bg-neutral-50 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" />
              <span>System Components</span>
            </h2>
            <div className="flex items-center gap-1.5 text-[10px] text-neutral-400 font-mono">
              <RefreshCw className={`w-3 h-3 ${isChecking ? "animate-spin" : ""}`} />
              <span>Real-time checking (Pings: {checkingCount})</span>
            </div>
          </div>
          
          <div className="divide-y divide-neutral-100">
            {systems.map((sys) => {
              const IconComp = sys.icon;
              return (
                <div key={sys.name} className="p-6 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="p-2 rounded-apple-sm bg-neutral-50 border border-neutral-100 mt-0.5">
                      <IconComp className="w-4 h-4 text-neutral-500" />
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="text-sm font-semibold text-black">{sys.name}</h3>
                      <p className="text-xs text-neutral-500 leading-normal">{sys.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`w-2 h-2 rounded-full ${
                      sys.status === "Operational" 
                        ? "bg-emerald-500" 
                        : sys.status.includes("Degraded") 
                        ? "bg-amber-500" 
                        : "bg-red-500"
                    }`} />
                    <span className="text-xs font-medium text-neutral-700">{sys.status}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Reusable Version Info */}
        <div className="bg-white rounded-apple-lg border border-neutral-200 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Platform Info
            </h3>
            <VersionInfo />
          </div>
          <div className="text-right">
            <p className="text-[10px] text-neutral-400 font-mono">Environment: production</p>
            <p className="text-[10px] text-neutral-400 font-mono">Region: EU-West (Prague)</p>
          </div>
        </div>

      </div>
    </div>
  );
}
