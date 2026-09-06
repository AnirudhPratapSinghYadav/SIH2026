import { Link } from "react-router-dom";

import { Motif } from "../../components/Motif";
import { useI18n } from "../../context/LanguageContext";

export function ReminiscenceHub() {
  const { tx } = useI18n();
  return (
    <>
      <h1 className="font-display text-h1">{tx("memoriesTitle")}</h1>
      <p className="mt-2 text-body text-warm-muted">Your cherished moments</p>
      <div className="mt-6 space-y-4">
        <Link
          to="/memories/personal"
          className="pressable table-tile flex min-h-[120px] items-center gap-5 px-5"
        >
          <Motif id="lamp" className="h-20 w-20" />
          <span className="text-button-label">{tx("memoriesPersonal")}</span>
        </Link>
        <Link
          to="/memories/cultural"
          className="pressable table-tile flex min-h-[120px] items-center gap-5 px-5"
        >
          <Motif id="cloth" className="h-20 w-20" />
          <span className="text-button-label">{tx("memoriesCultural")}</span>
        </Link>
      </div>
    </>
  );
}
