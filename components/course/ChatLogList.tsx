// CLS-106 차시 채팅 기록 목록(보기 전용). 강사 · 운영자 화면과 학생 차시 페이지가 같이 쓴다
import { seoulTime, type ChatLine } from '@/lib/course/chatLog';

export default function ChatLogList({ lines, className = '' }: { lines: readonly ChatLine[]; className?: string }) {
  if (lines.length === 0) return <p className={`text-sm text-mute ${className}`}>남은 채팅이 없어요.</p>;
  return (
    <ol className={`max-h-[32rem] overflow-y-auto rounded-xl bg-cream px-3 py-2 text-sm ${className}`}>
      {lines.map((m, i) => (
        <li key={m.id ?? i} className="py-1">
          <span className={`font-medium ${m.role === 'teacher' ? 'text-mocha-deep' : 'text-ink'}`}>{m.name}</span>
          <span className="ml-1.5 text-xs tabular-nums text-mute">{seoulTime(m.createdAt)}</span>
          <p className="whitespace-pre-wrap break-words text-ink-soft">{m.text}</p>
        </li>
      ))}
    </ol>
  );
}
