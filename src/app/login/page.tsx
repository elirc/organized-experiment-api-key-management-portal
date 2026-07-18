import { LoginForm } from "@/components/api-keys/LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(15,76,129,0.18),_transparent_40%),linear-gradient(160deg,_#f8fbff_0%,_#f4efe5_100%)] px-6 py-10">
      <div className="mx-auto max-w-6xl">
        <LoginForm />
      </div>
    </main>
  );
}
