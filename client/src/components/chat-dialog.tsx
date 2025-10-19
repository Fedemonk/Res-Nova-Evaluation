import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Message, User } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
// remove: import { format } from "date-fns";
// remove: import { it } from "date-fns/locale";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { safeFormatDateTime } from "@/lib/date";

// Helper per formattare in modo sicuro la data dei messaggi
function safeFormatMessageDate(value?: string | number | Date) {
  return safeFormatDateTime(value, "");
}

type ChatDialogProps = {
  periziaId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUser: User;
  otherInitials?: string;
  otherName?: string;
};

function getInitials(name: string) {
  if (!name) return "";
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function ChatDialog({ periziaId, open, onOpenChange, currentUser, otherInitials, otherName }: ChatDialogProps) {
  const [message, setMessage] = useState("");
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: messages = [], isLoading } = useQuery<Message[]>({
    queryKey: ["/api/perizie", periziaId, "messages"],
    enabled: open,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      await apiRequest("POST", `/api/perizie/${periziaId}/messages`, { message: content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/perizie", periziaId, "messages"] });
      setMessage("");
      toast({
        title: "Messaggio inviato",
        description: "Il messaggio è stato inviato con successo",
      });
    },
    onError: () => {
      toast({
        title: "Errore",
        description: "Impossibile inviare il messaggio",
        variant: "destructive",
      });
    },
  });

  const handleSend = () => {
    if (!message.trim()) return;
    sendMessageMutation.mutate(message);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const currentDisplayName = currentUser.fullName || currentUser.username;
  const currentInitials = getInitials(currentDisplayName);
  const otherInitialsResolved = otherInitials ?? (currentUser.role === "perito" ? "EL" : "PE");
  const otherDisplayName = otherName ?? (currentUser.role === "perito" ? "Ente Leasing" : "Perito");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] h-[600px] flex flex-col" data-testid="dialog-chat">
        <DialogHeader>
          <DialogTitle>Finestra di dialogo</DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4" ref={scrollRef}>
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              Nessun messaggio. Inizia la conversazione!
            </div>
          ) : (
            <div className="space-y-4 pb-4">
              {messages.map((msg, idx) => {
                const isCurrentUser = msg.senderId === currentUser.id;
                const prev = messages[idx - 1];
                const next = messages[idx + 1];
                const prevSameSender = prev && prev.senderId === msg.senderId;
                const nextSameSender = next && next.senderId === msg.senderId;

                const bubbleCorners = isCurrentUser
                  ? `rounded-2xl rounded-tl-2xl rounded-bl-2xl ${prevSameSender ? "rounded-tr-md" : "rounded-tr-2xl"} ${nextSameSender ? "rounded-br-md" : "rounded-br-2xl"}`
                  : `rounded-2xl rounded-tr-2xl rounded-br-2xl ${prevSameSender ? "rounded-tl-md" : "rounded-tl-2xl"} ${nextSameSender ? "rounded-bl-md" : "rounded-bl-2xl"}`;

                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-3 ${isCurrentUser ? "justify-end" : "justify-start"}`}
                    data-testid={`message-${msg.id}`}
                  >
                    {!isCurrentUser && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>{otherInitialsResolved}</AvatarFallback>
                          </Avatar>
                        </TooltipTrigger>
                        <TooltipContent>{otherDisplayName}</TooltipContent>
                      </Tooltip>
                    )}
                    <div
                      className={`max-w-[70%] ${bubbleCorners} px-4 py-2 ${
                        isCurrentUser
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      <p className="text-sm break-words">{msg.message}</p>
                      <p className={`text-xs mt-1 ${isCurrentUser ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                        {safeFormatMessageDate(msg.createdAt)}
                      </p>
                    </div>
                    {isCurrentUser && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>{currentInitials}</AvatarFallback>
                          </Avatar>
                        </TooltipTrigger>
                        <TooltipContent>{currentDisplayName}</TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        <div className="flex gap-2 pt-4 border-t">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Scrivi un messaggio..."
            disabled={sendMessageMutation.isPending}
            data-testid="input-message"
          />
          <Button
            onClick={handleSend}
            disabled={!message.trim() || sendMessageMutation.isPending}
            size="icon"
            data-testid="button-send-message"
          >
            {sendMessageMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
