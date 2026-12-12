import type { Metadata } from "next";
import { SiteHeader } from "@/components/Brand";
import Assessment from "./Assessment";

export const metadata: Metadata = { title: "Your life assessment — Roomee" };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <Assessment />
      </main>
    </>
  );
}
