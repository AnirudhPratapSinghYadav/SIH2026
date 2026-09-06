import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { FormEvent } from "react";

import { caregiverLogin } from "../api/auth";
import { API_BASE, signInCaregiver } from "../auth/session";

export function Login() {
  const navigate = useNavigate();
  const [identity, setIdentity] = useState("9876543210");
  const [password, setPassword] = useState("SmritiJudge2026");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) {
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const result = await caregiverLogin(identity, password);
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      signInCaregiver(result.accessToken);
      navigate("/dashboard", { replace: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <p className="text-3xl font-semibold">Smriti</p>
      <div className="gamosa-line my-4" />
      <Link to="/" className="text-sm text-tea-garden hover:underline">
        ← Back to home
      </Link>
      <h1 className="mt-6 text-xl font-semibold">Caregiver sign in</h1>
      <p className="mt-2 text-mist-blue">
        This desk is for family. The elderly companion stays on the phone app.
      </p>
      <p className="mt-2 text-sm text-mist-blue">
        Demo: <strong>9876543210</strong> / <strong>SmritiJudge2026</strong>
      </p>
      <p className="mt-1 break-all text-xs text-mist-blue/80">API: {API_BASE}</p>
      <form className="mt-8 space-y-4" onSubmit={onSubmit}>
        <label className="block">
          <span>Phone or email</span>
          <input
            className="mt-1 w-full rounded-lg border border-mist-blue bg-white px-3 py-2"
            autoComplete="username"
            value={identity}
            onChange={(event) => setIdentity(event.target.value)}
          />
        </label>
        <label className="block">
          <span>Password</span>
          <input
            className="mt-1 w-full rounded-lg border border-mist-blue bg-white px-3 py-2"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {message ? <p className="text-sm text-gamosa-red">{message}</p> : null}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-gamosa-red px-4 py-3 font-semibold text-rice-white disabled:opacity-60"
        >
          {busy ? "Signing in…" : "Open dashboard"}
        </button>
      </form>
    </main>
  );
}
