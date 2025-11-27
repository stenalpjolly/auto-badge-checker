"use client"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Check, User, ScanLine, UserPlus, X } from "lucide-react"
import { Button } from "./ui/button"
import { ScrollArea } from "./ui/scroll-area";
import { cn } from "@/lib/utils";

type SuggestedMatch = {
    name: string;
    confidence: number;
}

type ConfirmationDialogProps = {
  open: boolean
  extractedName: string | null
  suggestedMatches: SuggestedMatch[];
  onConfirmMatch: (guestName: string) => void
  onConfirmNew: () => void
  onCancel: () => void
}

export function ConfirmationDialog({
  open,
  extractedName,
  suggestedMatches,
  onConfirmMatch,
  onConfirmNew,
  onCancel,
}: ConfirmationDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>Review Scan</AlertDialogTitle>
          <AlertDialogDescription>
            Confirm the suggested match or add the person as a new guest.
          </AlertDialogDescription>
        </AlertDialogHeader>
        
        <div className="my-4 space-y-4">
          <div className="flex items-center gap-4 rounded-lg border p-4">
            <ScanLine className="h-6 w-6 text-muted-foreground" />
            <div>
              <p className="text-sm text-muted-foreground">Extracted from badge</p>
              <p className="text-lg font-semibold">{extractedName || "..."}</p>
            </div>
          </div>
          
          <div>
            <p className='text-sm font-medium mb-2'>
              Suggested Matches
            </p>
            <ScrollArea className="h-48 rounded-md border">
                <div className="p-2 space-y-2">
                {suggestedMatches.length > 0 ? (
                    suggestedMatches.map((match) => (
                    <button
                        key={match.name}
                        onClick={() => onConfirmMatch(match.name)}
                        className="w-full text-left p-3 rounded-md transition-colors hover:bg-accent hover:text-accent-foreground flex justify-between items-center"
                    >
                        <div>
                            <p className="font-semibold">{match.name}</p>
                            <p className="text-xs text-muted-foreground">
                                Confidence: {(match.confidence * 100).toFixed(0)}%
                            </p>
                        </div>
                        <Check className="h-5 w-5 text-primary" />
                    </button>
                    ))
                ) : (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                        No suggestions found in the guest list.
                    </div>
                )}
                </div>
            </ScrollArea>
          </div>
        </div>

        <AlertDialogFooter>
          <div className="w-full flex flex-col sm:flex-row-reverse gap-2">
             <Button onClick={onConfirmNew} variant="outline">
              <UserPlus className="mr-2 h-4 w-4" />
              Add as New Guest
            </Button>
            <Button onClick={onCancel} variant="secondary">
              <X className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
