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
import { Check, User, ScanLine, UserPlus } from "lucide-react"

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
  const isNewGuest = !matchedGuest;

  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isNewGuest ? "Unregistered Guest" : "Confirm Arrival"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isNewGuest
              ? "This person was not found on the guest list. Would you like to add them and check them in?"
              : "A likely match has been found. Please confirm the guest's arrival."}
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
          <div className={`flex items-center gap-4 rounded-lg border p-4 ${isNewGuest ? 'border-amber-500/50 bg-amber-500/5' : 'border-primary/50 bg-primary/5'}`}>
            {isNewGuest ? <UserPlus className="h-6 w-6 text-amber-500" /> : <User className="h-6 w-6 text-primary" />}
            <div>
              <p className={`text-sm ${isNewGuest ? 'text-amber-500/80' : 'text-primary/80'}`}>
                {isNewGuest ? "Add as new guest" : "Suggested match from guest list"}
              </p>
              <p className={`text-lg font-semibold ${isNewGuest ? 'text-amber-500' : 'text-primary'}`}>
                {isNewGuest ? extractedName : matchedGuest}
              </p>
            </div>
          </div>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            {isNewGuest ? <UserPlus className="mr-2 h-4 w-4" /> : <Check className="mr-2 h-4 w-4" />}
            {isNewGuest ? "Add and Check-in Guest" : "Confirm Arrival"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
