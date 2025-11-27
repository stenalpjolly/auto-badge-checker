"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Camera, CameraOff, Loader2, ScanLine } from "lucide-react"
import { suggestLikelyMatch } from "@/ai/flows/suggest-likely-match"
import { extractAndMatchName } from "@/ai/flows/extract-and-match-name"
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
  addLog: (log: string) => void;
};

const CONFIDENCE_THRESHOLD = 0.7;

export function CameraFeed({ guestList, onMatchFound, isProcessing, addLog }: CameraFeedProps) {
  const [isCameraOn, setIsCameraOn] = useState(false)
  const [detectedText, setDetectedText] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const detectorRef = useRef<any>(null)
  const { toast } = useToast()
  const [ocrMethod, setOcrMethod] = useState<"device" | "server" | null>(null);

  useEffect(() => {
    if (!('TextDetector' in window)) {
        addLog("On-device OCR (TextDetector) not supported. Falling back to server-side OCR.");
        setOcrMethod("server");
        toast({
            variant: "default",
            title: "OCR Method",
            description: "On-device OCR not supported. Using server-side OCR as a fallback.",
            className: 'bg-accent text-accent-foreground border-accent'
        });
    } else {
        try {
            detectorRef.current = new window.TextDetector();
            addLog("On-device OCR (TextDetector) initialized successfully.");
            setOcrMethod("device");
        } catch (error) {
            console.error("Error creating TextDetector:", error);
            addLog(`Error initializing TextDetector: ${error}. Falling back to server-side OCR.`);
            setOcrMethod("server");
            toast({
                variant: "destructive",
                title: "OCR Initialization Failed",
                description: "Could not start on-device text detector. Using server-side OCR as fallback.",
            });
        }
    }
  }, [toast, addLog]);

  const startCamera = async () => {
    addLog("Attempting to start camera...");
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
          setIsCameraOn(true)
          addLog("Camera started successfully.");
        }
      } catch (error) {
        console.error("Error accessing camera:", error)
        addLog(`Error accessing camera: ${error}`);
        toast({
          variant: "destructive",
          title: "Camera Error",
          description: "Could not access the camera. Please check permissions.",
        })
      }
    }
  }

  const stopCamera = useCallback(() => {
    addLog("Stopping camera.");
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach(track => track.stop())
      videoRef.current.srcObject = null
      setIsCameraOn(false)
      setDetectedText(null)
    }
  }, [addLog]);

  const scanWithDeviceOcr = useCallback(async () => {
    if (!videoRef.current) return;
    addLog("Scanning frame with on-device OCR...");
    try {
        const features = await detectorRef.current.detect(videoRef.current);
        const allDetectedText = features.map((f: any) => f.rawValue).join(' ');

        if (allDetectedText.trim()) {
            addLog(`On-device OCR detected text: "${allDetectedText.trim()}"`);
            setDetectedText(allDetectedText.trim());
            
            addLog("Calling AI to suggest likely match...");
            const result = await suggestLikelyMatch({
                extractedName: allDetectedText.trim(),
                guestList: guestList,
            });
            addLog(`AI suggested match: ${result.likelyMatch} with confidence ${result.confidence}`);

            if (result.likelyMatch && (result.confidence ?? 0) > CONFIDENCE_THRESHOLD) {
                onMatchFound(allDetectedText.trim(), result.likelyMatch);
            }
        } else {
            addLog("No text detected in frame.");
            setDetectedText(null);
        }
    } catch (error) {
        console.error("Error during on-device text detection or matching:", error);
        addLog(`Error during on-device detection/matching: ${error}`);
    }
  }, [guestList, onMatchFound, addLog]);

  const scanWithServerOcr = useCallback(async () => {
    if (!videoRef.current) return;
    addLog("Capturing frame for server-side OCR...");

    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
        addLog("Failed to get canvas context for frame capture.");
        return;
    }
    context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUri = canvas.toDataURL("image/jpeg");

    addLog("Calling AI for server-side OCR and matching...");
    try {
        const result = await extractAndMatchName({
            badgeImageDataUri: dataUri,
            expectedGuests: guestList,
        });

        addLog(`Server OCR extracted: "${result.extractedName}". Matched: ${result.matchedGuest} (Confidence: ${result.confidence})`);
        setDetectedText(result.extractedName);

        if (result.matchedGuest && (result.confidence ?? 0) > CONFIDENCE_THRESHOLD) {
            onMatchFound(result.extractedName, result.matchedGuest);
        }
    } catch(error) {
        console.error("Error during server-side OCR and matching:", error);
        addLog(`Error during server-side detection/matching: ${error}`);
    }

  }, [guestList, onMatchFound, addLog]);


  const detectAndMatchText = useCallback(async () => {
    if (isProcessing || isLoading || !videoRef.current || !videoRef.current.srcObject || videoRef.current.readyState < 2) {
      return;
    }

    setIsLoading(true);

    if (ocrMethod === 'device') {
      await scanWithDeviceOcr();
    } else if (ocrMethod === 'server') {
      await scanWithServerOcr();
    } else {
      addLog("OCR method not determined yet, skipping scan.");
    }
    
    setIsLoading(false);

  }, [isLoading, isProcessing, addLog, ocrMethod, scanWithDeviceOcr, scanWithServerOcr]);
  
  useEffect(() => {
    if (isCameraOn && !isProcessing && ocrMethod) {
        const interval = ocrMethod === 'device' ? 1000 : 2000;
        addLog(`Starting detection loop with ${ocrMethod} OCR (interval: ${interval}ms).`);
        intervalRef.current = setInterval(detectAndMatchText, interval);
    } else {
      if (intervalRef.current) {
        addLog("Stopping detection loop.");
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        addLog("Clearing detection interval on cleanup.");
        clearInterval(intervalRef.current);
      }
    }
  }, [isCameraOn, isProcessing, detectAndMatchText, addLog, ocrMethod]);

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
