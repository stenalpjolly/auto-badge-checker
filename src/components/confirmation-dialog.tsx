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
import { Check, User, ScanLine } from "lucide-react"

type ConfirmationDialogProps = {
  open: boolean
  extractedName: string | null
  matchedGuest: string | null
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmationDialog({
  open,
  extractedName,
  matchedGuest,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm Arrival</AlertDialogTitle>
          <AlertDialogDescription>
            A likely match has been found. Please confirm the guest's arrival.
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
          <div className="flex items-center gap-4 rounded-lg border border-primary/50 bg-primary/5 p-4">
            <User className="h-6 w-6 text-primary" />
            <div>
              <p className="text-sm text-primary/80">Suggested match from guest list</p>
              <p className="text-lg font-semibold text-primary">{matchedGuest || "..."}</p>
            </div>
          </div>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            <Check className="mr-2 h-4 w-4" />
            Confirm Arrival
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
