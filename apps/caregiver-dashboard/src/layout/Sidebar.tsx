import { NavLink } from "react-router-dom";

import { PatientSwitcher } from "../components/PatientSwitcher";
import { useCaregiverNotifications } from "../hooks/useCaregiverNotifications";
import { NAV } from "./nav";

type SidebarProps = {
  open?: boolean;
  onClose?: () => void;
};

export function Sidebar({ open = false, onClose }: SidebarProps) {
  useCaregiverNotifications(true);

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex w-full max-w-[15rem] shrink-0 flex-col overflow-y-auto bg-deep-hill px-4 py-6 text-rice-white transition-transform md:static md:min-h-screen md:w-60 md:translate-x-0 ${
        open ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      }`}
    >
      <div className="flex items-center justify-between md:block">
        <div>
          <p className="text-xl font-semibold tracking-tight">Smriti</p>
          <p className="mt-1 text-sm text-mist-blue">Caregiver</p>
        </div>
      </div>

      <div className="mt-4 md:mt-4">
        <PatientSwitcher />
      </div>
      <div className="gamosa-line my-5 opacity-80" />

      <nav className="mt-0 flex flex-1 flex-col gap-1">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/dashboard"}
            onClick={onClose}
            className={({ isActive }) =>
              `rounded-lg px-3 py-2.5 text-[15px] ${
                isActive ? "bg-tea-garden text-rice-white" : "text-rice-white/80 hover:bg-white/10"
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-6">
        <NavLink
          to="/settings"
          onClick={onClose}
          className={({ isActive }) =>
            `block rounded-lg px-3 py-2.5 text-[15px] ${
              isActive ? "bg-tea-garden text-rice-white" : "text-rice-white/80 hover:bg-white/10"
            }`
          }
        >
          Settings
        </NavLink>
      </div>
    </aside>
  );
}
