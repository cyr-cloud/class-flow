import type { Metadata } from "next";
import { Doc, Shot } from "../_docs/ui";

export const metadata: Metadata = { title: "자주 묻는 질문 — ClassFlow 가이드" };

const FAQ: { q: string; a: string; shot?: string; caption?: string }[] = [
  { q: "수업에 참여하려면 가입해야 하나요?", a: "아니요. 강사님이 띄운 QR을 찍거나 참여 코드를 넣으면 가입 없이 바로 들어가요. 로그인하면 정답과 실습으로 발자국을 받고, 내 강의실에 기록이 남아요.", shot: "join-home", caption: "첫 화면 학생 칸에 참여 코드를 넣으면 바로 들어가요." },
  { q: "앱을 깔아야 하나요?", a: "아니요. 휴대폰이나 노트북 브라우저에서 바로 열려요." },
  { q: "어떤 계정으로 로그인하나요?", a: "구글이나 네이버 계정, 또는 이메일로 받은 로그인 메일로 들어와요. 처음이면 닉네임을 정하면 가입이 끝나요.", shot: "login", caption: "로그인 화면. 구글, 네이버, 이메일 중 하나로 들어와요." },
  { q: "수업이 끝난 뒤에도 다시 볼 수 있나요?", a: "로그인한 상태로 참여했다면 마이페이지 「내 강의실」에서 들은 수업을 열고, 이전과 다음 버튼으로 혼자 넘겨 보며 복습할 수 있어요.", shot: "review-room", caption: "내 강의실에서 「복습하기」를 눌러 다시 열어요." },
  { q: "교안이나 실습가이드가 잠겨 있어요.", a: "사후 설문을 받는 수업은 수업 시간이 지나면 자료가 잠겨요. 수업 페이지 아래쪽 「사후 설문 쓰기」를 보내면 바로 열려요. 설문을 보냈는데도 잠겨 있다면 보낼 때 쓴 기기와 브라우저로 열어 주세요.", shot: "student-day", caption: "수업 페이지. 맨 아래가 사후 설문이에요." },
  { q: "강사님이 넘겼는데 내 화면이 그대로예요.", a: "「혼자 넘겨 보기」가 켜져 있을 수 있어요. 한 번 더 눌러 강사님 화면으로 돌아오세요. 그래도 그대로면 새로고침해 주세요. 이미 보낸 답은 남아 있어요." },
  { q: "강사로 수업을 열고 싶어요.", a: "로그인한 뒤 마이페이지에서 「강사 신청」을 해 주세요. 관리자가 승인하면 위쪽에 강사와 학생 전환 버튼이 생기고, 「새 수업」으로 수업을 만들 수 있어요." },
  { q: "마을 탭이 안 보여요.", a: "마을은 약관에 동의하고 닉네임을 정한 회원에게 열려요. 로그인한 뒤 가입 마무리를 해 주세요. 점검 중일 때는 잠시 닫혀 있을 수 있어요." },
  { q: "발자국이 더 이상 안 쌓여요.", a: "발자국은 하루(한국 시간) 1,000개까지 얻을 수 있어요. 대결, 선물, 경마장, 스티커 판매, 이달의 MVP 상은 이 한도와 따로 세요.", shot: "practice-bank", caption: "문제 화면 오른쪽 위에서 오늘 받은 발자국을 볼 수 있어요." },
  { q: "발자국을 써도 레벨이 내려가나요?", a: "아니요. 공부로 얻은 발자국 합계가 경험치라서, 발자국을 써도 경험치와 레벨은 그대로예요.", shot: "footprints-history", caption: "발자국 내역에서 지금 발자국과 쌓인 경험치를 따로 보여 줘요." },
];

export default function FaqPage() {
  return (
    <Doc href="/about/faq" lead="자주 받는 질문을 모았어요. 눌러서 답을 펼쳐 보세요.">
      <div className="grid gap-3">
        {FAQ.map((f) => (
          <details key={f.q} className="group rounded-2xl border border-line bg-paper">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
              {f.q}
              <span aria-hidden="true" className="text-ink-soft transition-transform group-open:rotate-180">⌄</span>
            </summary>
            <div className="grid gap-3 border-t border-line px-5 py-4">
              <p className="text-sm leading-relaxed text-ink-soft">{f.a}</p>
              {f.shot && <Shot name={f.shot} caption={f.caption} />}
            </div>
          </details>
        ))}
      </div>
    </Doc>
  );
}
