"use client"

import { useState, useCallback } from "react"
import { Header } from "@/components/header"
import { CameraFeed } from "@/components/camera-feed"
import { GuestList } from "@/components/guest-list"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { GUEST_LIST, type Guest } from "@/lib/guests"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { ExtractAndMatchNameOutput } from "@/ai/flows/extract-and-match-name"

export default function Home() {
  const [guests, setGuests] = useState<Guest[]>(GUEST_LIST);
  const [isConfirming, setIsConfirming] = useState(false);
  const [matchData, setMatchData] = useState<ExtractAndMatchNameOutput | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const { toast } = useToast();

  const addLog = useCallback((log: string) => {
    setLogs(prev => [`[${new Date().toLocaleTimeString()}] ${log}`, ...prev].slice(0, 100));
  }, []);

  const handleMatchFound = (result: ExtractAndMatchNameOutput) => {
    if (result.matchedGuest) {
      const guest = guests.find(g => g.name === result.matchedGuest);
      if (guest && guest.status === 'Arrived') {
        addLog(`Match found for already arrived guest: ${result.matchedGuest}`);
        return; 
      }
    }
    
    addLog(`Match found: "${result.extractedName}" -> ${result.matchedGuest ?? 'N/A'}. Opening confirmation.`);
    setMatchData(result);
    setIsConfirming(true);
  };

  const handleConfirmMatch = () => {
    if (!matchData || !matchData.matchedGuest) return;
    
    addLog(`Confirmed arrival for ${matchData.matchedGuest}.`);

    setGuests(prevGuests =>
      prevGuests.map(guest =>
        guest.name === matchData.matchedGuest
          ? {
              ...guest,
              status: 'Arrived',
              arrivalTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            }
          : guest
      )
    );

    toast({
        title: "Arrival Confirmed",
        description: `${matchData.matchedGuest} has been checked in.`,
        className: 'bg-success text-success-foreground border-success'
    });
    
    handleCancel();
  };

  const handleConfirmNewGuest = () => {
    if (!matchData || !matchData.extractedName) return;

    const newGuestName = matchData.extractedName;
    addLog(`No match found. Adding new guest: "${newGuestName}".`);

    setGuests(prevGuests => {
        const newId = Math.max(...prevGuests.map(g => g.id)) + 1;
        const newGuest: Guest = {
            id: newId,
            name: newGuestName,
            status: 'Arrived',
            arrivalTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        return [...prevGuests, newGuest];
    });
    
    toast({
        title: "New Guest Added",
        description: `"${newGuestName}" has been added to the list and checked in.`,
        className: 'bg-success text-success-foreground border-success'
    });

    handleCancel();
  };

  const handleCancel = () => {
    addLog("Confirmation cancelled.");
    setIsConfirming(false);
    setMatchData(null);
  };

  const guestNames = guests
    .filter(g => g.status === 'Pending')
    .map(g => g.name);

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <CameraFeed
            guestList={guestNames}
            onMatchFound={handleMatchFound}
            isProcessing={isConfirming}
            addLog={addLog}
          />
          <GuestList guests={guests} />
        </div>

        <Card className="mt-8">
            <CardHeader>
                <CardTitle>Debug Log</CardTitle>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-40 w-full rounded-md border p-4">
                    {logs.length > 0 ? (
                        logs.map((log, index) => (
                            <div key={index} className="font-mono text-xs">
                                {log}
                            </div>
                        ))
                    ) : (
                        <p className="text-sm text-muted-foreground">No log entries yet.</p>
                    )}
                </ScrollArea>
            </CardContent>
        </Card>

      </main>
      <ConfirmationDialog
        open={isConfirming}
        extractedName={matchData?.extractedName ?? null}
        matchedGuest={matchData?.matchedGuest ?? null}
        onConfirmMatch={handleConfirmMatch}
        onConfirmNew={handleConfirmNewGuest}
        onCancel={handleCancel}
      />
    </div>
  );
}
