"use client";

export default function BillingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      <div className="min-h-[calc(100vh-280px)]">
         {children}
      </div>
    </div>
  );
}
