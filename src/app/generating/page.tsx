import type { Metadata } from "next";
import { SiteHeader } from "@/components/Brand";
import Generating from "./Generating";

export const metadata: Metadata = { title: "Connecting the dots — Roomee" };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <Generating />
      </main>
    </>
  );
}
