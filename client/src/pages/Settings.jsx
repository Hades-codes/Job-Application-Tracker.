import { useState } from 'react';
import { Check } from 'lucide-react';
import { PageContainer } from '../components/layout';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '../components/ui';
import { useToast } from '../context/ToastContext.jsx';
import {
  JOB_TYPES,
  getWorkspacePreferences,
  saveWorkspacePreferences,
} from '../utils/applicationConstants.js';

export default function Settings() {
  const { notifySuccess } = useToast();
  const initialPrefs = getWorkspacePreferences();
  const [displayName, setDisplayName] = useState(initialPrefs.displayName);
  const [defaultJobType, setDefaultJobType] = useState(initialPrefs.defaultJobType);
  const [saved, setSaved] = useState(false);

  const handleSave = (event) => {
    event.preventDefault();
    const next = saveWorkspacePreferences({ displayName, defaultJobType });
    setDisplayName(next.displayName);
    setDefaultJobType(next.defaultJobType);
    setSaved(true);
    notifySuccess('Workspace preferences saved');
    window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <PageContainer
      title="Settings"
      description="Manage your JobTrack workspace preferences."
    >
      <div className="max-w-2xl">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Profile Preferences</CardTitle>
              <CardDescription>
                Saved locally in this browser for your dashboard greeting and new application defaults.
              </CardDescription>
            </div>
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
              <div className="flex items-center gap-3 pt-2">
                <Button type="submit" variant="primary">
                  Save Preferences
                </Button>
                {saved && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <Check className="h-3.5 w-3.5" />
                    Preferences saved
                  </span>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
