import { Plus, UserPlus, X } from 'lucide-react';
import { PHASE_LABELS, type AppMode, type BoardRefRecord } from '../domain/types';

interface BoardListDrawerProps {
  mode: AppMode;
  boardRefs: readonly BoardRefRecord[];
  activeBoardId: string | null;
  onClose: () => void;
  onSelectBoard: (boardId: string) => void;
  onOpenCreate: () => void;
  onOpenJoin: () => void;
}

export function BoardListDrawer({
  mode,
  boardRefs,
  activeBoardId,
  onClose,
  onSelectBoard,
  onOpenCreate,
  onOpenJoin,
}: BoardListDrawerProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex justify-start bg-[#111827]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Your retrospective boards"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-xs bg-white h-full border-r border-[#e2e6ec] flex flex-col">
        <div className="h-16 px-5 border-b border-[#e2e6ec] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#111827]">Boards</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close boards list"
            className="p-1.5 text-[#6b7280] hover:text-[#111827] rounded-md hover:bg-[#f0f2f5] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 flex gap-2 border-b border-[#e2e6ec]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCreate();
            }}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1d4ed8] rounded-lg hover:bg-[#1e40af] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Retro</span>
          </button>
          {mode === 'cloud' ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenJoin();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#cdd4de] rounded-lg hover:bg-[#f0f2f5] transition-colors whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Join</span>
            </button>
          ) : null}
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {boardRefs.length === 0 ? (
            <p className="text-xs text-[#6b7280] px-2 py-6 text-center">
              No saved boards yet. Create your first retrospective or join one with a link.
            </p>
          ) : (
            boardRefs.map((ref) => {
              const active = ref.boardId === activeBoardId;
              return (
                <button
                  key={ref.boardId}
                  type="button"
                  onClick={() => {
                    onSelectBoard(ref.boardId);
                    onClose();
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                    active ? 'bg-[#eff4ff] text-[#111827]' : 'hover:bg-[#f5f6f8] text-[#111827]'
                  }`}
                >
                  <p className="text-sm font-medium truncate">{ref.title}</p>
                  <p className="text-xs text-[#6b7280] mt-0.5 truncate">
                    {ref.sprint ? `${ref.sprint} · ` : ''}
                    {PHASE_LABELS[ref.phase]} · {ref.role === 'host' ? 'Host' : 'Member'}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
