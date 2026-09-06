import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { Chrome } from "../components/Chrome";
import { LargeButton } from "../components/LargeButton";
import { useI18n } from "../context/LanguageContext";
import { clearAuthSession } from "../lib/authStorage";
import { SPLASH_STORAGE_KEY } from "../lib/splashGate";
import {
  canRequestReminderAlerts,
  handleReminderAlertButtonClick,
  readReminderNotificationPermissionState,
  reminderAlertLabelKey,
} from "../lib/reminderNotificationPermission";
import { useCompanionVoice } from "../voice/CompanionVoice";

export function Settings() {
  const { tx, language, setLanguage, textSize, setTextSize } = useI18n();
  const {
    voiceEnabled,
    setVoiceEnabled,
    slowVoice,
    setSlowVoice,
    speechAvailable,
    listenAvailable,
    bhashiniAvailable,
  } = useCompanionVoice();
  const [confirm, setConfirm] = useState(false);
  const [alertPermission, setAlertPermission] = useState(readReminderNotificationPermissionState);
  const navigate = useNavigate();

  return (
    <main>
      <Chrome backTo="/" />
      <h1 className="font-display text-h1">{tx("settings")}</h1>

      {/* Language */}
      <section className="mt-6 card-gentle px-4 py-4">
        <p className="mb-3 text-body font-semibold">{tx("language")}</p>
        <div className="grid grid-cols-2 gap-2">
          <LargeButton
            tone={language === "en" ? "primary" : "quiet"}
            onClick={() => setLanguage("en")}
          >
            {tx("english")}
          </LargeButton>
          <LargeButton
            tone={language === "as" ? "primary" : "quiet"}
            onClick={() => setLanguage("as")}
          >
            {tx("assamese")}
          </LargeButton>
        </div>
      </section>

      {/* Text size with live preview */}
      <section className="mt-5 card-gentle px-4 py-4">
        <p className="mb-3 text-body font-semibold">{tx("textSize")}</p>
        <div className="grid grid-cols-2 gap-2">
          <LargeButton
            className="!min-h-[3.25rem] !px-2 !text-[0.85em]"
            tone={textSize === "comfortable" ? "secondary" : "quiet"}
            onClick={() => setTextSize("comfortable")}
          >
            {tx("textSizeComfortable")}
          </LargeButton>
          <LargeButton
            className="!min-h-[3.25rem] !px-2 !text-[0.85em]"
            tone={textSize === "large" ? "secondary" : "quiet"}
            onClick={() => setTextSize("large")}
          >
            {tx("textSizeLarge")}
          </LargeButton>
        </div>
        <div className="mt-3 rounded-2xl bg-olive-surface px-3 py-2">
          <p className="text-body text-warm-muted">{tx("textSizePreview")}</p>
        </div>
      </section>

      {/* Voice companion */}
      <section className="mt-5 card-gentle px-4 py-4">
        <p className="mb-3 text-body font-semibold">{tx("voiceCompanion")}</p>
        {!speechAvailable ? (
          <p className="text-body text-warm-muted">{tx("voiceUnavailable")}</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <LargeButton
              tone={voiceEnabled ? "secondary" : "quiet"}
              onClick={() => setVoiceEnabled(true)}
            >
              {tx("voiceOn")}
            </LargeButton>
            <LargeButton
              tone={!voiceEnabled ? "secondary" : "quiet"}
              onClick={() => setVoiceEnabled(false)}
            >
              {tx("voiceOff")}
            </LargeButton>
          </div>
        )}
        {speechAvailable && voiceEnabled ? (
          <div className="mt-3">
            <p className="mb-2 text-body font-semibold">{tx("voiceSpeed")}</p>
            <div className="grid grid-cols-2 gap-2">
              <LargeButton
                className="!min-h-[3.25rem] !px-2 !text-[0.85em]"
                tone={!slowVoice ? "secondary" : "quiet"}
                onClick={() => setSlowVoice(false)}
              >
                {tx("normalVoice")}
              </LargeButton>
              <LargeButton
                className="!min-h-[3.25rem] !px-2 !text-[0.85em]"
                tone={slowVoice ? "secondary" : "quiet"}
                onClick={() => setSlowVoice(true)}
              >
                {tx("slowVoice")}
              </LargeButton>
            </div>
          </div>
        ) : null}
        {speechAvailable && !listenAvailable ? (
          <p className="mt-3 text-body text-warm-muted">{tx("micUnavailable")}</p>
        ) : null}
        {bhashiniAvailable ? (
          <p className="mt-3 text-body text-olive-primary">{tx("bhashiniVoiceOn")}</p>
        ) : null}
      </section>

      {/* Reminder alerts */}
      <section className="mt-6 card-gentle px-5 py-5">
        <p className="mb-3 text-body font-semibold">{tx("reminderAlerts")}</p>
        <LargeButton
          tone={
            alertPermission === "default" || alertPermission === "granted" ? "secondary" : "quiet"
          }
          disabled={!canRequestReminderAlerts(alertPermission)}
          onClick={() => {
            void handleReminderAlertButtonClick(() =>
              setAlertPermission(readReminderNotificationPermissionState()),
            );
          }}
        >
          {tx(reminderAlertLabelKey(alertPermission))}
        </LargeButton>
      </section>

      {/* Sign out */}
      <section className="mt-10">
        {confirm ? (
          <div className="card-gentle space-y-4 px-5 py-5">
            <p className="text-body-lg">{tx("signOutConfirm")}</p>
            <LargeButton
              onClick={() => {
                clearAuthSession();
                window.sessionStorage.removeItem(SPLASH_STORAGE_KEY);
                navigate("/login", { replace: true });
              }}
            >
              {tx("signOut")}
            </LargeButton>
            <LargeButton tone="quiet" onClick={() => setConfirm(false)}>
              {tx("cancel")}
            </LargeButton>
          </div>
        ) : (
          <LargeButton tone="quiet" onClick={() => setConfirm(true)}>
            {tx("signOut")}
          </LargeButton>
        )}
      </section>
    </main>
  );
}
