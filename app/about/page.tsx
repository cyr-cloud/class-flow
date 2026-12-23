import type { Metadata } from "next";
import Link from "next/link";
import PageContainer from "@/components/PageContainer";
import PromoVideo from "@/components/PromoVideo";
import { GUIDE, GUIDE_ANYWHERE, GUIDE_ZONES } from "@/lib/space/guide";

export const metadata: Metadata = {
  title: "클래스플로우란? — ClassFlow",
  description: "ClassFlow에서 할 수 있는 것과 사용법을 한곳에 모았어요. 수업 참여, 배움 오솔길, 강사 기능, 마을, 발자국까지.",
};

// 「클래스플로우란?」 소개 · 사용 가이드 (2026-12-23 사용자 「클래스플로우란? 탭 하나 만들어서 자세한 가이드 작성해주면 좋을거같아, 이제 기능이 많아져서」).
// 마을 할 거리는 lib/space/guide.ts를 그대로 읽는다 — 새 콘텐츠를 만들면 guide.ts만 고치면 여기도 바뀐다.
// 나머지 숫자(발자국 · 레벨)는 lib/live/reward.ts · lib/practice/reward.ts · lib/footprints/level.ts 기준. 바뀌면 여기도 고친다.

const SECTIONS = [
  { id: "what", label: "한눈에 보기" },
  { id: "student", label: "학생: 수업 참여" },
  { id: "practice", label: "배움 오솔길" },
  { id: "teacher", label: "강사: 수업 만들기" },
  { id: "village", label: "마을" },
  { id: "footprints", label: "발자국과 레벨" },
  { id: "faq", label: "자주 묻는 질문" },
];

function Section({ id, eyebrow, title, lead, children }: { id: string; eyebrow: string; title: string; lead?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-line pt-12">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-2 text-2xl font-bold text-ink">{title}</h2>
      {lead && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft">{lead}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Card({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-paper p-5">
      <p className="text-2xl" aria-hidden="true">{icon}</p>
      <h3 className="mt-2 text-base font-bold text-ink">{title}</h3>
      <div className="mt-2 grid gap-1.5 text-sm leading-relaxed text-ink-soft">{children}</div>
    </div>
  );
}

function Steps({ items }: { items: { title: string; body: React.ReactNode }[] }) {
  return (
    <ol className="grid gap-3">
      {items.map((s, i) => (
        <li key={s.title} className="flex gap-4 rounded-2xl border border-line bg-paper p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</span>
          <div className="text-sm leading-relaxed text-ink-soft">
            <p className="text-[15px] font-bold text-ink">{s.title}</p>
            <div className="mt-1">{s.body}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead className="bg-cream text-ink">
          <tr>{head.map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="text-ink-soft">
          {rows.map((r) => (
            <tr key={r.join("|")} className="border-t border-line">
              {r.map((c, i) => <td key={i} className={`px-4 py-2.5 align-top ${i === 0 ? "font-medium text-ink" : ""}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const FAQ: { q: string; a: string }[] = [
  { q: "수업에 참여하려면 가입해야 하나요?", a: "아니요. 강사님이 띄운 QR을 찍거나 참여 코드를 넣으면 가입 없이 바로 들어가요. 로그인하면 정답과 실습으로 발자국을 받고, 내 강의실에 기록이 남아요." },
  { q: "앱을 깔아야 하나요?", a: "아니요. 휴대폰이나 노트북 브라우저에서 바로 열려요." },
  { q: "수업이 끝난 뒤에도 다시 볼 수 있나요?", a: "로그인한 상태로 참여했다면 마이페이지 「내 강의실」에서 들은 수업을 열고, 이전과 다음 버튼으로 혼자 넘겨 보며 복습할 수 있어요." },
  { q: "강사로 수업을 열고 싶어요.", a: "로그인한 뒤 마이페이지에서 「강사 신청」을 해 주세요. 관리자가 승인하면 위쪽에 강사와 학생 전환 버튼이 생기고, 「새 수업」으로 수업을 만들 수 있어요." },
  { q: "마을 탭이 안 보여요.", a: "마을은 약관에 동의하고 닉네임을 정한 회원에게 열려요. 로그인한 뒤 가입 마무리를 해 주세요. 점검 중일 때는 잠시 닫혀 있을 수 있어요." },
  { q: "발자국이 더 이상 안 쌓여요.", a: "발자국은 하루(한국 시간) 1000개까지 얻을 수 있어요. 대결, 선물, 경마장, 스티커 판매, 이달의 MVP 상은 이 한도와 따로 세요." },
];

export default function AboutPage() {
  return (
    <PageContainer className="pb-24 pt-12">
      {/* 머리 */}
      <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="eyebrow">ClassFlow 사용 가이드</p>
          <h1 className="mt-2 text-3xl font-bold leading-tight text-ink sm:text-4xl">클래스플로우란?</h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-soft">
            ClassFlow는 <b className="text-ink">수업을 보기만 하지 않고 같이 하는 공간</b>이에요.
            강사가 화면을 넘기면 학생 휴대폰도 같이 넘어가고, 학생은 그 자리에서 퀴즈와 투표에 답해요.
            수업이 끝나면 배움 오솔길에서 복습하고, 쉬는 시간에는 마을에서 캐릭터로 만나요.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/" className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep">수업 코드로 참여하기</Link>
            <Link href="/practice" className="rounded-full border border-line-strong bg-paper px-5 py-2.5 text-sm font-semibold text-ink hover:border-mocha">배움 오솔길 가 보기</Link>
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-line bg-black aspect-video">
          <PromoVideo variant="slide" />
        </div>
      </div>

      {/* 목차 */}
      <nav aria-label="가이드 목차" className="mt-10 flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-sm font-medium text-ink-soft hover:border-mocha hover:text-ink">{s.label}</a>
        ))}
      </nav>

      <div className="mt-12 grid gap-16">
        <Section id="what" eyebrow="한눈에 보기" title="ClassFlow에서 할 수 있는 것" lead="한 사이트 안에 실시간 수업, 복습, 같이 공부하는 마을이 이어져 있어요.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card icon="📱" title="실시간 수업 참여">
              <p>QR이나 코드로 가입 없이 들어와요. 강사 화면을 따라 넘어가고, 퀴즈와 투표에 바로 답해요.</p>
            </Card>
            <Card icon="🧭" title="배움 오솔길">
              <p>이론을 읽고, 고르고, 빈칸을 채우고, 직접 써 보며 한 단원씩 복습해요.</p>
            </Card>
            <Card icon="🧑‍🏫" title="강사 도구">
              <p>교안을 올리고 퀴즈와 참여 질문을 붙여 수업을 열어요. 끝나면 학생 리포트로 정리해요.</p>
            </Card>
            <Card icon="🏘️" title="마을">
              <p>내 캐릭터로 걸어 다니며 퀴즈, 의뢰, 미니게임을 하고 발자국을 모아요.</p>
            </Card>
          </div>
        </Section>

        <Section id="student" eyebrow="학생" title="수업에 참여하는 법" lead="수업 시간에는 휴대폰 하나면 충분해요.">
          <Steps items={[
            { title: "들어오기", body: <p>강사님이 띄운 <b className="text-ink">QR을 카메라로 찍거나</b>, 첫 화면 학생 칸에 <b className="text-ink">참여 코드</b>를 넣고 「입장」을 눌러요. 공유받은 링크를 눌러도 돼요. 회원가입이나 앱 설치는 필요 없어요.</p> },
            { title: "화면 따라가기", body: <p>강사가 슬라이드를 넘기면 내 화면도 같이 넘어가요. 강사가 판서하면 내 화면에도 그대로 보여요.</p> },
            { title: "답하기", body: <p>퀴즈 장이 나오면 보기를 누르는 순간 제출돼요. 정답이 공개되면 내 답과 비교해 볼 수 있어요. 반응 이모지(👍 ❤️ 😂 😮 👏 🎉)와 수업 채팅으로 말을 걸 수도 있어요.</p> },
            { title: "실습하기", body: <p>실습 장에서 「실습가이드 보러가기」를 눌러 순서대로 따라 해요. 다 하면 「결과물」 탭에서 「결과물 올리기」로 캡처와 설명을 올리고, 다른 사람 결과물도 갤러리로 봐요.</p> },
            { title: "복습하기", body: <p>로그인한 상태로 참여했다면 마이페이지 「내 강의실」에 들은 수업과 내 답, 결과물이 남아요. 「← 이전」, 「다음 →」으로 혼자 넘겨 보며 복습해요.</p> },
          ]} />
          <h3 className="mt-8 text-base font-bold text-ink">수업 중에 만나는 참여 종류</h3>
          <div className="mt-3">
            <Table head={["종류", "어떻게 답하나요"]} rows={[
              ["퀴즈", "보기 하나 또는 여러 개를 골라요. 정답 공개 뒤에는 답을 바꿀 수 없어요."],
              ["막대그래프 투표", "선택지 중에 골라요. 결과가 막대, 원형, 도넛 그래프로 바로 보여요."],
              ["워드클라우드", "짧은 단어를 적어요. 많이 나온 단어일수록 크게 보여요."],
              ["서술형 카드", "긴 답을 500자까지 적어요. 화면에 카드로 모여요."],
              ["반응과 채팅", "이모지를 누르거나 수업 채팅에 글을 남겨요."],
            ]} />
          </div>
        </Section>

        <Section id="practice" eyebrow="복습" title="배움 오솔길" lead="수업이 끝난 뒤 혼자 한 걸음씩 복습하는 곳이에요. 로그인한 회원이 쓸 수 있어요.">
          <div className="grid gap-4 md:grid-cols-3">
            <Card icon="📖" title="읽기">
              <p>단원마다 이론을 먼저 읽어요. 예시와 함께 핵심만 정리되어 있어요.</p>
            </Card>
            <Card icon="✏️" title="풀기">
              <p>보기 고르기, 여러 개 고르기, 빈칸 채우기로 바로 확인해요. 파이썬은 빈칸, 한 줄 쓰기, 전부 쓰기 세 단계로 실력을 올려요.</p>
            </Card>
            <Card icon="📝" title="이어서 풀기와 오답 노트">
              <p>멈춘 곳부터 「이어서 풀기」로 이어 가요. 틀린 문제는 「오답 노트」에 모여 다시 풀 수 있어요.</p>
            </Card>
          </div>
          <h3 className="mt-8 text-base font-bold text-ink">어떤 과목이 있나요</h3>
          <div className="mt-3">
            <Table head={["분류", "과목"]} rows={[
              ["코딩", "파이썬 기초, 자바 기초, SQL, 웹 개발, LLM과 Agent, 클라우드와 배포, Git과 협업"],
              ["프롬프트", "프롬프트 설계 기초, 검증과 구조화 출력, RAG 기초, 보안과 명세, 업무 문서와 요약, 디자인과 이미지"],
              ["도메인 지식", "제조와 반도체, 마케팅"],
              ["자격증 기출 모음", "빅데이터분석기사 실기"],
            ]} />
          </div>
          <p className="mt-3 text-sm text-mute">과목은 계속 늘어나요. 「준비 중」 표시가 있는 과목은 곧 열려요.</p>
        </Section>

        <Section id="teacher" eyebrow="강사" title="수업을 만들고 진행하는 법" lead="강사 승인을 받은 계정은 위쪽에서 강사와 학생 화면을 바꿔 가며 쓸 수 있어요.">
          <Steps items={[
            { title: "강사 신청", body: <p>로그인한 뒤 마이페이지에서 「강사 신청」을 보내요. 관리자가 승인하면 강사 모드가 열려요.</p> },
            { title: "수업 만들기", body: <p>「새 수업」에서 수업 이름과 공개 범위(준비 중, 링크 있는 사람만, 공개)를 정해요. 수업 홈에는 공지, 연락처, 참고 링크, 수업자료, 커리큘럼을 넣을 수 있고, 운영자와 수업 팀도 함께 관리해요.</p> },
            { title: "차시 만들기", body: <p>날짜별로 차시를 만들고 교안 주소(PDF, 구글 드라이브 등)나 웹교안 주소를 넣어요. 「📝 실습가이드」와 「🖼️ 실습갤러리」로 실습을 붙이고, 강사만 보는 메모도 남길 수 있어요.</p> },
            { title: "실시간 수업 열기", body: <p>차시에서 「🔴 실시간」을 눌러 수업을 시작해요. 「📱 학생 초대」로 링크와 QR을 띄우면 학생이 들어와요. 「🔑 강사용 링크」로 다른 기기에서도 강사 화면을 열 수 있어요.</p> },
            { title: "수업 마치고 정리하기", body: <p>「수업 끝내기」로 마쳐요. 「학생 리포트」에서 참여율, 퀴즈 정답, 결과물, 채팅을 보고, PDF로 내보내거나 결과 이미지를 저장해요.</p> },
          ]} />
          <h3 className="mt-8 text-base font-bold text-ink">강사 화면에서 쓰는 기능</h3>
          <div className="mt-3">
            <Table head={["기능", "설명"]} rows={[
              ["자료 올리기", "PDF를 올리거나(200MB까지), PPTX를 올리면 안에 있던 퀴즈를 문항으로 불러와요."],
              ["퀴즈와 참여 질문", "「＋ 퀴즈 문항」으로 직접 만들거나 「✦ AI로 퀴즈 만들기」, 「✦ AI로 참여 질문 만들기」로 초안을 받아요. 투표, 워드클라우드, 서술형 카드 장을 교안 사이에 끼워 넣을 수 있어요."],
              ["정답 공개", "학생 답이 모이면 「정답 공개」로 함께 확인하고, 다시 「정답 숨기기」를 눌러요."],
              ["발표와 판서", "「전체화면 발표」로 띄우고, 「판서」로 펜과 도형을 그려요. 학생 화면에도 그대로 보여요."],
              ["타이머와 음악", "실습 시간을 타이머로 띄우고 +1분, 일시정지를 쓸 수 있어요. 유튜브 주소로 타이머 음악도 틀어요."],
              ["참여 랭킹", "「🏆 참여 랭킹」으로 참여 순위를 보여 주거나 꺼 둘 수 있어요."],
              ["학생 리포트", "참여율, 정답, 결과물, 채팅을 모아 보고 「✦ 학생 성향 분석」으로 AI 수업 일지를 받아요."],
            ]} />
          </div>
        </Section>

        <Section id="village" eyebrow="같이 공부하기" title="마을" lead="내 캐릭터로 걸어 다니며 다른 수강생을 만나고, 퀴즈와 의뢰, 미니게임으로 발자국을 모으는 곳이에요. 약관에 동의하고 닉네임을 정한 회원에게 열려요.">
          <div className="grid gap-4 md:grid-cols-3">
            <Card icon="🕹️" title="움직이기">
              <p>방향키나 WASD로 걷고, 사물이나 사람 앞에서 E를 눌러 말을 걸어요. 휴대폰에서는 화면의 조이스틱을 써요.</p>
            </Card>
            <Card icon="👕" title="내 캐릭터">
              <p>레벨이 오르면 캐릭터를 받아요. 마이페이지 「내 캐릭터」에서 옷장을 열어 직업 의상을 갈아입어요.</p>
            </Card>
            <Card icon="🧭" title="할 거리 보기">
              <p>마을 안 「🧭 할 거리」를 누르면 지금 있는 존에서 할 수 있는 것과 보상이 정리되어 있어요.</p>
            </Card>
          </div>

          <h3 className="mt-8 text-base font-bold text-ink">존마다 할 수 있는 것</h3>
          <p className="mt-1 text-sm text-ink-soft">존은 캐릭터를 모을수록 하나씩 열려요. 눌러서 펼쳐 보세요.</p>
          <div className="mt-3 grid gap-3">
            {GUIDE_ZONES.map((z, zi) => (
              <details key={z.id} open={zi === 0} className="group rounded-2xl border border-line bg-paper">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
                  <span>
                    <span className="block text-[15px] font-bold text-ink">{z.label}</span>
                    <span className="mt-0.5 block text-xs text-mute">{z.enter}</span>
                  </span>
                  <span aria-hidden="true" className="text-ink-soft transition-transform group-open:rotate-180">⌄</span>
                </summary>
                <ul className="grid gap-2 border-t border-line px-5 py-4">
                  {GUIDE[z.id].map((it) => (
                    <li key={it.name} className="text-sm leading-relaxed">
                      <span className="font-semibold text-ink">{it.name}</span>
                      <span className="text-ink-soft"> {it.how}</span>
                      {it.get && <span className="ml-1 inline-block rounded-full bg-mocha-tint px-2 py-0.5 text-xs font-medium text-mocha-deep">🐾 {it.get}</span>}
                      {it.need && <span className="ml-1 inline-block rounded-full bg-cream px-2 py-0.5 text-xs text-mute">{it.need}</span>}
                    </li>
                  ))}
                </ul>
              </details>
            ))}
            <details className="group rounded-2xl border border-line bg-paper">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
                <span className="text-[15px] font-bold text-ink">✨ 어느 존에서나</span>
                <span aria-hidden="true" className="text-ink-soft transition-transform group-open:rotate-180">⌄</span>
              </summary>
              <ul className="grid list-disc gap-2 border-t border-line py-4 pl-10 pr-5 text-sm leading-relaxed text-ink-soft">
                {GUIDE_ANYWHERE.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </details>
          </div>
        </Section>

        <Section id="footprints" eyebrow="보상" title="발자국과 레벨" lead="발자국은 ClassFlow 안에서 공부하고 참여하면 쌓이는 포인트예요. 모은 발자국으로 옷과 캐릭터를 사고, 공부로 얻은 발자국은 경험치가 되어 레벨을 올려요.">
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-base font-bold text-ink">얻는 법</h3>
              <div className="mt-3">
                <Table head={["활동", "발자국"]} rows={[
                  ["실시간 수업 퀴즈 정답", "10개"],
                  ["실시간 수업 실습 결과 올리기", "20개"],
                  ["배움 오솔길 고르기, 빈칸", "1개 (고르기는 처음 한 번에 맞혔을 때)"],
                  ["배움 오솔길 코드 단계", "2개, 4개, 8개"],
                  ["출석", "하루 2개, 도장 7개마다 5개 더"],
                  ["마을 퀴즈와 의뢰", "퀴즈 2개, 오늘의 의뢰 15개, 주간 의뢰 50개"],
                  ["이달의 MVP", "1등 100개, 2등 50개, 3등 30개"],
                ]} />
              </div>
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">쓰는 곳</h3>
              <div className="mt-3">
                <Table head={["어디에", "얼마"]} rows={[
                  ["발자국 상점 옷", "100개 (새 옷 80개)"],
                  ["캐릭터", "200개, 500개, 1500개"],
                  ["용 알, 펫 영양제", "150개, 100개"],
                  ["날개, 정령 가호", "각 500개"],
                  ["친구에게 선물", "한 번에 1개부터 100개까지"],
                ]} />
              </div>
            </div>
          </div>
          <ul className="mt-6 grid list-disc gap-1.5 pl-5 text-sm leading-relaxed text-ink-soft">
            <li>하루(한국 시간)에 얻을 수 있는 발자국은 1000개까지예요. 대결, 선물, 경마장, 스티커 판매, 이달의 MVP 상은 따로 세요.</li>
            <li>공부로 얻은 발자국 합계가 경험치예요. 발자국을 써도 경험치는 줄지 않아요. 대결로 얻은 발자국은 경험치에 들어가지 않아요.</li>
            <li>레벨이 오를 때마다 캐릭터를 받아요. 레벨 순위는 <Link href="/ranking" className="font-medium text-ink underline underline-offset-2 hover:text-mocha">랭킹</Link>에서 볼 수 있어요.</li>
            <li>받고 쓴 내역은 마이페이지 「발자국 내역」에서 확인해요.</li>
          </ul>
        </Section>

        <Section id="faq" eyebrow="도움말" title="자주 묻는 질문">
          <div className="grid gap-3">
            {FAQ.map((f) => (
              <details key={f.q} className="group rounded-2xl border border-line bg-paper">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="text-ink-soft transition-transform group-open:rotate-180">⌄</span>
                </summary>
                <p className="border-t border-line px-5 py-4 text-sm leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </Section>
      </div>
    </PageContainer>
  );
}
