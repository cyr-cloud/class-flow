import Link from "next/link";
import { SPIRIT_NAMES, type Spirit } from "@/lib/space/spiritBlessing";

export default function SpiritPreviewSettings({ preview }: { preview: Spirit | null; saved: boolean }) {
  return <section id="spirit-preview" className="mt-6 rounded-2xl border border-line-strong bg-paper p-5">
    <h2 className="text-sm font-bold">관리자 정령 가호</h2>
    <p className="mt-2 text-sm text-ink-soft">마을의 「내 모습」에서 다섯 가호를 무료로 바꿀 수 있어요. 선택한 가호의 실제 효과와 나눔도 함께 바뀌어요.</p>
    {preview && <p className="mt-2 text-sm text-ink-soft">이전 {SPIRIT_NAMES[preview]} 테스트 설정은 새 가호를 적용하면 해제돼요.</p>}
    <Link href="/space" className="mt-3 inline-block text-sm font-bold text-mocha-deep underline">마을에서 내 모습 열기 →</Link>
  </section>;
}
