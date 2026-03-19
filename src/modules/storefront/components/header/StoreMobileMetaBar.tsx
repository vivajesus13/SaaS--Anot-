import { Clock, DollarSign, MapPin, Timer } from "lucide-react";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";

interface StoreMobileMetaBarProps {
  openHour: string | null;
  closeHour: string | null;
  minOrderValue: number | null;
  address: string | null;
  googleMapsLink: string | null;
  isOpen: boolean;
  estimatedPrepTime: number | null;
  estimatedDeliveryTime: number | null;
  onStoreInfoClick?: () => void;
}

export default function StoreMobileMetaBar({
  openHour,
  closeHour,
  minOrderValue,
  address,
  googleMapsLink,
  isOpen,
  estimatedPrepTime,
  estimatedDeliveryTime,
  onStoreInfoClick,
}: StoreMobileMetaBarProps) {
  const hasSchedule = openHour && closeHour;

  const timeText = (() => {
    if (estimatedPrepTime && estimatedDeliveryTime)
      return `${estimatedPrepTime}-${estimatedPrepTime + estimatedDeliveryTime} min`;
    if (estimatedPrepTime) return `${estimatedPrepTime} min`;
    if (estimatedDeliveryTime) return `${estimatedDeliveryTime} min`;
    return null;
  })();

  return (
    <div className="md:hidden">
      {/* Info row */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 pt-3 border-t border-border/40">
        {hasSchedule && (
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-muted-foreground/70" />
            <span className="text-xs text-muted-foreground">{openHour} - {closeHour}</span>
          </div>
        )}
        {minOrderValue && minOrderValue > 0 && (
          <div className="flex items-center gap-1.5">
            <DollarSign className="h-3.5 w-3.5 text-muted-foreground/70" />
            <span className="text-xs text-muted-foreground">Mín. {formatCurrency(minOrderValue)}</span>
          </div>
        )}
        {address && (
          googleMapsLink ? (
            <a href={googleMapsLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-primary transition-colors group">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground/70 group-hover:text-primary" />
              <span className="text-xs text-muted-foreground group-hover:text-primary truncate max-w-[140px]">{address}</span>
            </a>
          ) : (
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground/70" />
              <span className="text-xs text-muted-foreground truncate max-w-[140px]">{address}</span>
            </div>
          )
        )}
        <button onClick={onStoreInfoClick} className="flex items-center gap-1.5 hover:opacity-80 transition-opacity">
          <span className="text-xs font-semibold text-foreground">Mais informações</span>
        </button>
      </div>

      {/* Status badges */}
      <div className="flex items-center gap-2 mt-3 pb-1">
        <span className={cn(
          "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border",
          isOpen ? "bg-success/10 text-success border-success/20" : "bg-destructive/10 text-destructive border-destructive/20"
        )}>
          <span className={cn("w-1.5 h-1.5 rounded-full", isOpen ? "bg-success" : "bg-destructive")} />
          {isOpen ? 'Aberto agora' : 'Fechado'}
        </span>
        {timeText && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border/50">
            <Timer className="h-3.5 w-3.5" />
            {timeText}
          </span>
        )}
      </div>
    </div>
  );
}
