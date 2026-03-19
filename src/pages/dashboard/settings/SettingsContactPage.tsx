import { useOutletContext } from "react-router-dom";
import type { SettingsOutletContext } from "@/pages/dashboard/SettingsPage";
import SettingsContactTab from "@/modules/admin/components/settings/SettingsContactTab";

export default function SettingsContactPage() {
  const { settings, setSettings } = useOutletContext<SettingsOutletContext>();
  return <SettingsContactTab settings={settings} setSettings={setSettings} />;
}
