"use client";
import dynamic from "next/dynamic";

const GameRoot = dynamic(() => import("@/components/GameRoot"), { ssr: false, loading: () => <div className="fixed inset-0 bg-black" /> });

export default function Page() {
  return <GameRoot />;
}
