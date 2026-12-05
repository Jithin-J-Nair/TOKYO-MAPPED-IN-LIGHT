import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function RootPage() {
  const h = await headers();
  const accept = h.get("accept-language") || "ja";
  const preferEn = accept.toLowerCase().startsWith("en");
  redirect(preferEn ? "/en" : "/ja");
}
