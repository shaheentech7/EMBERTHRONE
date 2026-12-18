import React, { useEffect, useState } from 'react';
import {
  Ban,
  Camera,
  Castle,
  Check,
  Eye,
  Flag,
  Heart,
  MessageSquare,
  Search,
  Send,
  ShieldAlert,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { isFirebaseConfigured } from '../firebase';
import { apiFetch, PhotoFeedItem } from '../services/api';
import {
  blockPlayer,
  ChatMessageItem,
  listSharedRealms,
  PublicProfile,
  removeFriend,
  requestToWatchWorld,
  respondFriendRequest,
  searchPublicPlayers,
  sendChatMessage,
  sendFriendRequest,
  SpectateSnapshot,
  subscribeChatChannel,
  toggleMessageReaction,
} from '../services/cloudSync';
import { UNDER_13_QUICK_CHAT_PHRASES } from '../utils/profanity';

interface FriendRequestDoc {
  id: string;
  fromUid: string;
  toUid: string;
  fromName: string;
  status: string;
}

interface FriendDoc {
  friendUid: string;
  friendName: string;
}

interface CommunityModalProps {
  isSignedIn: boolean;
  myUid: string;
  myName: string;
  publicProfile: PublicProfile | null;
  friends: FriendDoc[];
  incomingRequests: FriendRequestDoc[];
  blockedUids: string[];
  myGroupId: string;
  chatEnabled: boolean;
  spectatingEnabled: boolean;
  photoFeed?: PhotoFeedItem[];
  onRefreshBootstrap?: () => Promise<void> | void;
  onStartSpectating: (worldId: string) => void;
  onOpenCastleGallery?: () => void;
  onOpenAuth: () => void;
  onClose: () => void;
}

const REACTION_EMOJIS = ['🔥', '👑', '⚔️', '👏'];

export const CommunityModal: React.FC<CommunityModalProps> = ({
  isSignedIn,
  myUid,
  myName,
  publicProfile,
  friends,
  incomingRequests,
  blockedUids,
  myGroupId,
  chatEnabled,
  spectatingEnabled,
  photoFeed = [],
  onRefreshBootstrap,
  onStartSpectating,
  onOpenCastleGallery,
  onOpenAuth,
  onClose,
}) => {
  const [tab, setTab] = useState<'friends' | 'chat' | 'spectate' | 'photos'>('chat');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<PublicProfile[]>([]);
  const [channelType, setChannelType] = useState<'global' | 'dm' | 'group'>('global');
  const [dmTargetUid, setDmTargetUid] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [chatText, setChatText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [sharedRealms, setSharedRealms] = useState<SpectateSnapshot[]>([]);
  const [watchWorldIdInput, setWatchWorldIdInput] = useState('');

  const isUnder13 = publicProfile?.ageGroup === 'under13';

  const activeChannel =
    channelType === 'global'
      ? 'global'
      : channelType === 'group' && myGroupId
        ? `group_${myGroupId}`
        : dmTargetUid && myUid
          ? `dm_${[myUid, dmTargetUid].sort().join('_')}`
          : 'global';

  useEffect(() => {
    if (!isFirebaseConfigured || !isSignedIn) return;
    const unsub = subscribeChatChannel(activeChannel, setMessages);
    return () => unsub();
  }, [activeChannel, isSignedIn]);

  useEffect(() => {
    if (tab === 'spectate' && isFirebaseConfigured) {
      listSharedRealms().then(setSharedRealms);
    }
  }, [tab]);

  const handleSearch = async () => {
    const res = await searchPublicPlayers(searchTerm);
    setSearchResults(res.filter((p) => p.uid !== myUid));
  };

  const handleSendText = async (textToSend: string) => {
    if (!isSignedIn) return;
    if (!chatEnabled) {
      setStatusMsg('Global chat is temporarily paused by moderators.');
      return;
    }
    const res = await sendChatMessage({
      channel: activeChannel,
      senderUid: myUid,
      senderName: myName,
      text: textToSend,
      ageGroup: publicProfile?.ageGroup || '18_plus',
    });
    if (!res.ok && res.error) {
      setStatusMsg(res.error);
    } else {
      setChatText('');
      setStatusMsg(null);
    }
  };

  const handleReportMessage = async (m: ChatMessageItem) => {
    await apiFetch('/api/reports', {
      method: 'POST',
      body: JSON.stringify({
        targetUid: m.senderUid,
        targetName: m.senderName,
        messageId: m.id,
        reason: m.text.slice(0, 120),
      }),
    });
    setStatusMsg(`Reported message from ${m.senderName} to moderators.`);
  };

  return (
    <div
      role="dialog"
      aria-label="Community, Chat and Spectate"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-[#d4a145]/50 bg-[#211711] p-5 shadow-[0_24px_65px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7ebd4] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#f0c265]" /> Community &amp; Realm Hall
            </h2>
            <p className="text-xs text-[#cbb99b]">
              Friends, safe real-time chat, watch requests, and shared realms
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onOpenCastleGallery && (
              <button
                type="button"
                onClick={onOpenCastleGallery}
                className="px-3 py-1.5 rounded-xl bg-[#2a3b4f] hover:bg-[#364d68] border border-[#75c2ff]/40 text-xs font-bold text-[#d4ecff] flex items-center gap-1.5 cursor-pointer"
              >
                <Castle className="w-3.5 h-3.5 text-[#f0c265]" /> Castle Gallery &amp; Contest
              </button>
            )}
            <button
              type="button"
              aria-label="Close Community"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!isFirebaseConfigured ? (
          <div className="p-6 rounded-xl border border-[#d4a145]/30 bg-[#18110c] text-center space-y-2">
            <div className="font-bold text-sm text-[#f0c265]">Unavailable offline</div>
            <p className="text-xs text-[#cbb99b]">
              Community, live chat, and spectating require Firebase online configuration.
            </p>
          </div>
        ) : !isSignedIn ? (
          <div className="p-6 rounded-xl border border-[#d4a145]/30 bg-[#18110c] text-center space-y-3">
            <div className="font-bold text-sm text-[#f4ebd9]">Sign in to join Community &amp; Chat</div>
            <p className="text-xs text-[#cbb99b]">
              Playing as Guest keeps everything local. Sign in optionally to add friends, chat safely, and watch empires.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-5 py-2 rounded-xl bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
            >
              Sign In / Create Account
            </button>
          </div>
        ) : (
          <>
            <div className="flex gap-1.5 p-1 rounded-xl bg-[#160f0b] border border-[#d4a145]/25 mb-3">
              {([
                { id: 'chat', label: 'Real-Time Chat', icon: <MessageSquare className="w-3.5 h-3.5" /> },
                { id: 'friends', label: `Friends (${friends.length})`, icon: <Users className="w-3.5 h-3.5" /> },
                { id: 'spectate', label: 'Spectate & Visit', icon: <Eye className="w-3.5 h-3.5" /> },
                { id: 'photos', label: `Photos (${photoFeed.length})`, icon: <Camera className="w-3.5 h-3.5" /> },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    tab === t.id ? 'bg-[#e2a944] text-[#1c130d]' : 'text-[#e6d5b8] hover:bg-[#2b1e16]'
                  }`}
                >
                  {t.icon} {t.label}
                </button>
              ))}
            </div>

            {statusMsg && (
              <div className="mb-2 px-3 py-1.5 rounded-lg bg-[#1a120d] border border-[#d4a145]/35 text-xs text-[#f0c265]">
                {statusMsg}
              </div>
            )}

            {tab === 'chat' && (
              <div className="flex-1 flex flex-col min-h-[300px] overflow-hidden">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {(['global', 'dm', 'group'] as const).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      disabled={ch === 'group' && !myGroupId}
                      onClick={() => setChannelType(ch)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer disabled:opacity-40 ${
                        channelType === ch
                          ? 'bg-[#e2a944] text-[#1c130d]'
                          : 'bg-[#18110c] text-[#e6d5b8] border border-[#d4a145]/25'
                      }`}
                    >
                      {ch === 'dm' ? 'Friend DM' : ch === 'group' ? 'Group Chat' : 'Global Hall'}
                    </button>
                  ))}

                  {channelType === 'dm' && (
                    <select
                      value={dmTargetUid}
                      onChange={(e) => setDmTargetUid(e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
                    >
                      <option value="">Choose friend...</option>
                      {friends.map((f) => (
                        <option key={f.friendUid} value={f.friendUid}>
                          {f.friendName}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {isUnder13 && (
                  <div className="mb-2 px-3 py-1.5 rounded-lg bg-[#182920] border border-[#4cb87f]/40 text-[11px] text-[#a8f0c3] flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>Under-13 Safety Active: Select a pre-approved quick-chat phrase below.</span>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto space-y-2 p-3 rounded-xl bg-[#140d09] border border-[#d4a145]/25 mb-3">
                  {messages
                    .filter((m) => !blockedUids.includes(m.senderUid))
                    .map((m) => (
                      <div key={m.id} className="p-2 rounded-lg bg-[#1d140e] border border-[#d4a145]/15">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[#f0c265]">{m.senderName}</span>
                          <div className="flex items-center gap-1.5">
                            {REACTION_EMOJIS.map((em) => {
                              const count = m.reactions?.[em]?.length ?? 0;
                              return (
                                <button
                                  key={em}
                                  type="button"
                                  onClick={() => toggleMessageReaction(m.id, em, myUid, m.reactions)}
                                  className="px-1.5 py-0.5 rounded bg-[#2a1f16] hover:bg-[#3a2a1e] text-[10px] cursor-pointer"
                                >
                                  {em} {count > 0 ? count : ''}
                                </button>
                              );
                            })}
                            {m.senderUid !== myUid && (
                              <button
                                type="button"
                                title="Report message"
                                onClick={() => handleReportMessage(m)}
                                className="p-1 text-[#cbb99b] hover:text-[#ff7b63] cursor-pointer"
                              >
                                <Flag className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="text-xs text-[#f4ebd9] mt-1">{m.text}</div>
                      </div>
                    ))}
                  {messages.length === 0 && (
                    <div className="text-xs text-[#cbb99b]/75 text-center py-8">
                      No messages in this channel yet. Say hello to fellow rulers!
                    </div>
                  )}
                </div>

                {isUnder13 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {UNDER_13_QUICK_CHAT_PHRASES.map((phrase) => (
                      <button
                        key={phrase}
                        type="button"
                        onClick={() => handleSendText(phrase)}
                        className="px-3 py-1.5 rounded-lg bg-[#33241b] hover:bg-[#463125] border border-[#d4a145]/35 text-xs font-semibold text-[#f7ebd4] cursor-pointer"
                      >
                        {phrase}
                      </button>
                    ))}
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendText(chatText);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      maxLength={240}
                      placeholder="Send message to channel..."
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl bg-[#140d09] border border-[#d4a145]/35 text-xs text-[#f4ebd9]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> Send
                    </button>
                  </form>
                )}
              </div>
            )}

            {tab === 'friends' && (
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                {incomingRequests.length > 0 && (
                  <div className="p-3 rounded-xl border border-[#e2a944]/40 bg-[#2a1f12] space-y-2">
                    <div className="text-xs font-bold text-[#f0c265]">Incoming Friend Requests</div>
                    {incomingRequests.map((req) => (
                      <div key={req.id} className="flex items-center justify-between gap-2 text-xs text-[#f4ebd9]">
                        <span>{req.fromName}</span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => respondFriendRequest(req.id, req.fromUid, req.fromName, myUid, myName, true)}
                            className="px-2.5 py-1 rounded bg-[#2d6b47] text-white font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3 h-3" /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => respondFriendRequest(req.id, req.fromUid, req.fromName, myUid, myName, false)}
                            className="px-2.5 py-1 rounded bg-[#4d1e18] text-[#ffd8d1] cursor-pointer"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Search players by username..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-[#140d09] border border-[#d4a145]/35 text-xs text-[#f4ebd9]"
                  />
                  <button
                    type="button"
                    onClick={handleSearch}
                    className="px-4 py-2 rounded-xl bg-[#e2a944] text-[#1c130d] text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" /> Search
                  </button>
                </div>

                {searchResults.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#cbb99b]">Search Results</div>
                    {searchResults.map((p) => (
                      <div
                        key={p.uid}
                        className="p-2.5 rounded-xl bg-[#18110c] border border-[#d4a145]/25 flex items-center justify-between"
                      >
                        <div className="text-xs">
                          <span className="font-bold text-[#f7ebd4]">{p.username}</span>
                          <span className="text-[#cbb99b] ml-2">
                            {p.rankTitle} · {p.rankPoints} RP
                          </span>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await sendFriendRequest(myUid, myName, p.uid);
                              setStatusMsg(`Friend request sent to ${p.username}.`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <UserPlus className="w-3 h-3" /> Add
                          </button>
                          <button
                            type="button"
                            onClick={() => blockPlayer(myUid, p.uid)}
                            className="p-1.5 rounded-lg bg-[#4d1e18] text-[#ffd8d1] cursor-pointer"
                            title="Block player"
                          >
                            <Ban className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[#cbb99b]">Your Friends</div>
                  {friends.map((f) => (
                    <div
                      key={f.friendUid}
                      className="p-2.5 rounded-xl bg-[#18110c] border border-[#d4a145]/25 flex items-center justify-between"
                    >
                      <span className="text-xs font-bold text-[#f7ebd4]">{f.friendName}</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDmTargetUid(f.friendUid);
                            setChannelType('dm');
                            setTab('chat');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#33241b] text-xs text-[#f0c265] cursor-pointer"
                        >
                          Message
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFriend(myUid, f.friendUid)}
                          className="p-1.5 rounded-lg bg-[#4d1e18] text-[#ffd8d1] cursor-pointer"
                          title="Remove friend"
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {friends.length === 0 && (
                    <div className="text-xs text-[#cbb99b]/70">No friends added yet. Search above to connect!</div>
                  )}
                </div>
              </div>
            )}

            {tab === 'spectate' && (
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {!spectatingEnabled ? (
                  <div className="p-4 rounded-xl bg-[#4d1e18]/60 text-xs text-[#ffd8d1]">
                    Spectating is temporarily disabled by system admins.
                  </div>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Enter World ID to watch or request..."
                        value={watchWorldIdInput}
                        onChange={(e) => setWatchWorldIdInput(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl bg-[#140d09] border border-[#d4a145]/35 text-xs text-[#f4ebd9]"
                      />
                      <button
                        type="button"
                        onClick={() => watchWorldIdInput.trim() && onStartSpectating(watchWorldIdInput.trim())}
                        className="px-3.5 py-2 rounded-xl bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                      >
                        Watch ID
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!watchWorldIdInput.trim()) return;
                          await requestToWatchWorld(watchWorldIdInput.trim(), myUid, myName);
                          setStatusMsg('Watch request sent to realm owner!');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#33241b] text-[#f4ebd9] text-xs font-semibold cursor-pointer"
                      >
                        Ask to Watch
                      </button>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[#cbb99b]">Live Shared Realms &amp; Public Sessions</div>
                      {sharedRealms.map((sr) => (
                        <div
                          key={sr.worldId}
                          className="p-3 rounded-xl bg-[#18110c] border border-[#d4a145]/30 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-sm font-bold text-[#f7ebd4]">{sr.ownerName}&apos;s Realm</div>
                            <div className="text-[11px] text-[#cbb99b]">
                              Lv {sr.empireLevel} · {sr.terrainStyle} · Permission: {sr.permission}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onStartSpectating(sr.worldId)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> Spectate
                          </button>
                        </div>
                      ))}
                      {sharedRealms.length === 0 && (
                        <div className="text-xs text-[#cbb99b]/70">No public Shared Realms active right now.</div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {tab === 'photos' && (
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {isUnder13 && (
                  <div className="px-3 py-2 rounded-xl bg-[#182920] border border-[#4cb87f]/40 text-[11px] text-[#a8f0c3] flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>Under-13 Safety: You can view the gallery, while Photo uploads remain disabled for your account.</span>
                  </div>
                )}
                {photoFeed.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#cbb99b]">
                    No realm snapshots shared yet. Open Photo Mode inside your valley to capture &amp; share one!
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {photoFeed.map((ph) => {
                      const liked = ph.likes.includes(myUid);
                      return (
                        <div key={ph.id} className="rounded-xl border border-[#d4a145]/30 bg-[#18110c] overflow-hidden">
                          <img src={ph.imageDataUrl} alt={ph.caption} className="w-full h-44 object-cover" />
                          <div className="p-3 space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-[#f0c265]">
                                {ph.authorName}
                                {ph.authorTitle ? ` · ${ph.authorTitle}` : ''}
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  await apiFetch('/api/photos/like', {
                                    method: 'POST',
                                    body: JSON.stringify({ photoId: ph.id }),
                                  });
                                  await onRefreshBootstrap?.();
                                }}
                                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                                  liked ? 'bg-[#5c2020] text-[#ffb0b0]' : 'bg-[#2a1f16] text-[#cbb99b]'
                                }`}
                              >
                                <Heart className={`w-3 h-3 ${liked ? 'fill-current' : ''}`} /> {ph.likes.length}
                              </button>
                            </div>
                            <div className="text-xs text-[#f4ebd9]">{ph.caption}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
