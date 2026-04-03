import React from "react";
import { AppSidebar } from "./components/sidebar";
import { AppHeader } from "./components/header";

export default function AppLayout({ children }) {
  return (
    <div className="grid min-h-screen w-full md:grid-cols-[256px_1fr]">
      <AppSidebar />
      <div className="flex flex-col">
        <AppHeader />
        <main className="flex-1 bg-background p-4 sm:p-6 lg:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
