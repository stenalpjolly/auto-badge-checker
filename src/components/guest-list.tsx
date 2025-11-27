import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import type { Guest } from "@/lib/guests"
import { GuestStatusBadge } from "./guest-status-badge"
import { ScrollArea } from "./ui/scroll-area"

type GuestListProps = {
  guests: Guest[];
}

export function GuestList({ guests }: GuestListProps) {
  const arrivedGuests = guests.filter(g => g.status === 'Arrived').sort((a, b) => b.id - a.id);
  const pendingGuests = guests.filter(g => g.status === 'Pending');

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle>Guest Registry</CardTitle>
        <CardDescription>Track attendee arrivals in real-time.</CardDescription>
      </CardHeader>
      <CardContent className="flex-grow flex flex-col min-h-0">
        <Tabs defaultValue="pending" className="flex flex-col flex-grow">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="pending">Pending ({pendingGuests.length})</TabsTrigger>
            <TabsTrigger value="arrived">Arrived ({arrivedGuests.length})</TabsTrigger>
          </TabsList>
            <TabsContent value="pending" className="flex-grow mt-4 overflow-y-auto">
              <ScrollArea className="h-full">
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead className="text-right">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingGuests.length > 0 ? (
                        pendingGuests.map((guest) => (
                        <TableRow key={guest.id}>
                          <TableCell className="font-medium">{guest.name}</TableCell>
                          <TableCell className="text-right">
                            <GuestStatusBadge status={guest.status} />
                          </TableCell>
                        </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={2} className="h-24 text-center">
                            All guests have arrived.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </ScrollArea>
            </TabsContent>
            <TabsContent value="arrived" className="flex-grow mt-4 overflow-y-auto">
               <ScrollArea className="h-full">
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead className="text-right">Arrival Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {arrivedGuests.length > 0 ? (
                        arrivedGuests.map((guest) => (
                          <TableRow key={guest.id}>
                            <TableCell className="font-medium">{guest.name}</TableCell>
                            <TableCell className="text-right text-sm text-muted-foreground">{guest.arrivalTime}</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={2} className="h-24 text-center">
                            No guests have arrived yet.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </ScrollArea>
            </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
