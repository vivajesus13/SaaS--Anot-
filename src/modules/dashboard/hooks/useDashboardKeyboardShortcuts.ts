/**
 * useDashboardKeyboardShortcuts — Centralized keyboard shortcuts for the admin dashboard.
 */
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export function useDashboardKeyboardShortcuts() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key === "F8") {
        e.preventDefault();
        navigate("/dashboard/pdv");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate]);
}
