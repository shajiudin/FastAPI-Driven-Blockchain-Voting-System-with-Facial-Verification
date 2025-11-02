import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { User, Mail, Shield, Calendar, CheckCircle, XCircle, Camera, Upload } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { FacialRecognition } from '@/components/FacialRecognition';
import { apiClient } from '@/lib/api';

export default function Profile() {
  const { user, profile, updateProfile } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showFacialDialog, setShowFacialDialog] = useState(false);
  const [showVerificationDialog, setShowVerificationDialog] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    cnic_or_student_id: '',
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || '',
        cnic_or_student_id: profile.cnic_or_student_id || '',
      });
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.full_name.trim() || !formData.cnic_or_student_id.trim()) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      await updateProfile(formData);
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    } catch (error: any) {
      console.error('Profile update error:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // ✅ Fixed: Convert Blob → Base64 properly
  const handleImageCaptured = async (imageBlob: Blob) => {
    if (!user || !profile) return;

    setUploadingImage(true);
    try {
      const reader = new FileReader();

      // Convert Blob to Base64
      const imageBase64: string = await new Promise((resolve, reject) => {
        reader.onloadend = () => resolve(reader.result?.toString().split(',')[1] || '');
        reader.onerror = reject;
        reader.readAsDataURL(imageBlob);
      });

      const placeholderUrl = `data:image/jpeg;base64,${imageBase64}`;

      // Update profile with the Base64 facial image
      await updateProfile({ facial_image_url: placeholderUrl });

      toast({
        title: "Success",
        description: "Facial recognition image uploaded successfully",
      });

      setShowFacialDialog(false);
    } catch (error) {
      console.error('Error uploading image:', error);
      toast({
        title: "Error",
        description: "Failed to upload facial recognition image",
        variant: "destructive",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleVerificationComplete = async (verified: boolean, confidence?: number) => {
    if (verified) {
      toast({
        title: "Verification Successful",
        description: `Identity verified with ${confidence ? (confidence * 100).toFixed(1) : '85'}% confidence`,
      });

      await updateProfile({ is_verified: true });
      setShowVerificationDialog(false);
    } else {
      toast({
        title: "Verification Failed",
        description: "Please try again with better lighting and positioning",
        variant: "destructive",
      });
    }
  };

  if (!user || !profile) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">My Profile</h1>
        <p className="text-muted-foreground">Manage your account information and settings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Overview */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Profile Overview</CardTitle>
            <CardDescription>Your account status and information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col items-center space-y-4">
              <Avatar className="h-20 w-20">
                <AvatarImage src={profile.facial_image_url || ''} />
                <AvatarFallback className="text-lg">
                  {profile.full_name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              
              <div className="text-center">
                <h3 className="font-semibold text-lg">{profile.full_name}</h3>
                <p className="text-sm text-muted-foreground">{profile.cnic_or_student_id}</p>
              </div>

              <Badge variant={profile.role === 'admin' ? 'default' : 'secondary'} className="capitalize">
                <Shield className="h-3 w-3 mr-1" />
                {profile.role}
              </Badge>

              {!profile.facial_image_url && (
                <Button 
                  onClick={() => setShowFacialDialog(true)}
                  variant="outline"
                  size="sm"
                >
                  <Camera className="h-3 w-3 mr-2" />
                  Add Photo
                </Button>
              )}
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Verification Status</span>
                {profile.is_verified ? (
                  <Badge variant="default" className="bg-green-100 text-green-800">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Verified
                  </Badge>
                ) : (
                  <Badge variant="secondary">
                    <XCircle className="h-3 w-3 mr-1" />
                    Unverified
                  </Badge>
                )}
              </div>

              {!profile.is_verified && (
                <Button 
                  onClick={() => setShowVerificationDialog(true)}
                  className="w-full"
                  variant="default"
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Verify Identity
                </Button>
              )}

              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Member Since</span>
                <span className="text-sm">
                  {new Date(profile.created_at).toLocaleDateString()}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Email</span>
                <span className="text-sm">{user.email}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profile Form */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>Update your personal details</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={user.email}
                    disabled
                    className="bg-muted"
                  />
                  <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="full_name">Full Name *</Label>
                  <Input
                    id="full_name"
                    type="text"
                    placeholder="Enter your full name"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cnic">CNIC/Student ID *</Label>
                  <Input
                    id="cnic"
                    type="text"
                    placeholder="Enter your CNIC or Student ID"
                    value={formData.cnic_or_student_id}
                    onChange={(e) => setFormData({ ...formData, cnic_or_student_id: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <>
                      <Upload className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Facial Recognition Dialog - Add Photo */}
      <Dialog open={showFacialDialog} onOpenChange={setShowFacialDialog}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Add Facial Recognition Photo</DialogTitle>
            <DialogDescription>
              Capture a clear photo of your face for verification
            </DialogDescription>
          </DialogHeader>
          
          <FacialRecognition
            onImageCaptured={handleImageCaptured}
            onVerificationComplete={() => {}}
          />
          
          {uploadingImage && (
            <div className="flex items-center justify-center py-4">
              <Upload className="h-4 w-4 mr-2 animate-spin" />
              <span>Uploading image...</span>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Facial Recognition Dialog - Verify Identity */}
      <Dialog open={showVerificationDialog} onOpenChange={setShowVerificationDialog}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Verify Your Identity</DialogTitle>
            <DialogDescription>
              Complete facial recognition to verify your account
            </DialogDescription>
          </DialogHeader>
          
          <FacialRecognition
            referenceImageUrl={profile.facial_image_url}
            onVerificationComplete={handleVerificationComplete}
            onImageCaptured={async () => {}}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
