import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { elderlyLogin, loginFailMessageKey } from "../api/auth";
import { useI18n } from "../context/LanguageContext";
import { db } from "../db/dexie";
import { persistAuthSession } from "../lib/authStorage";

export function useElderlyLogin() {
  const { tx } = useI18n();
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [message, setMessage] = useState("");
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) {
      return;
    }
    setBusy(true);
    setMessage("");
    setOffline(false);
    try {
      const result = await elderlyLogin(phone, pin);
      if (!result.ok) {
        setMessage(tx(loginFailMessageKey(result.reason)));
        return;
      }
      persistAuthSession(result.accessToken, result.userId);
      if (result.userId) {
        await db.paired.put({
          id: result.userId,
          phone: phone.trim().replace(/\D/g, "") || phone.trim(),
          pairedAt: new Date().toISOString(),
        });
      }
      setOffline(Boolean(result.offline));
      navigate("/", { replace: true });
    } finally {
      setBusy(false);
    }
  }

  return { phone, setPhone, pin, setPin, message, offline, busy, onSubmit };
}
