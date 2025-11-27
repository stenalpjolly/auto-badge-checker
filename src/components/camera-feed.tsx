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
import Tesseract from "tesseract.js";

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
  const { toast } = useToast()
  const [ocrMethod, setOcrMethod] = useState<"device" | "server">("device");
  const onMatchFoundRef = useRef(onMatchFound);
  onMatchFoundRef.current = onMatchFound;

  useEffect(() => {
    addLog("Using Tesseract.js for on-device OCR.");
    setOcrMethod("device");
  }, [addLog]);

  const startCamera = useCallback(async () => {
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
  }, [addLog, toast]);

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
    addLog("Scanning frame with Tesseract.js...");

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

    try {
        const result = await Tesseract.recognize(dataUri, 'eng', {
            logger: m => addLog(`Tesseract: ${m.status} (${(m.progress * 100).toFixed(0)}%)`),
        });
        const allDetectedText = result.data.text;

        if (allDetectedText.trim()) {
            addLog(`Tesseract.js detected text: "${allDetectedText.trim()}"`);
            setDetectedText(allDetectedText.trim());
            
            addLog("Calling AI to suggest likely match...");
            const matchResult = await suggestLikelyMatch({
                extractedName: allDetectedText.trim(),
                guestList: guestList,
            });
            addLog(`AI suggested match: ${matchResult.likelyMatch} with confidence ${matchResult.confidence}`);

            if (matchResult.likelyMatch && (matchResult.confidence ?? 0) > CONFIDENCE_THRESHOLD) {
                onMatchFoundRef.current(allDetectedText.trim(), matchResult.likelyMatch);
            }
        } else {
            addLog("No text detected in frame by Tesseract.js.");
            setDetectedText(null);
        }
    } catch (error) {
        console.error("Error during Tesseract.js text detection or matching:", error);
        addLog(`Error during on-device detection/matching: ${error}. Falling back to server OCR for next scan.`);
        setOcrMethod("server");
    }
  }, [guestList, addLog]);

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
            onMatchFoundRef.current(result.extractedName, result.matchedGuest);
        }
    } catch(error) {
        console.error("Error during server-side OCR and matching:", error);
        addLog(`Error during server-side detection/matching: ${error}`);
    }

  }, [guestList, addLog]);


  const detectAndMatchText = useCallback(async () => {
    if (isLoading || !videoRef.current || !videoRef.current.srcObject || videoRef.current.readyState < 2) {
      return;
    }

    setIsLoading(true);

    if (ocrMethod === 'device') {
      await scanWithDeviceOcr();
    } else if (ocrMethod === 'server') {
      await scanWithServerOcr();
    }
    
    setIsLoading(false);

  }, [isLoading, ocrMethod, scanWithDeviceOcr, scanWithServerOcr]);

  const detectAndMatchTextRef = useRef(detectAndMatchText);
  detectAndMatchTextRef.current = detectAndMatchText;
  
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isCameraOn && !isProcessing) {
      const intervalMs = ocrMethod === 'device' ? 2000 : 3000;
      addLog(`Starting detection loop with ${ocrMethod} OCR (interval: ${intervalMs}ms).`);
      interval = setInterval(() => {
        detectAndMatchTextRef.current();
      }, intervalMs);
    } else {
      if (interval) {
        addLog("Stopping detection loop.");
        clearInterval(interval);
      }
    }

    return () => {
      if (interval) {
        addLog("Clearing detection interval on cleanup.");
        clearInterval(interval);
      }
    }
  }, [isCameraOn, isProcessing, addLog, ocrMethod]);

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
