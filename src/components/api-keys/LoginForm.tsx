"use client";

/**
 * Collects demo login credentials and exchanges them for a signed session.
 * Called by: `src/app/login/page.tsx`.
 * Calls: `/api/auth/login` and Next navigation.
 * Junior engineers often get this wrong by putting auth fetch logic directly inside the page component and making it hard to test or replace.
 */
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { fetchJson } from "@/lib/http/client";

type LoginResponse = {
  user: {
    id: string;
    email: string;
    name: string;
  };
  organization: {
    id: string;
    slug: string;
    name: string;
  };
  membership: string;
};

const demoOptions = [
  { label: "Owner @ Acme", email: "owner@acme.dev", organizationSlug: "acme" },
  { label: "Admin @ Acme", email: "admin@acme.dev", organizationSlug: "acme" },
  { label: "Auditor @ Acme", email: "auditor@acme.dev", organizationSlug: "acme" },
  { label: "Developer @ Acme", email: "dev@acme.dev", organizationSlug: "acme" }
];

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState(demoOptions[0].email);
  const [organizationSlug, setOrganizationSlug] = useState(demoOptions[0].organizationSlug);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetchJson<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email,
          organizationSlug
        })
      });

      router.push(`/orgs/${response.organization.id}`);
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="rounded-[2rem] border border-white/70 bg-white/85 p-8 shadow-panel backdrop-blur">
        <p className="text-sm uppercase tracking-[0.3em] text-ocean/70">Demo Access</p>
        <h1 className="mt-3 font-serif text-5xl text-ink">API key operations with real backend seams.</h1>
        <p className="mt-4 max-w-xl text-base leading-7 text-ink/75">
          This project is structured like an internal security product: explicit org membership, reviewable permission guards,
          service-layer business rules, and immutable audit logs around every sensitive change.
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {demoOptions.map((option) => (
            <button
              key={option.label}
              type="button"
              className="rounded-2xl border border-ocean/10 bg-mist px-4 py-4 text-left transition hover:border-ocean/25 hover:bg-white"
              onClick={() => {
                setEmail(option.email);
                setOrganizationSlug(option.organizationSlug);
              }}
            >
              <div className="text-sm font-semibold text-ink">{option.label}</div>
              <div className="mt-1 text-xs text-ink/65">{option.email}</div>
            </button>
          ))}
        </div>
      </section>

      <form className="rounded-[2rem] bg-ink p-8 text-white shadow-panel" onSubmit={handleSubmit}>
        <p className="text-sm uppercase tracking-[0.3em] text-white/60">Sign In</p>
        <div className="mt-6 grid gap-5">
          <label className="grid gap-2 text-sm">
            Email
            <input
              className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 outline-none transition focus:border-sand"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="grid gap-2 text-sm">
            Organization Slug
            <input
              className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 outline-none transition focus:border-sand"
              name="organizationSlug"
              value={organizationSlug}
              onChange={(event) => setOrganizationSlug(event.target.value)}
            />
          </label>
          {error ? <p className="rounded-2xl bg-ember/15 px-4 py-3 text-sm text-sand">{error}</p> : null}
          <button
            className="rounded-full bg-sand px-5 py-3 font-semibold text-ink transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Signing in..." : "Create Session"}
          </button>
        </div>
      </form>
    </div>
  );
}
