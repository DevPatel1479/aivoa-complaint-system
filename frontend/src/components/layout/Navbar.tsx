import { ShieldCheck } from "lucide-react";

import Badge from "../common/Badge";

import { useAppSelector } from "../../hooks/reduxHooks";

export default function Navbar() {
  const health = useAppSelector((state) => state.health);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-white">
      <div className="container-page flex h-16 items-center justify-between">

        <div className="flex items-center gap-3">

          <ShieldCheck
            size={30}
            className="text-primary"
          />

          <div>

            <h1 className="font-bold text-xl">
              AIVOA
            </h1>

            <p className="text-xs text-text-light">
              Complaint Management
            </p>

          </div>

        </div>

        <Badge
          text={health.online ? "Backend Online" : "Offline"}
          color={health.online ? "green" : "red"}
        />

      </div>
    </header>
  );
}