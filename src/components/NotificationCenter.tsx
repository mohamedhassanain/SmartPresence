import { useState, useEffect } from "react";
import { Bell, X, Check, CheckCheck, Trash2, AlertCircle, Info, Clock } from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "./ui/sheet";
import { toast } from "sonner";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import type { Notification, NotificationType } from "../types";

interface NotificationCenterProps {
  userId: string;
  userRole: "student" | "professor" | "admin";
  onUnreadChange?: (count: number) => void;
}

export function NotificationCenter({ userId, userRole, onUnreadChange }: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (userId) {
      loadNotifications();
      // Actualiser les notifications toutes les 30 secondes
      const interval = setInterval(loadNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [userId]);

  // Notify parent about the total visible (non-deleted) notifications when notifications change
  useEffect(() => {
    const visibleCount = notifications.length;
    const unread = notifications.filter((n) => !n.isRead).length;
    // Diagnostic log to help debug badge/count sync issues
    console.debug?.(`NotificationCenter: total=${visibleCount} unread=${unread}`);
    if (typeof onUnreadChange === "function") {
      // send total visible notifications (so dashboard shows notifications present even if marked read)
      onUnreadChange(visibleCount);
    }
  }, [notifications, onUnreadChange]);

  const loadNotifications = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/notifications/${userId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to load notifications");
      }

      const data = await response.json();
      // Debugging: log what the server returned
      console.debug?.("NotificationCenter.loadNotifications: server returned", data.notifications || data);
      setNotifications(data.notifications || []);
    } catch (error) {
      console.error("Error loading notifications:", error);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/notification/${userId}/${notificationId}/read`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to mark notification as read");
      }

      // Update local state
      setNotifications(
        notifications.map((notif) =>
          notif.id === notificationId ? { ...notif, isRead: true } : notif
        )
      );
    } catch (error) {
      console.error("Error marking notification as read:", error);
      toast.error("Erreur lors de la mise à jour de la notification");
    }
  };

  const markAllAsRead = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/notifications/${userId}/read-all`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to mark all notifications as read");
      }

      // Update local state. Don't change the total visible count (dashboard should still show total notifications).
      const updated = notifications.map((notif) => ({ ...notif, isRead: true }));
      setNotifications(updated);
      toast.success("Toutes les notifications ont été marquées comme lues");
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      toast.error("Erreur lors de la mise à jour des notifications");
    } finally {
      setIsLoading(false);
    }
  };
  // Re-enable deletion UI: delete endpoints now perform soft-delete on the server.
  const deleteNotification = async (notificationId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/notification/${userId}/${notificationId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete notification");
      }

      // Optimistically remove from local state so dashboard updates immediately
      setNotifications((prev) => {
        const next = prev.filter((n) => n.id !== notificationId);
        // notify parent of updated total visible notifications
        if (typeof onUnreadChange === "function") {
          onUnreadChange(next.length);
        }
        return next;
      });

      // Then refresh from server to ensure consistency
      loadNotifications();
      toast.success("Notification supprimée");
      setIsOpen(false); // Close the sheet after deleting a notification
    } catch (error) {
      console.error("Error deleting notification:", error);
      toast.error("Erreur lors de la suppression de la notification");
    }
  };

  const clearAllNotifications = async () => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer toutes les notifications ?")) {
      return;
    }

    try {
      setIsLoading(true);
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/notifications/${userId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete all notifications");
      }

      // Clear local list and notify parent immediately
      setNotifications([]);
      if (typeof onUnreadChange === "function") onUnreadChange(0);
      toast.success("Toutes les notifications ont été supprimées");
    } catch (error) {
      console.error("Error deleting all notifications:", error);
      toast.error("Erreur lors de la suppression des notifications");
    } finally {
      setIsLoading(false);
    }
  };

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case "session_started":
      case "session_ended":
        return <Clock className="h-5 w-5 text-[#2563EB]" />;
      case "attendance_recorded":
        return <Check className="h-5 w-5 text-[#10B981]" />;
      case "permission_approved":
        return <CheckCheck className="h-5 w-5 text-[#10B981]" />;
      case "permission_denied":
      case "phone_usage_detected":
      case "alert":
        return <AlertCircle className="h-5 w-5 text-[#EF4444]" />;
      case "warning":
        return <AlertCircle className="h-5 w-5 text-[#F59E0B]" />;
      default:
        return <Info className="h-5 w-5 text-[#6B7280]" />;
    }
  };

  const getNotificationColor = (type: NotificationType) => {
    switch (type) {
      case "session_started":
      case "session_ended":
        return "bg-[#2563EB]/10 border-[#2563EB]/20";
      case "attendance_recorded":
      case "permission_approved":
        return "bg-[#10B981]/10 border-[#10B981]/20";
      case "permission_denied":
      case "phone_usage_detected":
      case "alert":
        return "bg-[#EF4444]/10 border-[#EF4444]/20";
      case "warning":
        return "bg-[#F59E0B]/10 border-[#F59E0B]/20";
      default:
        return "bg-[#6B7280]/10 border-[#6B7280]/20";
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return "À l'instant";
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `Il y a ${minutes} min`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `Il y a ${hours}h`;
    } else {
      const days = Math.floor(diffInSeconds / 86400);
      return `Il y a ${days}j`;
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <button className="relative p-2 hover:bg-[#F3F4F6] rounded-lg transition-colors">
          <Bell className="h-6 w-6 text-[#1F2937]" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 min-w-[20px] flex items-center justify-center bg-[#EF4444] text-white text-xs px-1">
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </button>
      </SheetTrigger>

      <SheetContent className="w-full sm:max-w-md bg-white p-0">
        <SheetHeader className="px-6 py-4 border-b border-[#E5E7EB]">
          <SheetDescription className="sr-only">
            Centre de notifications - Gérez vos notifications ici
          </SheetDescription>
          <div className="flex items-center justify-between">
            <SheetTitle className="text-[#1F2937]">
              Notifications
              {unreadCount > 0 && (
                <Badge className="ml-2 bg-[#EF4444] text-white">
                  {unreadCount}
                </Badge>
              )}
            </SheetTitle>
            <div className="flex items-center gap-2">
              {notifications.length > 0 && unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={markAllAsRead}
                  disabled={isLoading}
                  className="text-[#2563EB] hover:text-[#1D4ED8] hover:bg-[#2563EB]/10"
                >
                  <CheckCheck className="h-4 w-4 mr-1" />
                  Tout lire
                </Button>
              )}

              {notifications.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearAllNotifications}
                  disabled={isLoading}
                  className="text-[#EF4444] hover:text-[#DC2626] hover:bg-[#EF4444]/10"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </SheetHeader>

        <ScrollArea className="h-[calc(100vh-80px)]">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <div className="w-16 h-16 bg-[#F3F4F6] rounded-full flex items-center justify-center mb-4">
                <Bell className="h-8 w-8 text-[#9CA3AF]" />
              </div>
              <p className="text-[#1F2937] mb-1">Aucune notification</p>
              <p className="text-[#6B7280] text-sm">
                Vous serez notifié ici pour toutes vos activités
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 hover:bg-[#F9FAFB] transition-colors ${
                    notification.isRead ? "" : "bg-[#EFF6FF]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${getNotificationColor(
                        notification.type
                      )} border`}
                    >
                      {getNotificationIcon(notification.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-1">
                        <h4 className="text-[#1F2937]">
                          {notification.title}
                          {!notification.isRead && (
                            <span className="ml-2 inline-block w-2 h-2 bg-[#2563EB] rounded-full" />
                          )}
                        </h4>
                        <button
                          onClick={() => deleteNotification(notification.id)}
                          className="text-[#9CA3AF] hover:text-[#EF4444] transition-colors ml-2"
                          aria-label="Supprimer la notification"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="text-[#6B7280] text-sm mb-2">
                        {notification.message}
                      </p>

                      <div className="flex items-center justify-between">
                        <span className="text-[#9CA3AF] text-xs">
                          {formatTimestamp(notification.createdAt)}
                        </span>

                        {!notification.isRead && (
                          <button
                            onClick={() => markAsRead(notification.id)}
                            className="text-[#2563EB] hover:text-[#1D4ED8] text-xs transition-colors"
                          >
                            Marquer comme lu
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
