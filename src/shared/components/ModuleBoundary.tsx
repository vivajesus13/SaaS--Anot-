/**
 * ModuleBoundary — Lightweight error boundary for dashboard modules and storefront sections.
 * 
 * Unlike the global ErrorBoundary, this shows inline compact fallback UI
 * that doesn't take over the full screen. A crashed module doesn't crash the shell.
 * 
 * Usage:
 *   <ModuleBoundary name="OrdersPage">
 *     <OrdersPage />
 *   </ModuleBoundary>
 */
import { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logger } from "@/shared/lib/logger";

interface Props {
  children: ReactNode;
  /** Human-readable name for logging (e.g. "OrdersPage", "CheckoutSummary") */
  name: string;
  /** Optional compact mode for smaller inline sections */
  compact?: boolean;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ModuleBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error('general', `ModuleBoundary caught error in "${this.props.name}"`, {
      errorMessage: error.message,
      componentStack: errorInfo.componentStack || 'N/A',
    });
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.compact) {
        return (
          <div className="flex items-center gap-2 p-3 bg-destructive/5 border border-destructive/20 rounded-lg text-sm">
            <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0" />
            <span className="text-muted-foreground flex-1">Erro ao carregar este módulo</span>
            <Button variant="ghost" size="sm" onClick={this.handleRetry} className="h-7 text-xs">
              <RefreshCw className="w-3 h-3 mr-1" />
              Tentar
            </Button>
          </div>
        );
      }

      return (
        <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
          <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center mb-3">
            <AlertTriangle className="w-5 h-5 text-destructive" />
          </div>
          <h3 className="text-sm font-semibold text-foreground mb-1">
            Erro ao carregar módulo
          </h3>
          <p className="text-xs text-muted-foreground mb-3 max-w-sm">
            Ocorreu um erro inesperado nesta seção. O restante do sistema continua funcionando.
          </p>
          {!import.meta.env.PROD && this.state.error && (
            <p className="text-xs font-mono text-destructive mb-3 max-w-md break-all">
              {this.state.error.message}
            </p>
          )}
          <Button variant="outline" size="sm" onClick={this.handleRetry}>
            <RefreshCw className="w-3 h-3 mr-2" />
            Tentar novamente
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ModuleBoundary;
