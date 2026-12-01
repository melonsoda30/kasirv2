import type { LucideIcon } from "lucide-react";
import { SkeletonImage } from "@/components/ui/skeleton-image";
import { API_BASE_URL } from "@/lib/api";

function imageUrl(path?: string | null) {
  const source = path?.trim();
  if (!source || source.startsWith("?") || source.startsWith("#")) return "";
  try {
    const url = new URL(source, `${API_BASE_URL.replace(/\/$/, "")}/`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

export function DashboardThumbnail({ path, icon: Icon }: { path?: string | null; icon: LucideIcon }) {
  const src = imageUrl(path);
  return (
    <div className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">
      <SkeletonImage src={src} alt="" loading="lazy" className="size-full"
        fallback={<Icon className="size-4 text-muted-foreground" aria-hidden="true" />}
      />
    </div>
  );
}
