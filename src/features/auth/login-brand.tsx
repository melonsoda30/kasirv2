import { useState } from "react";
import { StatusBadge } from "@/components/ui/status-badge";

const showDemo =
  import.meta.env.MODE === "staging" || import.meta.env.MODE === "development";

export function LoginBrand() {
  const [logoUnavailable, setLogoUnavailable] = useState(false);

  return (
    <div className="flex items-center gap-2">
      <div className="relative h-12 w-32 overflow-hidden">
        {logoUnavailable ? (
          <p className="text-4xl leading-12 font-bold tracking-tight text-link">
            YPOS
          </p>
        ) : (
          <img
            src="/logo.svg"
            alt="YPOS"
            className="absolute top-7 left-1/2 size-40 max-w-none -translate-x-1/2 -translate-y-1/2"
            onError={() => setLogoUnavailable(true)}
          />
        )}
      </div>
      {showDemo && (
        <StatusBadge tone="login" className="mt-2.5 text-sm">
          Demo
        </StatusBadge>
      )}
    </div>
  );
}
