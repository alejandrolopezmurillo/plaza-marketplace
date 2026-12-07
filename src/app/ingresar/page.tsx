import { AuthForm } from "@/components/AuthForm";

export const metadata = { title: "Ingresar" };

export default async function Page({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  return <AuthForm mode="login" callbackUrl={(await searchParams).callbackUrl} />;
}
