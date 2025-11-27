"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Camera, CameraOff, Loader2, ScanLine } from "lucide-react"
import { extractAndMatchName } from "@/ai/flows/extract-and-match-name"
import { useToast } from "@/hooks/use-toast"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { cn } from "@/lib/utils"

type CameraFeedProps = {
  guestNames: string[];
  onMatchFound: (extractedName: string, matchedGuest: string) => void;
  isProcessing: boolean;
};

const CONFIDENCE_THRESHOLD = 0.5;

export function CameraFeed({ guestNames, onMatchFound, isProcessing }: CameraFeedProps) {
  const [isCameraOn, setIsCameraOn] = useState(false)
  const [extractedText, setExtractedText] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const { toast } = useToast()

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
      setExtractedText(null)
    }
  }, []);

  const captureAndProcessFrame = useCallback(async () => {
    if (isProcessing || isLoading || !videoRef.current || !canvasRef.current || !videoRef.current.srcObject) {
      return
    }

    setIsLoading(true)
    const video = videoRef.current
    const canvas = canvasRef.current
    const context = canvas.getContext("2d")

    if (context) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight)
      const imageDataUri = canvas.toDataURL("image/jpeg")

      try {
        const result = await extractAndMatchName({
          badgeImageDataUri: imageDataUri,
          expectedGuests: guestNames,
        })

        setExtractedText(result.extractedName)

        if (result.matchedGuest && (result.confidence ?? 0) > CONFIDENCE_THRESHOLD) {
          onMatchFound(result.extractedName, result.matchedGuest)
        }
      } catch (error) {
        console.error("Error processing frame:", error)
      } finally {
        setIsLoading(false)
      }
    } else {
      setIsLoading(false)
    }
  }, [guestNames, onMatchFound, isLoading, isProcessing])
  
  useEffect(() => {
    if (isCameraOn && !isProcessing) {
      intervalRef.current = setInterval(captureAndProcessFrame, 2000)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isCameraOn, isProcessing, captureAndProcessFrame])

  useEffect(() => {
    return () => stopCamera()
  }, [stopCamera])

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
        <canvas ref={canvasRef} className="hidden" />
      </CardContent>
      <CardFooter className="flex-col items-start gap-4">
        {extractedText && isCameraOn && !isProcessing && (
          <Alert>
            <ScanLine className="h-4 w-4" />
            <AlertTitle>Last Extracted Name</AlertTitle>
            <AlertDescription className="font-mono">{extractedText}</AlertDescription>
          </Alert>
        )}
        <Button onClick={isCameraOn ? stopCamera : startCamera} className="w-full" size="lg" disabled={isLoading}>
          {isCameraOn ? <CameraOff className="mr-2" /> : <Camera className="mr-2" />}
          {isCameraOn ? 'Stop Camera' : 'Start Camera'}
        </Button>
      </CardFooter>
    </Card>
  )
}
