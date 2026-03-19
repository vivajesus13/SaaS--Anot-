import { ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OptimizedImage } from "@/components/ui/optimized-image";

interface StorefrontBannerProps {
  bannerUrl: string | null;
  storeName: string;
  onOrdersClick: () => void;
}

export default function StorefrontBanner({ bannerUrl, storeName, onOrdersClick }: StorefrontBannerProps) {
  if (!bannerUrl) {
    return (
      <div className="relative md:mt-4">
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-3 top-3 w-11 h-11 bg-card hover:bg-muted rounded-full shadow-sm border border-border md:hidden z-10 active:scale-95 transition-transform"
          onClick={onOrdersClick}
        >
          <ScrollText className="h-5 w-5 text-foreground" />
        </Button>
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden aspect-[16/9] md:aspect-[3/1] md:max-h-72">
      <OptimizedImage
        src={bannerUrl}
        alt={storeName}
        aspectRatio="auto"
        className="h-full w-full object-cover object-center"
        priority
      />
      <Button
        variant="ghost"
        size="icon"
        className="absolute right-3 top-3 z-20 w-10 h-10 bg-card/80 hover:bg-card rounded-full shadow-sm md:hidden active:scale-95 transition-transform"
        onClick={onOrdersClick}
      >
        <ScrollText className="h-[18px] w-[18px] text-foreground" />
      </Button>
    </div>
  );
}
