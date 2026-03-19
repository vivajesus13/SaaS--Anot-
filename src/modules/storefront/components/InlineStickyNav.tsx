import { useRef, useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { useIsMobile } from "@/shared/hooks/use-mobile";

interface Category {
  id: string;
  name: string;
}

interface InlineStickyNavProps {
  categories: Category[];
  activeCategoryId: string | null;
  onCategorySelect: (categoryId: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export default function InlineStickyNav({
  categories,
  activeCategoryId,
  onCategorySelect,
  searchQuery,
  onSearchChange,
}: InlineStickyNavProps) {
  const isMobile = useIsMobile();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const chipsContainerRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [isStuck, setIsStuck] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  // Detect sticky
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsStuck(!entry.isIntersecting),
      { threshold: 0, rootMargin: isMobile ? "0px" : "-49px 0px 0px 0px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isMobile]);

  // Auto-scroll active chip into view
  useEffect(() => {
    if (!activeCategoryId || !chipsContainerRef.current) return;
    const idx = categories.findIndex((c) => c.id === activeCategoryId);
    const chip = chipRefs.current[idx];
    if (chip) {
      const container = chipsContainerRef.current;
      const containerRect = container.getBoundingClientRect();
      const scrollLeft = chip.offsetLeft - containerRect.width / 2 + chip.offsetWidth / 2;
      container.scrollTo({ left: Math.max(0, scrollLeft), behavior: "smooth" });
    }
  }, [activeCategoryId, categories]);

  return (
    <>
      <div ref={sentinelRef} className="h-0 w-full" aria-hidden />

      <div
        className={cn(
          "sticky z-40 bg-card transition-shadow duration-200",
          isMobile ? "top-0" : "top-12",
          isStuck ? "shadow-[0_2px_12px_rgba(0,0,0,0.06)]" : ""
        )}
      >
        {/* Search bar - expandable via CSS transition */}
        <div
          className={cn(
            "overflow-hidden transition-all duration-200",
            (showSearch || searchQuery) ? "max-h-16 opacity-100" : "max-h-0 opacity-0"
          )}
        >
          <div className={cn("px-4 pt-2.5 pb-1", !isMobile && "max-w-7xl mx-auto px-6")}>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" strokeWidth={1.5} />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Buscar no cardápio..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                autoFocus
                className="w-full h-10 pl-10 pr-10 bg-muted/50 rounded-full text-[15px] text-foreground border-0 focus:outline-none focus:ring-1 focus:ring-border placeholder:text-muted-foreground/50 transition-colors"
              />
              <button
                onClick={() => { onSearchChange(""); setShowSearch(false); }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category chips */}
        <div className={cn("w-full", !isMobile && "max-w-7xl mx-auto")}>
          <div className="flex items-center">
            <div
              ref={chipsContainerRef}
              className="flex-1 flex gap-2 overflow-x-auto scrollbar-hide px-4 py-3"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {categories.map((category, index) => {
                const isActive = activeCategoryId === category.id;
                return (
                  <button
                    key={category.id}
                    ref={(el) => { chipRefs.current[index] = el; }}
                    onClick={() => onCategorySelect(category.id)}
                    className={cn(
                      "shrink-0 px-4 py-2 rounded-full text-[13px] font-medium whitespace-nowrap transition-all duration-200 active:scale-95",
                      isActive
                        ? "bg-warning text-warning-foreground shadow-sm"
                        : "bg-card text-foreground border border-border hover:bg-muted/50"
                    )}
                  >
                    {category.name}
                  </button>
                );
              })}
            </div>

            {/* Search toggle */}
            {!showSearch && !searchQuery && (
              <button
                onClick={() => setShowSearch(true)}
                className="shrink-0 p-2.5 mr-2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Buscar"
              >
                <Search className="w-[18px] h-[18px]" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
