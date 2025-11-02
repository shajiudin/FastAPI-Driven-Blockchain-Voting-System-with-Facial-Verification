import { useState, useRef, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Camera, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

interface FacialRecognitionProps {
  referenceImageUrl?: string;
  onVerificationComplete: (verified: boolean, confidence?: number) => void;
  onImageCaptured?: (imageBlob: Blob) => void;
}

export function FacialRecognition({ 
  referenceImageUrl, 
  onVerificationComplete,
  onImageCaptured 
}: FacialRecognitionProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string>('');
  const [verificationResult, setVerificationResult] = useState<{
    verified: boolean;
    confidence: number;
  } | null>(null);

  const startCamera = useCallback(async () => {
    try {
      setError('');
      setProgress(10);
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: 640, 
          height: 480,
          facingMode: 'user'
        } 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsStreaming(true);
        setProgress(100);
      }
    } catch (err) {
      setError('Camera access denied. Please allow camera permission and try again.');
      setProgress(0);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsStreaming(false);
    }
  }, []);

  const captureImage = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    const context = canvas.getContext('2d');
    
    if (!context) return;

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert to blob
    canvas.toBlob((blob) => {
      if (blob) {
        const imageUrl = URL.createObjectURL(blob);
        setCapturedImage(imageUrl);
        onImageCaptured?.(blob);
      }
    }, 'image/jpeg', 0.8);

    stopCamera();
  }, [stopCamera, onImageCaptured]);

  const performFacialRecognition = useCallback(async () => {
    if (!capturedImage) {
      setError('Please capture an image first');
      return;
    }

    setIsLoading(true);
    setProgress(0);

    try {
      setProgress(20);
      
      // Simulated facial recognition process
      // In a real implementation, you would:
      // 1. Load a face detection model
      // 2. Extract face embeddings from both images
      // 3. Compare embeddings for similarity
      
      setProgress(50);
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setProgress(80);
      
      // Simulated result - in real implementation, this would be actual comparison
      const mockConfidence = 0.85 + Math.random() * 0.1; // 85-95% confidence
      const verified = mockConfidence > 0.8;
      
      setProgress(100);
      
      const result = { verified, confidence: mockConfidence };
      setVerificationResult(result);
      onVerificationComplete(verified, mockConfidence);
      
    } catch (err) {
      setError('Facial recognition failed. Please try again.');
      onVerificationComplete(false);
    } finally {
      setIsLoading(false);
    }
  }, [capturedImage, onVerificationComplete]);

  const retake = () => {
    setCapturedImage('');
    setVerificationResult(null);
    setError('');
    startCamera();
  };

  useEffect(() => {
    return () => {
      stopCamera();
      if (capturedImage) {
        URL.revokeObjectURL(capturedImage);
      }
    };
  }, [stopCamera, capturedImage]);

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Camera className="h-5 w-5" />
          <CardTitle>Facial Recognition Verification</CardTitle>
        </div>
        <CardDescription>
          Please capture a clear photo of your face for identity verification
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {(isLoading || progress > 0 && progress < 100) && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Processing...</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        )}

        <div className="flex flex-col items-center space-y-4">
          {!capturedImage && !verificationResult && (
            <>
              <div className="relative">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  className="w-full max-w-md rounded-lg border"
                  style={{ display: isStreaming ? 'block' : 'none' }}
                />
                {!isStreaming && (
                  <div className="w-full max-w-md h-64 bg-muted rounded-lg border flex items-center justify-center">
                    <div className="text-center">
                      <Camera className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground">Camera not active</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                {!isStreaming ? (
                  <Button onClick={startCamera}>
                    <Camera className="h-4 w-4 mr-2" />
                    Start Camera
                  </Button>
                ) : (
                  <Button onClick={captureImage}>
                    <Camera className="h-4 w-4 mr-2" />
                    Capture Photo
                  </Button>
                )}
              </div>
            </>
          )}

          {capturedImage && !verificationResult && (
            <>
              <div className="space-y-4">
                <img
                  src={capturedImage}
                  alt="Captured"
                  className="w-full max-w-md rounded-lg border"
                />
                <div className="flex gap-2 justify-center">
                  <Button variant="outline" onClick={retake}>
                    Retake Photo
                  </Button>
                  <Button 
                    onClick={performFacialRecognition}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      'Verify Identity'
                    )}
                  </Button>
                </div>
              </div>
            </>
          )}

          {verificationResult && (
            <div className="text-center space-y-4">
              <div className={`p-4 rounded-lg ${verificationResult.verified ? 'bg-green-50 dark:bg-green-950' : 'bg-red-50 dark:bg-red-950'}`}>
                {verificationResult.verified ? (
                  <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                ) : (
                  <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
                )}
                <h3 className={`text-lg font-semibold ${verificationResult.verified ? 'text-green-900 dark:text-green-100' : 'text-red-900 dark:text-red-100'}`}>
                  {verificationResult.verified ? 'Verification Successful' : 'Verification Failed'}
                </h3>
                <p className={`text-sm ${verificationResult.verified ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
                  Confidence: {(verificationResult.confidence * 100).toFixed(1)}%
                </p>
              </div>
              
              {!verificationResult.verified && (
                <Button variant="outline" onClick={retake}>
                  Try Again
                </Button>
              )}
            </div>
          )}
        </div>

        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </CardContent>
    </Card>
  );
}