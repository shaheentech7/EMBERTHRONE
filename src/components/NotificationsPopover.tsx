import React from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import type { NotificationDoc } from '../services/cloudSync';

interface NotificationsPopoverProps {
  notifications: NotificationDoc[];
  onMarkRead: (id: string) => void;
  onClose: () => void;
}

export const NotificationsPopover: React.FC<NotificationsPopoverProps> = ({
  notifications,
  onMarkRead,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-label="Notifications"
      className="fixed inset-0 z-50 flex items-start justify-end p-4 pt-16 bg-black/45 pointer-events-auto"
    >
      <div className="w-full max-w-sm max-h-[75vh] flex flex-col rounded-2xl border border-[#d4a145]/50 bg-[#211711] p-4 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-bold text-base text-[#f7ebd4] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#f0c265]" /> Notifications
          </h3>
          <button
            type="button"
            aria-label="Close Notifications"
            onClick={onClose}
            className="p-1 rounded bg-[#33241b] text-[#e6d5b8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2">
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-xs text-[#cbb99b]">No notifications right now.</div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-3 rounded-xl border ${
                  n.read ? 'border-[#d4a145]/15 bg-[#160f0b] opacity-75' : 'border-[#e2a944]/45 bg-[#2a1d13]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-bold text-[#f7ebd4]">{n.title}</div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n.id)}
                      className="text-[10px] text-[#f0c265] flex items-center gap-0.5 cursor-pointer"
                    >
                      <CheckCheck className="w-3 h-3" /> Read
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#cbb99b] mt-1">{n.body}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
