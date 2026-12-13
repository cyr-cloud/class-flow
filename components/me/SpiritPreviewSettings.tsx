import Link from "next/link";
import { SPIRIT_EFFECTS, SPIRIT_NAMES, spiritImage, type Spirit } from "@/lib/space/spiritBlessing";
import { setSpiritPreview } from "@/app/me/spiritPreviewAction";

const spirits = Object.keys(SPIRIT_NAMES) as Spirit[];

export default function SpiritPreviewSettings({ preview, saved }: { preview: Spirit | null; saved: boolean }) {
  return (
    <details id="spirit-preview" open={saved || undefined} className="mt-6 rounded-2xl border border-line-strong bg-paper">
      <summary className="cursor-pointer rounded-2xl px-5 py-4 text-sm font-bold text-ink">
        관리자 정령 가호 테스트
        <span className="ml-2 font-medium text-ink-soft">{preview ? `${SPIRIT_NAMES[preview]}의 가호 테스트 중` : "보유 가호 사용 중"}</span>
      </summary>
      <form action={setSpiritPreview} className="grid gap-4 border-t border-line px-5 py-4">
        <p className="text-sm text-ink-soft">테스트 가호로는 동행과 표식을 확인할 수 있어요. 실제 보너스는 보유 가호가 적용돼요.</p>
        <fieldset>
          <legend className="mb-2 text-sm font-bold text-ink">테스트할 가호</legend>
          <label className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm font-medium">
            <input type="radio" name="choice" value="owned" defaultChecked={preview === null} />
            원래 가호 사용
          </label>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {spirits.map((spirit) => (
              <label key={spirit} className="flex cursor-pointer items-start gap-2 rounded-xl border border-line px-3 py-3 has-checked:border-mocha has-checked:bg-mocha-tint">
                <input type="radio" name="choice" value={spirit} defaultChecked={preview === spirit} className="mt-1" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={spiritImage(spirit)} alt="" width={28} height={28} className="shrink-0 object-contain" />
                <span className="grid gap-1 text-sm">
                  <b>{SPIRIT_NAMES[spirit]}의 가호</b>
                  <span className="text-ink-soft">{SPIRIT_EFFECTS[spirit].live ? "적용 중" : "예정"} · {SPIRIT_EFFECTS[spirit].own}</span>
                  <span className="text-xs text-ink-soft">나눔 예정 · {SPIRIT_EFFECTS[spirit].share}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper">테스트 가호 적용</button>
          {saved && <>
            <p role="status" className="text-sm text-ink-soft">테스트 설정을 적용했어요.</p>
            <Link href="/space" className="text-sm font-bold text-mocha-deep underline-offset-2 hover:underline">마을에서 확인</Link>
          </>}
        </div>
      </form>
    </details>
  );
}
