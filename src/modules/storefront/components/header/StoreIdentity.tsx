import { Clock, Star } from "lucide-react";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { cn } from "@/shared/lib/utils";

interface StoreIdentityProps {
  name: string;
  logoUrl: string | null;
  aboutUs: string | null;
  address: string | null;
  googleMapsLink: string | null;
  isOpen: boolean;
  openHour: string | null;
  closeHour: string | null;
  hasBanner: boolean;
  onStoreInfoClick?: () => void;
  reviewStats?: { averageRating: number; totalReviews: number };
}

export default function StoreIdentity({
  name,
  logoUrl,
  aboutUs,
  isOpen,
  openHour,
  closeHour,
  hasBanner,
  onStoreInfoClick,
  reviewStats,
}: StoreIdentityProps) {
  const hasSchedule = openHour && closeHour;
  const showRating = reviewStats && reviewStats.totalReviews > 0;

  return (
    <div
      className={cn(
        "relative bg-card",
        hasBanner ? "-mt-5 rounded-t-[20px] z-10" : ""
      )}
    >
      <div className="px-4 pt-3 pb-3 md:px-5">
        {/* Row: Logo + Name + Rating */}
        <div className="flex items-start gap-3">
          {/* Logo */}
          <button
            onClick={onStoreInfoClick}
            className="relative flex-shrink-0 focus:outline-none transition-transform active:scale-95"
          >
            <div className="relative h-[54px] w-[54px] md:h-20 md:w-20 rounded-2xl border-[2.5px] border-card shadow-lg overflow-hidden bg-card">
              {logoUrl ? (
                <OptimizedImage
                  src={logoUrl}
                  alt={name}
                  aspectRatio="auto"
                  className="h-full w-full object-cover"
                  priority
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-primary">
                  <span className="text-xl md:text-2xl font-bold text-primary-foreground">
                    {name.charAt(0)}
                  </span>
                </div>
              )}
            </div>
          </button>

          {/* Name + subtitle */}
          <div className="flex-1 min-w-0 pt-1">
            <button onClick={onStoreInfoClick} className="text-left focus:outline-none">
              <h1 className="text-[18px] md:text-2xl font-bold leading-tight text-foreground">{name}</h1>
            </button>
            {aboutUs && (
              <p className="text-[13px] text-muted-foreground line-clamp-1 mt-0.5">{aboutUs}</p>
            )}
          </div>

          {/* Rating badge */}
          {showRating && (
            <button
              onClick={onStoreInfoClick}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border mt-1 shrink-0"
            >
              <Star className="w-3.5 h-3.5 fill-warning text-warning" />
              <span className="text-[13px] font-semibold text-foreground">
                {reviewStats.averageRating.toFixed(1)}
              </span>
            </button>
          )}
        </div>

        {/* Open/closed status - below, aligned left (under logo) */}
        <div className="flex items-center gap-1.5 mt-1.5 ml-0">
          <Clock className="w-3.5 h-3.5 text-success" />
          <span className={cn(
            "text-[13px] font-medium",
            isOpen ? "text-success" : "text-destructive"
          )}>
            {isOpen ? "Aberto" : "Fechado"}
          </span>
          {!isOpen && hasSchedule && (
            <span className="text-[13px] text-muted-foreground">· Abrimos às {openHour}</span>
          )}
        </div>
      </div>

      {/* Divider */}
      <div className="h-px bg-border/50" />
    </div>
  );
}
