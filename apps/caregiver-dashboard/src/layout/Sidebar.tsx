import { NavLink } from "react-router-dom";

import { PatientSwitcher } from "../components/PatientSwitcher";
import { NAV } from "./nav";

export function Sidebar() {
  return (
    <aside className="flex sm:min-h-screen w-full sm:w-60 shrink-0 flex-col bg-deep-hill px-4 py-6 text-rice-white overflow-y-auto">
      <div className="flex items-center justify-between sm:block">
        <div>
          <p className="text-xl font-semibold tracking-tight">Smriti</p>
          <p className="mt-1 text-sm text-mist-blue">Caregiver</p>
        </div>
      </div>
      
      <div className="mt-4 sm:mt-0">
        <PatientSwitcher />
      </div>
      <div className="gamosa-line my-5 opacity-80 hidden sm:block" />
      
      <nav className="flex flex-col gap-1 flex-1 mt-4 sm:mt-0">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/dashboard"}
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
