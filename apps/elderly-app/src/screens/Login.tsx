import { CompanionSit } from "../components/companion/CompanionSit";
import { LargeButton } from "../components/LargeButton";
import { PinPad } from "../components/PinPad";
import { useI18n } from "../context/LanguageContext";
import { useElderlyLogin } from "../hooks/useElderlyLogin";
import { useCompanionVoice, useSpeakOncePerSession } from "../voice/CompanionVoice";

export function Login() {
  const { tx, language, setLanguage } = useI18n();
  const { phone, setPhone, pin, setPin, message, offline, busy, onSubmit } = useElderlyLogin();
  const { isSpeaking } = useCompanionVoice();
  useSpeakOncePerSession("login", tx("loginCompanion"), 500);

  return (
    <main>
      <section className="reality-card px-5 py-4">
        <div className="relative flex min-w-0 items-center gap-4">
          <CompanionSit variant="grandfather" speaking={isSpeaking} size="md" />
          <div className="min-w-0 max-w-full">
            <p className="truncate font-display text-display leading-none">{tx("appName")}</p>
            <p className="mt-1 truncate text-body text-warm-muted">{tx("loginCompanion")}</p>
          </div>
        </div>
      </section>

      <h1 className="mt-5 max-w-full truncate font-display text-h1">{tx("loginTitle")}</h1>
      <p className="mt-1 text-body text-warm-muted">{tx("loginHelp")}</p>

      <div className="mt-4 grid grid-cols-2 gap-2" role="group" aria-label={tx("language")}>
        <LargeButton type="button" tone={language === "en" ? "primary" : "quiet"} onClick={() => setLanguage("en")}>
          {tx("english")}
        </LargeButton>
        <LargeButton type="button" tone={language === "as" ? "primary" : "quiet"} onClick={() => setLanguage("as")}>
          {tx("assamese")}
        </LargeButton>
      </div>

      <form className="mt-5 space-y-5" onSubmit={onSubmit}>
        <label className="block">
          <span className="text-body">{tx("phoneLabel")}</span>
          <input
            className="mt-2 min-h-tap-lg w-full rounded-control border-2 border-warm-border bg-surface-2 px-4 text-body-lg tabular-nums focus:border-olive-primary focus:outline-none"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        </label>
        <PinPad
          value={pin}
          onChange={setPin}
          label={tx("pinLabel")}
          clearLabel={tx("pinClear")}
          backLabel={tx("pinErase")}
        />
        {message ? (
          <p className="rounded-control bg-amber-soft px-3 py-2 text-body text-warm-charcoal" role="status">
            {message}
          </p>
        ) : null}
        {offline ? <p className="text-body text-warm-muted">{tx("offlineNote")}</p> : null}
        <LargeButton type="submit" disabled={busy}>
          {busy ? tx("gettingReady") : tx("signIn")}
        </LargeButton>
      </form>
    </main>
  );
}
