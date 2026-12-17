import { useState } from 'react';
import { Check } from 'lucide-react';
import { PageContainer } from '../components/layout';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '../components/ui';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  JOB_TYPES,
  getWorkspacePreferences,
  saveWorkspacePreferences,
} from '../utils/applicationConstants.js';

function SwitchToggle({ checked, onChange, label, description }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className="flex w-full items-center justify-between gap-4 py-2 text-left"
    >
      <div>
        <p className="text-sm font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
          {label}
        </p>
        <p className="text-xs text-[#464555] dark:text-[#C7C4D8]">
          {description}
        </p>
      </div>
      <span
        className={`flex h-6 w-11 shrink-0 items-center rounded-full p-1 transition-colors duration-150 ${
          checked
            ? 'justify-end bg-[#3525CD] dark:bg-[#C3C0FF]'
            : 'justify-start bg-[#C7C4D8] dark:bg-[#464555]'
        }`}
      >
        <span
          className={`h-4 w-4 rounded-full transition-transform ${
            checked
              ? 'bg-white dark:bg-[#1D00A5]'
              : 'bg-white dark:bg-[#E4E1EE]'
          }`}
        />
      </span>
    </button>
  );
}

export default function Settings() {
  const { notifySuccess } = useToast();
  const { isDark, toggleTheme } = useTheme();
  const initialPrefs = getWorkspacePreferences();

  const [displayName, setDisplayName] = useState(initialPrefs.displayName);
  const [defaultJobType, setDefaultJobType] = useState(
    initialPrefs.defaultJobType
  );
  const [weeklyGoal, setWeeklyGoal] = useState(String(initialPrefs.weeklyGoal));
  const [enable3D, setEnable3D] = useState(initialPrefs.enable3D);
  const [saved, setSaved] = useState(false);

  const handleSave = (event) => {
    event.preventDefault();
    const next = saveWorkspacePreferences({
      displayName,
      defaultJobType,
      weeklyGoal,
      enable3D,
    });
    setDisplayName(next.displayName);
    setDefaultJobType(next.defaultJobType);
    setWeeklyGoal(String(next.weeklyGoal));
    setEnable3D(next.enable3D);
    setSaved(true);
    notifySuccess('Workspace preferences saved');
    window.setTimeout(() => setSaved(false), 2000);
  };

  const handleToggle3D = () => {
    const nextValue = !enable3D;
    setEnable3D(nextValue);
    saveWorkspacePreferences({ enable3D: nextValue });
    notifySuccess(
      nextValue ? '3D Tilt & Depth enabled' : '3D Tilt & Depth reduced'
    );
  };

  return (
    <PageContainer
      title="Settings"
      description="Manage your workspace preferences, weekly goals, and visual theme."
    >
      <div className="grid max-w-4xl gap-6 lg:grid-cols-12">
        {/* Profile & Goals */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-lg sm:text-xl">
              Profile &amp; Goals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <Input
                label="Display Name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Enter your name"
                maxLength={60}
              />
              <Select
                label="Default Job Type"
                value={defaultJobType}
                onChange={(e) => setDefaultJobType(e.target.value)}
                options={JOB_TYPES}
              />
              <Input
                label="Weekly Application Target"
                type="number"
                min={1}
                max={100}
                value={weeklyGoal}
                onChange={(e) => setWeeklyGoal(e.target.value)}
                className="font-mono"
                helperText="Drives your Dashboard Search Momentum ring"
              />
              <div className="flex items-center gap-3 pt-2">
                <Button type="submit" variant="primary">
                  Save Preferences
                </Button>
                {saved && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] dark:text-[#4ADE80]">
                    <Check className="h-3.5 w-3.5" />
                    Preferences saved
                  </span>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Appearance & 3D */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-lg sm:text-xl">
              Appearance &amp; 3D
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <SwitchToggle
              checked={isDark}
              onChange={toggleTheme}
              label="Dark Mode"
              description={
                isDark
                  ? 'Deep obsidian-indigo surface'
                  : 'Soft lavender-indigo daylight surface'
              }
            />

            <div className="border-t border-[#C7C4D8]/50 pt-4 dark:border-[#464555]/50">
              <SwitchToggle
                checked={enable3D}
                onChange={handleToggle3D}
                label="3D Tilt &amp; Depth"
                description="Interactive perspective on hero cards"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
