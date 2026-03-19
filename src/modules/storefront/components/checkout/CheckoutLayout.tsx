import { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import CheckoutProgress from "./CheckoutProgress";

const CHECKOUT_STEPS = [
  { label: "Serviço" },
  { label: "Dados" },
  { label: "Pagamento" },
  { label: "Resumo" },
];

interface CheckoutLayoutProps {
  children: ReactNode;
  currentStep: number; // 0-indexed
  title: string;
  subtitle?: string;
  onBack: () => void;
  footer?: ReactNode;
  hideProgress?: boolean;
  /** Optional sidebar content shown on desktop (e.g. order summary) */
  sidebar?: ReactNode;
}

export default function CheckoutLayout({
  children,
  currentStep,
  title,
  subtitle,
  onBack,
  footer,
  hideProgress = false,
  sidebar,
}: CheckoutLayoutProps) {
  const isMobile = useIsMobile();

  return (
    <div className="min-h-screen bg-muted font-storefront antialiased">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-4xl mx-auto px-4 md:px-6 py-3 space-y-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="rounded-full h-9 w-9 shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-foreground truncate">{title}</h1>
              {subtitle && (
                <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
              )}
            </div>
          </div>
          {!hideProgress && (
            <CheckoutProgress steps={CHECKOUT_STEPS} currentStep={currentStep} />
          )}
        </div>
      </header>

      {/* Content: single-column mobile, 2-column desktop when sidebar provided */}
      {sidebar && !isMobile ? (
        <div className="max-w-4xl mx-auto px-6 py-6">
          <div className="flex gap-8 items-start">
            {/* Main form area */}
            <main className="flex-1 min-w-0 space-y-4">
              {children}
            </main>

            {/* Sidebar: order summary + CTA */}
            <aside className="w-[320px] flex-shrink-0 sticky top-[120px]">
              <div className="space-y-4">
                {sidebar}
                {footer && <div>{footer}</div>}
              </div>
            </aside>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile single-column */}
          <main className="max-w-lg md:max-w-xl mx-auto px-4 md:px-6 py-4 space-y-4 pb-28">
            {children}
          </main>

          {/* Mobile fixed footer CTA */}
          {footer && (
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-card/95 backdrop-blur-sm border-t border-border safe-bottom z-20">
              <div className="max-w-lg md:max-w-xl mx-auto">{footer}</div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
