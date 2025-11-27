"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Camera, CameraOff, Loader2, ScanLine, Zap, Scan } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { createWorker } from "tesseract.js"
import { extractAndMatchName, type ExtractAndMatchNameOutput } from "@/ai/flows/extract-and-match-name"
import { Switch } from "./ui/switch"
import { Label } from "./ui/label"

type CameraFeedProps = {
  guestList: string[];
  onMatchFound: (result: ExtractAndMatchNameOutput) => void;
  isProcessing: boolean;
  addLog: (log: string) => void;
};

const TESSERACT_CONFIDENCE_THRESHOLD = 50;

export function CameraFeed({ guestList, onMatchFound, isProcessing, addLog }: CameraFeedProps) {
  const [isCameraOn, setIsCameraOn] = useState(false)
  const [isAutoDetectOn, setIsAutoDetectOn] = useState(true)
  const [detectedText, setDetectedText] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const workerRef = useRef<Tesseract.Worker | null>(null)
  const { toast } = useToast()

  const onMatchFoundRef = useRef(onMatchFound);
  onMatchFoundRef.current = onMatchFound;
  
  const addLogRef = useRef(addLog);
  addLogRef.current = addLog;

  // Initialize Tesseract worker
  useEffect(() => {
    const initializeWorker = async () => {
      addLogRef.current("Initializing Tesseract worker...");
      try {
        const worker = await createWorker('eng');
        workerRef.current = worker;
        addLogRef.current("Tesseract worker initialized.");
      } catch (error) {
        addLogRef.current(`Tesseract worker failed to initialize: ${error}`);
        toast({
          variant: "destructive",
          title: "OCR Initialization Error",
          description: "Could not initialize on-device OCR.",
        });
      }
    };
    initializeWorker();

    return () => {
      workerRef.current?.terminate();
      addLogRef.current("Tesseract worker terminated.");
    }
  }, [toast]);


  const startCamera = useCallback(async () => {
    addLogRef.current("Attempting to start camera...");
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
          setIsCameraOn(true)
          addLogRef.current("Camera started successfully.");
        }
      } catch (error) {
        console.error("Error accessing camera:", error)
        addLogRef.current(`Error accessing camera: ${error}`);
        toast({
          variant: "destructive",
          title: "Camera Error",
          description: "Could not access the camera. Please check permissions.",
        })
      }
    }
  }, [toast]);

  const stopCamera = useCallback(() => {
    addLogRef.current("Stopping camera.");
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach(track => track.stop())
      videoRef.current.srcObject = null
      setIsCameraOn(false)
      setDetectedText(null)
    }
  }, []);

  const scanAndMatch = useCallback(async (forceGemini = false) => {
    if (!videoRef.current || isLoading || isProcessing) return;
    
    setIsLoading(true);
    addLogRef.current(`Capturing frame... (Mode: ${forceGemini ? 'Manual/Gemini-Only' : 'Auto/Tesseract-First'})`);

    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
        addLogRef.current("Failed to get canvas context for frame capture.");
        setIsLoading(false);
        return;
    }
    context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUri = canvas.toDataURL("image/jpeg");

    try {
      if (!forceGemini) {
        if (!workerRef.current) {
          addLogRef.current("Tesseract worker not ready, skipping auto-scan.");
          setIsLoading(false);
          return;
        }
        addLogRef.current("Performing on-device OCR with Tesseract to detect text presence...");
        const { data } = await workerRef.current.recognize(dataUri);
        
        if (!data.text || data.confidence < TESSERACT_CONFIDENCE_THRESHOLD) {
          addLogRef.current(`Tesseract found no significant text (confidence: ${data.confidence}). Skipping Gemini call.`);
          setDetectedText(null);
          setIsLoading(false);
          return;
        }
        
        addLogRef.current(`Tesseract detected text presence (confidence: ${data.confidence}): "${data.text.substring(0, 50)}..."`);
        setDetectedText("Text detected, now verifying with AI...");
      }

      addLogRef.current("Text found or manual capture triggered. Calling Gemini for high-accuracy OCR and matching...");
      const result = await extractAndMatchName({
          badgeImageDataUri: dataUri,
          expectedGuests: guestList,
      });

      addLogRef.current(`Gemini extracted: "${result.extractedName}". Matched: ${result.matchedGuest} (Confidence: ${result.confidence})`);
      
      if (result.extractedName) {
        setDetectedText(result.extractedName);
        onMatchFoundRef.current(result);
      } else {
        setDetectedText(null);
        addLogRef.current("Gemini did not extract a name.");
        toast({
            variant: "default",
            title: "No Name Found",
            description: "The AI could not identify a name on the badge. Please try again.",
        });
      }

    } catch(error) {
        console.error("Error during scan and match process:", error);
        addLogRef.current(`Error during scan and match: ${error}`);
        toast({
            variant: "destructive",
            title: "Scan Error",
            description: "Failed to process the image. Please try again.",
        });
    } finally {
      setIsLoading(false);
    }
  }, [guestList, toast, isLoading, isProcessing]);

  const scanAndMatchRef = useRef(scanAndMatch);
  scanAndMatchRef.current = scanAndMatch;
  
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isCameraOn && !isProcessing && isAutoDetectOn) {
      const intervalMs = 3000; // Scan every 3 seconds
      addLogRef.current(`Starting auto-detection loop (interval: ${intervalMs}ms).`);
      interval = setInterval(() => {
        scanAndMatchRef.current(false);
      }, intervalMs);
    } else {
      if (interval) {
        addLogRef.current("Stopping auto-detection loop.");
        clearInterval(interval);
      }
    }

    return () => {
      if (interval) {
        addLogRef.current("Clearing detection interval on cleanup.");
        clearInterval(interval);
      }
    }
  }, [isCameraOn, isProcessing, isAutoDetectOn]);

  useEffect(() => {
    // Cleanup camera on component unmount
    return () => stopCamera();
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
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <Button onClick={isCameraOn ? stopCamera : startCamera} size="lg" disabled={isLoading && !isProcessing}>
                {isCameraOn ? <CameraOff /> : <Camera />}
                {isCameraOn ? 'Stop Camera' : 'Start Camera'}
            </Button>
            <div className="flex items-center justify-center space-x-2">
                <Switch 
                    id="auto-detect-switch" 
                    checked={isAutoDetectOn} 
                    onCheckedChange={setIsAutoDetectOn} 
                    disabled={!isCameraOn}
                />
                <Label htmlFor="auto-detect-switch" className={cn(!isCameraOn && "text-muted-foreground")}>Auto-detect</Label>
            </div>
        </div>
         {isCameraOn && (
            <Button 
                onClick={() => scanAndMatch(true)} 
                className="w-full" 
                variant="outline"
                disabled={isAutoDetectOn || isLoading || isProcessing}
            >
                <Scan className="mr-2"/>
                Capture Manually
            </Button>
         )}

      </CardFooter>
    </Card>
  )
}
