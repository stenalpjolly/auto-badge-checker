"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Check, User, ScanLine, UserPlus, X } from "lucide-react"
import { Button } from "./ui/button"

type ConfirmationDialogProps = {
  open: boolean
  extractedName: string | null
  matchedGuest: string | null
  onConfirmMatch: () => void
  onConfirmNew: () => void
  onCancel: () => void
}

export function ConfirmationDialog({
  open,
  extractedName,
  matchedGuest,
  onConfirmMatch,
  onConfirmNew,
  onCancel,
}: ConfirmationDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Review Scan</AlertDialogTitle>
          <AlertDialogDescription>
            Review the scanned name and choose an action below.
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
          {matchedGuest && (
            <div className='flex items-center gap-4 rounded-lg border border-primary/50 bg-primary/5 p-4'>
              <User className="h-6 w-6 text-primary" />
              <div>
                <p className='text-sm text-primary/80'>
                  Suggested match from guest list
                </p>
                <p className='text-lg font-semibold text-primary'>
                  {matchedGuest}
                </p>
              </div>
            </div>
          )}
        </div>
        <AlertDialogFooter>
          <div className="w-full flex flex-col sm:flex-row-reverse gap-2">
            <Button onClick={onCancel} variant="outline">
              <X className="mr-2 h-4 w-4" />
              Cancel
            </Button>
            <Button onClick={onConfirmNew}>
              <UserPlus className="mr-2 h-4 w-4" />
              Add as New Guest
            </Button>
            {matchedGuest && (
              <AlertDialogAction onClick={onConfirmMatch}>
                <Check className="mr-2 h-4 w-4" />
                Confirm Match
              </AlertDialogAction>
            )}
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
