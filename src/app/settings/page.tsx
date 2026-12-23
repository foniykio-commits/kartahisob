import { InstallHelp } from "@/components/settings/install-help";
import { PinSettings } from "@/components/settings/pin-settings";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <InstallHelp />
      <PinSettings />
    </div>
  );
}
