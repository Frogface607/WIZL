import type { Metadata } from "next";
import PrivateAtlas from "@/components/PrivateAtlas";

export const metadata: Metadata = {
  title: "WIZL Atlas",
  description: "Places saved in your private WIZL journal.",
  robots: { index: false, follow: true },
};

export default function MapPage() { return <PrivateAtlas />; }
