import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { 
  Bell, 
  Shield, 
  Palette, 
  Globe, 
  Monitor,
  Smartphone,
  Lock,
  Eye,
  Download,
  Trash2,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import {
  AlertDialog as AlertDialogComponent,
  AlertDialogAction as AlertDialogActionComponent,
  AlertDialogCancel as AlertDialogCancelComponent,
  AlertDialogContent as AlertDialogContentComponent,
  AlertDialogDescription as AlertDialogDescriptionComponent,
  AlertDialogFooter as AlertDialogFooterComponent,
  AlertDialogHeader as AlertDialogHeaderComponent,
  AlertDialogTitle as AlertDialogTitleComponent,
} from '@/components/ui/alert-dialog';
import { useNavigate } from 'react-router-dom';

// Theme management
const applyTheme = (theme: string) => {
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  
  if (theme === 'system') {
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    root.classList.add(systemTheme);
  } else {
    root.classList.add(theme);
  }
  
  localStorage.setItem('theme', theme);
};

// Initialize theme from localStorage or system preference
const getInitialTheme = () => {
  const stored = localStorage.getItem('theme');
  if (stored) return stored;
  
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  return 'system';
};

// Note: Language switching is implemented. For full i18n support,
// consider using a library like react-i18next or react-intl

export default function Settings() {
  const { toast } = useToast();
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [settings, setSettings] = useState({
    notifications: {
      email: true,
      push: false,
      sms: false,
      election_updates: true,
      vote_confirmations: true,
      security_alerts: true,
    },
    privacy: {
      profile_visibility: 'private',
      vote_privacy: 'anonymous',
      data_sharing: false,
    },
    appearance: {
      theme: getInitialTheme(),
      language: 'en',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    },
    security: {
      two_factor: false,
      login_alerts: true,
      session_timeout: '30',
    }
  });

  // Load settings on mount
  useEffect(() => {
    loadSettings();
  }, []);

  // Apply theme when it changes
  useEffect(() => {
    applyTheme(settings.appearance.theme);
    
    // Listen for system theme changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleThemeChange = (e: MediaQueryListEvent) => {
      if (settings.appearance.theme === 'system') {
        applyTheme('system');
      }
    };
    mediaQuery.addEventListener('change', handleThemeChange);
    
    return () => mediaQuery.removeEventListener('change', handleThemeChange);
  }, [settings.appearance.theme]);

  const loadSettings = async () => {
    try {
      const savedSettings = await apiClient.getSettings();
      if (savedSettings && Object.keys(savedSettings).length > 0) {
        setSettings(savedSettings);
        // Apply theme from loaded settings
        if (savedSettings.appearance?.theme) {
          applyTheme(savedSettings.appearance.theme);
        }
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      toast({
        title: "Error",
        description: "Failed to load settings. Using defaults.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async (updatedSettings: typeof settings) => {
    setSaving(true);
    try {
      await apiClient.updateSettings(updatedSettings);
      toast({
        title: "Settings Updated",
        description: "Your preferences have been saved successfully.",
      });
    } catch (error) {
      console.error('Error saving settings:', error);
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSettingChange = async (category: string, setting: string, value: any) => {
    const updatedSettings = {
      ...settings,
      [category]: {
        ...settings[category as keyof typeof settings],
        [setting]: value
      }
    };
    
    setSettings(updatedSettings);
    
    // Special handling for theme changes
    if (category === 'appearance' && setting === 'theme') {
      applyTheme(value);
    }
    
    // Special handling for push notifications
    if (category === 'notifications' && setting === 'push') {
      if (value === true) {
        await requestPushNotificationPermission();
      }
    }
    
    // Save to backend
    await saveSettings(updatedSettings);
  };

  const requestPushNotificationPermission = async () => {
    if ('Notification' in window && 'serviceWorker' in navigator) {
      try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          toast({
            title: "Push Notifications Enabled",
            description: "You will receive push notifications.",
          });
        } else {
          toast({
            title: "Permission Denied",
            description: "Push notifications require permission. Please enable them in your browser settings.",
            variant: "destructive",
          });
          // Revert the setting
          handleSettingChange('notifications', 'push', false);
        }
      } catch (error) {
        console.error('Error requesting notification permission:', error);
        toast({
          title: "Error",
          description: "Failed to enable push notifications.",
          variant: "destructive",
        });
        handleSettingChange('notifications', 'push', false);
      }
    } else {
      toast({
        title: "Not Supported",
        description: "Push notifications are not supported in your browser.",
        variant: "destructive",
      });
      handleSettingChange('notifications', 'push', false);
    }
  };

  const exportData = async () => {
    try {
      toast({
        title: "Exporting Data",
        description: "Preparing your data export...",
      });
      
      const data = await apiClient.exportUserData();
      
      // Create downloadable JSON file
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `verifid-votechain-data-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Data Exported",
        description: "Your data has been downloaded successfully.",
      });
    } catch (error) {
      console.error('Error exporting data:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export your data. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await apiClient.deleteAccount();
      toast({
        title: "Account Deleted",
        description: "Your account has been permanently deleted.",
      });
      
      // Sign out and redirect to auth
      await signOut();
      navigate('/auth');
    } catch (error) {
      console.error('Error deleting account:', error);
      toast({
        title: "Deletion Failed",
        description: "Failed to delete your account. Please try again.",
        variant: "destructive",
      });
    } finally {
      setDeleteDialogOpen(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const isAdmin = profile?.role === 'admin';

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account preferences and system settings</p>
      </div>

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notifications
          </CardTitle>
          <CardDescription>
            Configure how you want to receive notifications and updates
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="email-notifications" className="text-base">Email Notifications</Label>
                <p className="text-sm text-muted-foreground">Receive updates via email</p>
              </div>
              <Switch
                id="email-notifications"
                checked={settings.notifications.email}
                onCheckedChange={(checked) => handleSettingChange('notifications', 'email', checked)}
                disabled={saving}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="push-notifications" className="text-base">Push Notifications</Label>
                <p className="text-sm text-muted-foreground">Browser push notifications</p>
              </div>
              <Switch
                id="push-notifications"
                checked={settings.notifications.push}
                onCheckedChange={(checked) => handleSettingChange('notifications', 'push', checked)}
                disabled={saving}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="sms-notifications" className="text-base">SMS Notifications</Label>
                <p className="text-sm text-muted-foreground">Receive SMS updates (requires phone number)</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">Coming Soon</Badge>
                <Switch
                  id="sms-notifications"
                  checked={settings.notifications.sms}
                  onCheckedChange={(checked) => handleSettingChange('notifications', 'sms', checked)}
                  disabled={true}
                />
              </div>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="election-updates" className="text-base">Election Updates</Label>
                <p className="text-sm text-muted-foreground">New elections and status changes</p>
              </div>
              <Switch
                id="election-updates"
                checked={settings.notifications.election_updates}
                onCheckedChange={(checked) => handleSettingChange('notifications', 'election_updates', checked)}
                disabled={saving}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="vote-confirmations" className="text-base">Vote Confirmations</Label>
                <p className="text-sm text-muted-foreground">Confirmations when you vote</p>
              </div>
              <Switch
                id="vote-confirmations"
                checked={settings.notifications.vote_confirmations}
                onCheckedChange={(checked) => handleSettingChange('notifications', 'vote_confirmations', checked)}
                disabled={saving}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="security-alerts" className="text-base">Security Alerts</Label>
                <p className="text-sm text-muted-foreground">Important security notifications</p>
              </div>
              <Switch
                id="security-alerts"
                checked={settings.notifications.security_alerts}
                onCheckedChange={(checked) => handleSettingChange('notifications', 'security_alerts', checked)}
                disabled={saving}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Privacy Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Privacy & Security
          </CardTitle>
          <CardDescription>
            Control your privacy settings and data visibility
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base">Profile Visibility</Label>
                <p className="text-sm text-muted-foreground">Who can see your profile information</p>
              </div>
              <Select 
                value={settings.privacy.profile_visibility} 
                onValueChange={(value) => handleSettingChange('privacy', 'profile_visibility', value)}
                disabled={saving}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="public">Public</SelectItem>
                  <SelectItem value="private">Private</SelectItem>
                  <SelectItem value="admin_only">Admin Only</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base">Vote Privacy</Label>
                <p className="text-sm text-muted-foreground">How your votes are recorded</p>
              </div>
              <Select 
                value={settings.privacy.vote_privacy} 
                onValueChange={(value) => handleSettingChange('privacy', 'vote_privacy', value)}
                disabled={saving}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="anonymous">Anonymous</SelectItem>
                  <SelectItem value="pseudonymous">Pseudonymous</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="data-sharing" className="text-base">Data Sharing</Label>
                <p className="text-sm text-muted-foreground">Allow data sharing for analytics</p>
              </div>
              <Switch
                id="data-sharing"
                checked={settings.privacy.data_sharing}
                onCheckedChange={(checked) => handleSettingChange('privacy', 'data_sharing', checked)}
                disabled={saving}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Appearance Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Appearance & Language
          </CardTitle>
          <CardDescription>
            Customize the look and feel of your interface
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-base">Theme</Label>
              <Select 
                value={settings.appearance.theme} 
                onValueChange={(value) => handleSettingChange('appearance', 'theme', value)}
                disabled={saving}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">
                    <div className="flex items-center gap-2">
                      <Monitor className="h-4 w-4" />
                      Light
                    </div>
                  </SelectItem>
                  <SelectItem value="dark">
                    <div className="flex items-center gap-2">
                      <Smartphone className="h-4 w-4" />
                      Dark
                    </div>
                  </SelectItem>
                  <SelectItem value="system">
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4" />
                      System
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-base">Language</Label>
              <Select 
                value={settings.appearance.language} 
                onValueChange={(value) => handleSettingChange('appearance', 'language', value)}
                disabled={saving}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="ur">اردو (Urdu)</SelectItem>
                  <SelectItem value="ar">العربية (Arabic)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-base">Timezone</Label>
              <Select 
                value={settings.appearance.timezone} 
                onValueChange={(value) => handleSettingChange('appearance', 'timezone', value)}
                disabled={saving}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UTC">UTC</SelectItem>
                  <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                  <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                  <SelectItem value="Europe/London">London (GMT)</SelectItem>
                  <SelectItem value="Asia/Karachi">Karachi (PKT)</SelectItem>
                  <SelectItem value="Asia/Dubai">Dubai (GST)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Security Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            Account Security
          </CardTitle>
          <CardDescription>
            Manage your account security and authentication settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base">Two-Factor Authentication</Label>
                <p className="text-sm text-muted-foreground">Add extra security to your account</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">Coming Soon</Badge>
                <Switch
                  disabled
                  checked={settings.security.two_factor}
                  onCheckedChange={(checked) => handleSettingChange('security', 'two_factor', checked)}
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base">Login Alerts</Label>
                <p className="text-sm text-muted-foreground">Get notified of new logins</p>
              </div>
              <Switch
                checked={settings.security.login_alerts}
                onCheckedChange={(checked) => handleSettingChange('security', 'login_alerts', checked)}
                disabled={saving}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base">Session Timeout</Label>
                <p className="text-sm text-muted-foreground">Auto-logout after inactivity</p>
              </div>
              <Select 
                value={settings.security.session_timeout} 
                onValueChange={(value) => handleSettingChange('security', 'session_timeout', value)}
                disabled={saving}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">15 min</SelectItem>
                  <SelectItem value="30">30 min</SelectItem>
                  <SelectItem value="60">1 hour</SelectItem>
                  <SelectItem value="240">4 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Admin-specific Settings */}
      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Admin Settings
            </CardTitle>
            <CardDescription>
              Administrative preferences and controls
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h4 className="font-medium">System Monitoring</h4>
                <p className="text-sm text-muted-foreground">
                  Enable real-time monitoring of system activity
                </p>
              </div>
              <Switch
                checked={true}
                disabled={true}
              />
            </div>
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h4 className="font-medium">Audit Logs</h4>
                <p className="text-sm text-muted-foreground">
                  View and export system audit logs
                </p>
              </div>
              <Button variant="outline" size="sm">
                <Eye className="h-4 w-4 mr-2" />
                View Logs
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Data Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Data Management
          </CardTitle>
          <CardDescription>
            Export your data or delete your account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <h4 className="font-medium">Export Your Data</h4>
              <p className="text-sm text-muted-foreground">
                Download all your voting data and account information
              </p>
            </div>
            <Button variant="outline" onClick={exportData} disabled={saving}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>

          <div className="flex items-center justify-between p-4 border border-red-200 rounded-lg">
            <div>
              <h4 className="font-medium text-red-900">Delete Account</h4>
              <p className="text-sm text-red-700">
                Permanently delete your account and all associated data
              </p>
            </div>
            <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)} disabled={saving}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Delete Account Confirmation Dialog */}
      <AlertDialogComponent open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContentComponent>
          <AlertDialogHeaderComponent>
            <AlertDialogTitleComponent>Are you absolutely sure?</AlertDialogTitleComponent>
            <AlertDialogDescriptionComponent>
              This action cannot be undone. This will permanently delete your account
              and remove all your data from our servers. All your votes, profile information,
              and settings will be permanently deleted.
            </AlertDialogDescriptionComponent>
          </AlertDialogHeaderComponent>
          <AlertDialogFooterComponent>
            <AlertDialogCancelComponent>Cancel</AlertDialogCancelComponent>
            <AlertDialogActionComponent
              onClick={handleDeleteAccount}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Yes, delete my account
            </AlertDialogActionComponent>
          </AlertDialogFooterComponent>
        </AlertDialogContentComponent>
      </AlertDialogComponent>
    </div>
  );
}
