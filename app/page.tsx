import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import AuthShell from "@/components/AuthShell";

// Tiger launch page for visitors; signed-in users go straight to the app.
export default async function Home() {
  const { userId } = await auth();
  if (userId) redirect("/app");
  return <AuthShell />;
}
