"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Camera, CameraOff, Loader2, ScanLine } from "lucide-react"
import { suggestLikelyMatch } from "@/ai/flows/suggest-likely-match"
import { useToast } from "@/hooks/use-toast"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { cn } from "@/lib/utils"

declare global {
  interface Window {
    TextDetector: any;
  }
}

type CameraFeedProps = {
  guestList: string[];
  onMatchFound: (detectedText: string, matchedGuest: string) => void;
  isProcessing: boolean;
};

const CONFIDENCE_THRESHOLD = 0.7; // We can be more confident now

export function CameraFeed({ guestList, onMatchFound, isProcessing }: CameraFeedProps) {
  const [isCameraOn, setIsCameraOn] = useState(false)
  const [detectedText, setDetectedText] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const detectorRef = useRef<any>(null)
  const { toast } = useToast()

  // Initialize the TextDetector
  useEffect(() => {
    if (!('TextDetector' in window)) {
        toast({
            variant: "destructive",
            title: "Unsupported Browser",
            description: "On-device OCR is not supported in this browser. The app may not function correctly.",
        });
    } else {
        try {
            detectorRef.current = new window.TextDetector();
        } catch (error) {
            console.error("Error creating TextDetector:", error);
            toast({
                variant: "destructive",
                title: "OCR Initialization Failed",
                description: "Could not start the on-device text detector.",
            });
        }
    }
  }, [toast]);

  const startCamera = async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
          setIsCameraOn(true)
        }
      } catch (error) {
        console.error("Error accessing camera:", error)
        toast({
          variant: "destructive",
          title: "Camera Error",
          description: "Could not access the camera. Please check permissions.",
        })
      }
    }
  }

  const stopCamera = useCallback(() => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach(track => track.stop())
      videoRef.current.srcObject = null
      setIsCameraOn(false)
      setDetectedText(null)
    }
  }, []);

  const detectAndMatchText = useCallback(async () => {
    if (isProcessing || isLoading || !detectorRef.current || !videoRef.current || !videoRef.current.srcObject || videoRef.current.readyState < 2) {
      return;
    }

    setIsLoading(true);
    try {
        const features = await detectorRef.current.detect(videoRef.current);
        const allDetectedText = features.map((f: any) => f.rawValue).join(' ');

        if (allDetectedText.trim()) {
            setDetectedText(allDetectedText.trim());
            
            // Now, call the AI to find the best match
            const result = await suggestLikelyMatch({
                extractedName: allDetectedText.trim(),
                guestList: guestList,
            });

            if (result.likelyMatch && (result.confidence ?? 0) > CONFIDENCE_THRESHOLD) {
                onMatchFound(allDetectedText.trim(), result.likelyMatch);
            }
        } else {
            setDetectedText(null);
        }
    } catch (error) {
        console.error("Error during text detection or matching:", error);
    } finally {
        setIsLoading(false);
    }
  }, [guestList, onMatchFound, isLoading, isProcessing]);
  
  useEffect(() => {
    if (isCameraOn && !isProcessing) {
      intervalRef.current = setInterval(detectAndMatchText, 1000); // Scan every second
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
  }, [isCameraOn, isProcessing, detectAndMatchText]);

  useEffect(() => {
    return () => stopCamera()
  }, [stopCamera]);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle>Live Attendance Scanner</CardTitle>
      </CardHeader>
      <CardContent className="flex-grow flex items-center justify-center relative">
        <div className="aspect-video w-full max-w-full bg-muted rounded-md overflow-hidden relative flex items-center justify-center shadow-inner">
          <video
            ref={videoRef}
            className={cn("w-full h-full object-cover", isCameraOn ? 'block' : 'hidden')}
            playsInline
            muted
          />
          {!isCameraOn && <Camera className="size-16 text-muted-foreground" />}

          {(isLoading || isProcessing) && (
            <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white z-10 transition-opacity duration-300">
              <Loader2 className="animate-spin size-8 mb-2" />
              <p className="text-sm font-medium">{isProcessing ? "Confirming..." : "Scanning..."}</p>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex-col items-start gap-4">
        {detectedText && isCameraOn && !isProcessing && (
          <Alert>
            <ScanLine className="h-4 w-4" />
            <AlertTitle>Detected Text</AlertTitle>
            <AlertDescription className="font-mono">{detectedText}</AlertDescription>
          </Alert>
        )}
        <Button onClick={isCameraOn ? stopCamera : startCamera} className="w-full" size="lg" disabled={isLoading && !isProcessing}>
          {isCameraOn ? <CameraOff className="mr-2" /> : <Camera className="mr-2" />}
          {isCameraOn ? 'Stop Camera' : 'Start Camera'}
        </Button>
      </CardFooter>
    </Card>
  )
}
